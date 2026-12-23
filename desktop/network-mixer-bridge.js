// Electron main-process UDP OSC bridge for Behringer X AIR / Midas M AIR digital mixers.
// Strictly enforces private-network RFC1918 / loopback IP validation (blocks public internet IPs).
// Never exposes raw dgram sockets to the renderer process.

const dgram = require("node:dgram");
const { encodeOscMessage, decodeOscMessage, decodeXAirMeterBlob } = require("./osc-codec");

const XAIR_UDP_PORT = 10024;
const MAX_CHANNEL = 18;

const SUPPORTED_ADAPTERS = {
  XR12: { vendor: "Behringer", family: "X AIR", port: XAIR_UDP_PORT, channels: 12, usbMultitrack: false },
  XR16: { vendor: "Behringer", family: "X AIR", port: XAIR_UDP_PORT, channels: 16, usbMultitrack: false },
  XR18: { vendor: "Behringer", family: "X AIR", port: XAIR_UDP_PORT, channels: 18, usbMultitrack: true },
  X18:  { vendor: "Behringer", family: "X AIR", port: XAIR_UDP_PORT, channels: 18, usbMultitrack: true },
  MR12: { vendor: "Midas",     family: "M AIR", port: XAIR_UDP_PORT, channels: 12, usbMultitrack: false },
  MR18: { vendor: "Midas",     family: "M AIR", port: XAIR_UDP_PORT, channels: 18, usbMultitrack: true },
};

/**
 * Validates IPv4 addresses strictly to local/private networks (RFC1918, link-local, or loopback).
 * Rejects public internet IPs to prevent accidental exposure or SSRF-like UDP spraying.
 */
function isPrivateLocalIpv4(ip) {
  if (typeof ip !== "string") return false;
  const parts = ip.trim().split(".");
  if (parts.length !== 4) return false;
  const nums = parts.map(p => (/^\d{1,3}$/.test(p) ? Number(p) : -1));
  if (nums.some(n => n < 0 || n > 255)) return false;
  const [a, b] = nums;
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 169 && b === 254) return true;
  if (a === 127) return true; // Loopback allowed for local simulator / testing
  return false;
}

function padCh(ch) {
  const n = Math.max(1, Math.min(MAX_CHANNEL, Math.floor(Number(ch) || 1)));
  return String(n).padStart(2, "0");
}

function createNetworkMixerBridge({ onEvent } = {}) {
  let socket = null;
  let keepaliveTimer = null;
  let state = {
    connected: false,
    host: null,
    port: XAIR_UDP_PORT,
    model: null,
    vendor: null,
    firmware: null,
    name: null,
    lastSeenAt: null,
    error: null,
  };

  function emit(event) {
    if (typeof onEvent === "function") {
      try { onEvent(event); } catch { /* ignore listener errors */ }
    }
  }

  function sendRaw(address, args = [], targetHost = state.host, targetPort = state.port) {
    if (!socket || !targetHost) return false;
    try {
      const buf = encodeOscMessage(address, args);
      socket.send(buf, targetPort, targetHost);
      return true;
    } catch {
      return false;
    }
  }

  function handleIncoming(msg, rinfo) {
    const decoded = decodeOscMessage(msg);
    if (!decoded) return;
    state.lastSeenAt = Date.now();

    if (decoded.address === "/xinfo") {
      const [ipArg, nameArg, modelArg, fwArg] = decoded.args;
      state.name = nameArg?.value ? String(nameArg.value) : state.name;
      state.model = modelArg?.value ? String(modelArg.value) : state.model;
      state.firmware = fwArg?.value ? String(fwArg.value) : state.firmware;
      state.connected = true;
      state.error = null;
      emit({
        type: "identity",
        host: ipArg?.value || rinfo.address,
        name: state.name,
        model: state.model,
        firmware: state.firmware,
        connected: true,
      });
      return;
    }

    if (decoded.address === "/meters/1" && decoded.args[0]?.type === "b") {
      const levels = decodeXAirMeterBlob(decoded.args[0].value);
      if (levels.length > 0) emit({ type: "meters", levels });
      return;
    }

    // Channel parameter sync from physical mixer -> renderer
    const faderMatch = /^\/ch\/(\d{2})\/mix\/fader$/.exec(decoded.address);
    if (faderMatch && decoded.args[0]?.type === "f") {
      emit({ type: "channel", channel: Number(faderMatch[1]), param: "fader", value: decoded.args[0].value });
      return;
    }
    const muteMatch = /^\/ch\/(\d{2})\/mix\/on$/.exec(decoded.address);
    if (muteMatch && decoded.args[0]?.type === "i") {
      // X AIR /mix/on: 1 = unmuted, 0 = muted
      emit({ type: "channel", channel: Number(muteMatch[1]), param: "muted", value: decoded.args[0].value === 0 });
      return;
    }
    const panMatch = /^\/ch\/(\d{2})\/mix\/pan$/.exec(decoded.address);
    if (panMatch && decoded.args[0]?.type === "f") {
      emit({ type: "channel", channel: Number(panMatch[1]), param: "pan", value: decoded.args[0].value });
      return;
    }
    const nameMatch = /^\/ch\/(\d{2})\/config\/name$/.exec(decoded.address);
    if (nameMatch && decoded.args[0]?.type === "s") {
      emit({ type: "channel", channel: Number(nameMatch[1]), param: "name", value: decoded.args[0].value });
      return;
    }
    if (decoded.address === "/lr/mix/fader" && decoded.args[0]?.type === "f") {
      emit({ type: "master", param: "fader", value: decoded.args[0].value });
      return;
    }
    if (decoded.address === "/lr/mix/on" && decoded.args[0]?.type === "i") {
      emit({ type: "master", param: "muted", value: decoded.args[0].value === 0 });
    }
  }

  function disconnect() {
    if (keepaliveTimer) {
      clearInterval(keepaliveTimer);
      keepaliveTimer = null;
    }
    if (socket) {
      try { socket.close(); } catch { /* ignore */ }
      socket = null;
    }
    state = {
      connected: false,
      host: null,
      port: XAIR_UDP_PORT,
      model: null,
      vendor: null,
      firmware: null,
      name: null,
      lastSeenAt: null,
      error: null,
    };
    emit({ type: "disconnected" });
    return { ok: true };
  }

  async function connect({ host, port = XAIR_UDP_PORT, model = "XR18" }) {
    if (!isPrivateLocalIpv4(host)) {
      return { ok: false, error: "Only local/private IPv4 addresses (10.x, 172.16-31.x, 192.168.x, 169.254.x, 127.x) are permitted." };
    }
    const profile = SUPPORTED_ADAPTERS[model];
    if (!profile) {
      return { ok: false, error: `Unsupported mixer model "${model}". Supported: ${Object.keys(SUPPORTED_ADAPTERS).join(", ")}.` };
    }
    const safePort = Number.isInteger(Number(port)) && Number(port) >= 1024 && Number(port) <= 65535
      ? Number(port)
      : profile.port;

    disconnect();

    return new Promise(resolve => {
      const sock = dgram.createSocket("udp4");
      socket = sock;
      state.host = host.trim();
      state.port = safePort;
      state.model = model;
      state.vendor = profile.vendor;

      sock.on("message", handleIncoming);
      sock.on("error", err => {
        state.error = err.message;
        emit({ type: "error", message: err.message });
      });

      sock.bind(0, () => {
        // Send identity handshake and request channel names + faders
        sendRaw("/xinfo");
        sendRaw("/xremote");
        sendRaw("/meters", [{ type: "s", value: "/meters/1" }]);
        for (let ch = 1; ch <= profile.channels; ch += 1) {
          const p = padCh(ch);
          sendRaw(`/ch/${p}/config/name`);
          sendRaw(`/ch/${p}/mix/fader`);
          sendRaw(`/ch/${p}/mix/on`);
          sendRaw(`/ch/${p}/mix/pan`);
        }
        sendRaw("/lr/mix/fader");
        sendRaw("/lr/mix/on");

        keepaliveTimer = setInterval(() => {
          sendRaw("/xremote");
          sendRaw("/meters", [{ type: "s", value: "/meters/1" }]);
        }, 8000);

        resolve({
          ok: true,
          state: { ...state, usbMultitrack: profile.usbMultitrack, channels: profile.channels },
        });
      });
    });
  }

  function setChannelParam({ channel, param, value }) {
    if (!socket || !state.host) return { ok: false, error: "Not connected to a mixer." };
    const p = padCh(channel);
    if (param === "fader") {
      const v = Math.max(0, Math.min(1, Number(value) || 0));
      return { ok: sendRaw(`/ch/${p}/mix/fader`, [{ type: "f", value: v }]) };
    }
    if (param === "muted") {
      return { ok: sendRaw(`/ch/${p}/mix/on`, [{ type: "i", value: value ? 0 : 1 }]) };
    }
    if (param === "pan") {
      const v = Math.max(0, Math.min(1, Number(value) ?? 0.5));
      return { ok: sendRaw(`/ch/${p}/mix/pan`, [{ type: "f", value: v }]) };
    }
    if (param === "hpon") {
      return { ok: sendRaw(`/ch/${p}/preamp/hpon`, [{ type: "i", value: value ? 1 : 0 }]) };
    }
    if (param === "eqon") {
      return { ok: sendRaw(`/ch/${p}/eq/on`, [{ type: "i", value: value ? 1 : 0 }]) };
    }
    if (param === "dynon") {
      return { ok: sendRaw(`/ch/${p}/dyn/on`, [{ type: "i", value: value ? 1 : 0 }]) };
    }
    return { ok: false, error: `Unsupported channel parameter: ${param}` };
  }

  function setMasterParam({ param, value }) {
    if (!socket || !state.host) return { ok: false, error: "Not connected to a mixer." };
    if (param === "fader") {
      const v = Math.max(0, Math.min(1, Number(value) || 0));
      return { ok: sendRaw("/lr/mix/fader", [{ type: "f", value: v }]) };
    }
    if (param === "muted") {
      return { ok: sendRaw("/lr/mix/on", [{ type: "i", value: value ? 0 : 1 }]) };
    }
    return { ok: false, error: `Unsupported master parameter: ${param}` };
  }

  function recallSnapshot(index) {
    if (!socket || !state.host) return { ok: false, error: "Not connected to a mixer." };
    const idx = Math.max(1, Math.min(64, Math.floor(Number(index) || 1)));
    return { ok: sendRaw(`/-snap/${String(idx).padStart(2, "0")}/load`) };
  }

  function discover({ timeoutMs = 1200 } = {}) {
    return new Promise(resolve => {
      const found = [];
      const seen = new Set();
      const sock = dgram.createSocket("udp4");
      sock.on("message", (msg, rinfo) => {
        const decoded = decodeOscMessage(msg);
        if (!decoded || decoded.address !== "/xinfo") return;
        const key = rinfo.address;
        if (seen.has(key)) return;
        seen.add(key);
        found.push({
          host: decoded.args[0]?.value || rinfo.address,
          name: decoded.args[1]?.value || "Mixer",
          model: decoded.args[2]?.value || "Unknown",
          firmware: decoded.args[3]?.value || "",
        });
      });
      sock.on("error", () => {});
      sock.bind(0, () => {
        try {
          sock.setBroadcast(true);
          const packet = encodeOscMessage("/xinfo");
          sock.send(packet, XAIR_UDP_PORT, "255.255.255.255");
        } catch { /* ignore */ }
        setTimeout(() => {
          try { sock.close(); } catch { /* ignore */ }
          resolve({ ok: true, mixers: found });
        }, Math.max(250, Math.min(5000, timeoutMs)));
      });
    });
  }

  return {
    connect,
    disconnect,
    discover,
    setChannelParam,
    setMasterParam,
    recallSnapshot,
    getState: () => ({ ...state }),
    getSupportedModels: () => SUPPORTED_ADAPTERS,
  };
}

module.exports = {
  XAIR_UDP_PORT,
  SUPPORTED_ADAPTERS,
  isPrivateLocalIpv4,
  createNetworkMixerBridge,
};
