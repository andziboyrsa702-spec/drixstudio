"use strict";
const dgram = require("node:dgram");
const net = require("node:net");
const OSC_PORT = 10024;
const CONNECT_TIMEOUT_MS = 2500;
const MAX_PACKET_BYTES = 8192;
const MIXER_PROFILES = Object.freeze({
  "behringer-xr12": { id: "behringer-xr12", manufacturer: "Behringer", model: "XR12", family: "X AIR", adapter: "xair-osc", port: OSC_PORT, channels: 12 },
  "behringer-xr16": { id: "behringer-xr16", manufacturer: "Behringer", model: "XR16", family: "X AIR", adapter: "xair-osc", port: OSC_PORT, channels: 16 },
  "behringer-xr18": { id: "behringer-xr18", manufacturer: "Behringer", model: "XR18", family: "X AIR", adapter: "xair-osc", port: OSC_PORT, channels: 16 },
  "behringer-x18": { id: "behringer-x18", manufacturer: "Behringer", model: "X18", family: "X AIR", adapter: "xair-osc", port: OSC_PORT, channels: 16 },
  "midas-mr12": { id: "midas-mr12", manufacturer: "Midas", model: "MR12", family: "M AIR", adapter: "xair-osc", port: OSC_PORT, channels: 12 },
  "midas-mr18": { id: "midas-mr18", manufacturer: "Midas", model: "MR18", family: "M AIR", adapter: "xair-osc", port: OSC_PORT, channels: 16 }
});
function isPrivateMixerAddress(address) {
  if (net.isIP(address) !== 4) return false;
  const octets = address.split(".").map(Number);
  if (octets.some(value => !Number.isInteger(value) || value < 0 || value > 255)) return false;
  const [a, b] = octets;
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254);
}
function padOscString(value) {
  const data = Buffer.from(String(value) + "\0", "utf8");
  const output = Buffer.alloc(Math.ceil(data.length / 4) * 4);
  data.copy(output);
  return output;
}
function encodeOscMessage(address, args = [], options = {}) {
  const floatIndices = new Set(Array.isArray(options.floatIndices) ? options.floatIndices : []);
  if (typeof address !== "string" || !address.startsWith("/") || address.length > 256) throw new Error("Invalid OSC address.");
  let tags = ",";
  const parts = [padOscString(address)];
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (typeof arg === "number" && Number.isInteger(arg) && !floatIndices.has(index)) {
      tags += "i"; const part = Buffer.alloc(4); part.writeInt32BE(arg, 0); parts.push(part);
    } else if (typeof arg === "number" && Number.isFinite(arg)) {
      tags += "f"; const part = Buffer.alloc(4); part.writeFloatBE(arg, 0); parts.push(part);
    } else if (typeof arg === "string") { tags += "s"; parts.push(padOscString(arg)); }
    else if (typeof arg === "boolean") tags += arg ? "T" : "F";
    else throw new Error("Unsupported OSC argument type.");
  }
  parts.splice(1, 0, padOscString(tags));
  const packet = Buffer.concat(parts);
  if (packet.length > MAX_PACKET_BYTES) throw new Error("OSC packet is too large.");
  return packet;
}
function readOscString(buffer, offset) {
  if (offset >= buffer.length) throw new Error("Truncated OSC string.");
  const end = buffer.indexOf(0, offset);
  if (end < 0) throw new Error("Unterminated OSC string.");
  return { value: buffer.toString("utf8", offset, end), next: Math.ceil((end + 1) / 4) * 4 };
}
function decodeOscMessage(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 8 || buffer.length > MAX_PACKET_BYTES) return null;
  try {
    const address = readOscString(buffer, 0);
    if (!address.value.startsWith("/")) return null;
    const tags = readOscString(buffer, address.next);
    if (!tags.value.startsWith(",")) return null;
    let offset = tags.next; const args = [];
    for (const tag of tags.value.slice(1)) {
      if (tag === "i") { if (offset + 4 > buffer.length) return null; args.push(buffer.readInt32BE(offset)); offset += 4; }
      else if (tag === "f") { if (offset + 4 > buffer.length) return null; args.push(buffer.readFloatBE(offset)); offset += 4; }
      else if (tag === "s") { const item = readOscString(buffer, offset); args.push(item.value); offset = item.next; }
      else if (tag === "T") args.push(true);
      else if (tag === "F") args.push(false);
      else if (tag === "b") { if (offset + 4 > buffer.length) return null; const length = buffer.readInt32BE(offset); offset += 4; if (length < 0 || offset + length > buffer.length) return null; args.push(buffer.subarray(offset, offset + length)); offset += Math.ceil(length / 4) * 4; }
      else return null;
    }
    return { address: address.value, args };
  } catch { return null; }
}
function channelAddress(channel, suffix) {
  if (!Number.isInteger(channel) || channel < 1 || channel > 32) throw new Error("Channel must be between 1 and 32.");
  return "/ch/" + String(channel).padStart(2, "0") + "/" + suffix;
}
function createNetworkMixerBridge({ onEvent = () => {}, socketFactory = () => dgram.createSocket("udp4") } = {}) {
  let socket = null, host = "", profile = null, info = null, connected = false, keepAlive = null, infoResolver = null, channels = [];
  function snapshot() { return { connected, host, profileId: profile?.id || null, manufacturer: profile?.manufacturer || null, model: info?.device_model || profile?.model || null, deviceName: info?.device_name || null, firmware: info?.device_version || null, channels: channels.map(channel => ({ ...channel })) }; }
  function publish(status, detail) { onEvent({ type: "status", status, detail: String(detail || "").slice(0, 300), ...snapshot() }); }
  function send(address, args = [], options = {}) { if (!socket || !host) return false; socket.send(encodeOscMessage(address, args, options), profile.port, host); return true; }
  function handleMessage(message, remote) {
    if (!host || remote.address !== host || remote.port !== profile.port) return;
    const decoded = decodeOscMessage(message); if (!decoded) return;
    const { address, args } = decoded;
    if (address === "/info" || address === "/xinfo") {
      const fields = {};
      for (const value of args) if (typeof value === "string") { const split = value.indexOf("="); if (split > 0) fields[value.slice(0, split)] = value.slice(split + 1); }
      if (args.length >= 4) { fields.server_version = String(args[0]); fields.device_name = String(args[1]); fields.device_model = String(args[2]); fields.device_version = String(args[3]); }
      info = { ...(info || {}), ...fields };
      if (infoResolver) { const resolve = infoResolver; infoResolver = null; resolve(true); }
      publish("connected", "Mixer identity received."); return;
    }
    const match = address.match(/^\/ch\/(\d{2})\/(config\/name|mix\/fader|mix\/on)$/);
    if (match) {
      const number = Number(match[1]); if (number < 1 || number > (profile?.channels || 0) || args.length < 1) return;
      const channel = channels[number - 1]; if (!channel) return;
      if (match[2] === "config/name" && typeof args[0] === "string") channel.name = args[0].slice(0, 32);
      if (match[2] === "mix/fader" && typeof args[0] === "number" && Number.isFinite(args[0])) channel.fader = Math.max(0, Math.min(1, args[0]));
      if (match[2] === "mix/on" && typeof args[0] === "number") channel.muted = args[0] === 0;
      onEvent({ type: "state", ...snapshot() });
    }
  }
  async function connect(options = {}) {
    const requestedHost = typeof options.host === "string" ? options.host.trim() : "";
    const requestedProfile = MIXER_PROFILES[options.profileId];
    if (!requestedProfile) return { ok: false, error: "Choose a supported X AIR or M AIR mixer model." };
    if (!isPrivateMixerAddress(requestedHost)) return { ok: false, error: "Enter the mixer's private IPv4 address on your local network. Public IP addresses and hostnames are blocked." };
    await disconnect(); host = requestedHost; profile = requestedProfile; info = null;
    channels = Array.from({ length: profile.channels }, (_, index) => ({ channel: index + 1, name: "CH " + String(index + 1).padStart(2, "0"), fader: 0.75, muted: false }));
    try {
      socket = socketFactory(); socket.on("message", handleMessage);
      socket.on("error", error => { publish("error", error.message || "Mixer network socket error."); void disconnect(); });
      await new Promise((resolve, reject) => { socket.once("error", reject); socket.bind(0, "0.0.0.0", resolve); });
      const found = new Promise(resolve => { const timer = setTimeout(() => { if (infoResolver) infoResolver(false); }, CONNECT_TIMEOUT_MS); infoResolver = value => { clearTimeout(timer); resolve(value); }; });
      send("/xinfo"); const received = await found;
      if (!received) { await disconnect(); return { ok: false, error: "No mixer response. Check the local network, IP address and mixer power." }; }
      connected = true; send("/xremote"); void refresh();
      keepAlive = setInterval(() => { if (connected) send("/xremote"); }, 8000);
      publish("connected", "Connected to " + (info?.device_model || profile.model) + ".");
      return { ok: true, ...snapshot() };
    } catch (error) { await disconnect(); return { ok: false, error: error instanceof Error ? error.message : "Could not connect to the mixer." }; }
  }
  async function refresh() {
    if (!connected || !profile) return { ok: false, error: "Connect to a mixer first." };
    for (let index = 1; index <= profile.channels; index += 1) { send(channelAddress(index, "config/name")); send(channelAddress(index, "mix/fader")); send(channelAddress(index, "mix/on")); }
    return { ok: true };
  }
  function setFader(channel, value) {
    if (!connected || !profile) return { ok: false, error: "Connect to a mixer first." };
    if (!Number.isInteger(channel) || channel < 1 || channel > profile.channels || typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1) return { ok: false, error: "Invalid channel or fader value." };
    send(channelAddress(channel, "mix/fader"), [value], { floatIndices: [0] }); return { ok: true };
  }
  function setMute(channel, muted) {
    if (!connected || !profile) return { ok: false, error: "Connect to a mixer first." };
    if (!Number.isInteger(channel) || channel < 1 || channel > profile.channels || typeof muted !== "boolean") return { ok: false, error: "Invalid channel or mute value." };
    send(channelAddress(channel, "mix/on"), [muted ? 0 : 1]); return { ok: true };
  }
  async function disconnect() {
    connected = false; if (keepAlive) clearInterval(keepAlive); keepAlive = null;
    if (infoResolver) { infoResolver(false); infoResolver = null; }
    const current = socket; socket = null; if (current) { try { current.removeAllListeners(); current.close(); } catch {} }
    host = ""; profile = null; info = null; channels = []; publish("disconnected", "Mixer disconnected."); return { ok: true };
  }
  function getStatus() { return snapshot(); }
  return { connect, disconnect, refresh, setFader, setMute, getStatus };
}
module.exports = { OSC_PORT, MIXER_PROFILES, isPrivateMixerAddress, encodeOscMessage, decodeOscMessage, channelAddress, createNetworkMixerBridge };
