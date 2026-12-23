const assert = require("node:assert/strict");
const dgram = require("node:dgram");
const { test } = require("node:test");
const {
  decodeOscMessage,
  decodeXAirMeterBlob,
  encodeOscMessage,
} = require("./osc-codec");
const {
  createNetworkMixerBridge,
  isPrivateLocalIpv4,
} = require("./network-mixer-bridge");

test("OSC codec round-trips address, int, float, string and blob arguments", () => {
  const blob = Buffer.from([0x01, 0x02, 0x03, 0x04, 0x05]);
  const encoded = encodeOscMessage("/ch/01/mix/fader", [
    { type: "f", value: 0.75 },
    { type: "i", value: 1 },
    { type: "s", value: "Kick" },
    { type: "b", value: blob },
  ]);
  const decoded = decodeOscMessage(encoded);
  assert.ok(decoded);
  assert.equal(decoded.address, "/ch/01/mix/fader");
  assert.equal(decoded.tags, "fisb");
  assert.equal(decoded.args[0].value, 0.75);
  assert.equal(decoded.args[1].value, 1);
  assert.equal(decoded.args[2].value, "Kick");
  assert.deepEqual(decoded.args[3].value, blob);
});

test("OSC decoder safely rejects malformed packets without throwing", () => {
  assert.equal(decodeOscMessage(Buffer.alloc(0)), null);
  assert.equal(decodeOscMessage(Buffer.from("NO_SLASH")), null);
  assert.equal(decodeOscMessage(Buffer.from("/bad\0\0\0\0,f\0\0")), null);
  assert.equal(decodeOscMessage(null), null);
});

test("decodeXAirMeterBlob parses float32 LE levels cleanly", () => {
  const blob = Buffer.alloc(4 + 3 * 4);
  blob.writeInt32LE(3, 0);
  blob.writeFloatLE(0.25, 4);
  blob.writeFloatLE(0.8, 8);
  blob.writeFloatLE(1.5, 12); // clamped to 1
  const levels = decodeXAirMeterBlob(blob);
  assert.equal(levels.length, 3);
  assert.ok(Math.abs(levels[0] - 0.25) < 0.001);
  assert.ok(Math.abs(levels[1] - 0.8) < 0.001);
  assert.equal(levels[2], 1);
});

test("isPrivateLocalIpv4 permits LAN/loopback and rejects public internet IPs", () => {
  assert.equal(isPrivateLocalIpv4("192.168.1.100"), true);
  assert.equal(isPrivateLocalIpv4("10.0.0.5"), true);
  assert.equal(isPrivateLocalIpv4("172.16.4.2"), true);
  assert.equal(isPrivateLocalIpv4("127.0.0.1"), true);
  assert.equal(isPrivateLocalIpv4("8.8.8.8"), false);
  assert.equal(isPrivateLocalIpv4("1.1.1.1"), false);
  assert.equal(isPrivateLocalIpv4("172.32.0.1"), false);
  assert.equal(isPrivateLocalIpv4("not-an-ip"), false);
});

test("network mixer bridge verifies /xinfo, writes params, syncs physical updates and cleans up", async () => {
  const mockMixer = dgram.createSocket("udp4");
  const receivedAddresses = [];
  let clientAddr = null;

  await new Promise(resolve => {
    mockMixer.on("message", (msg, rinfo) => {
      clientAddr = rinfo;
      const decoded = decodeOscMessage(msg);
      if (!decoded) return;
      receivedAddresses.push(decoded.address);
      if (decoded.address === "/xinfo") {
        const reply = encodeOscMessage("/xinfo", [
          { type: "s", value: "127.0.0.1" },
          { type: "s", value: "Stage XR18" },
          { type: "s", value: "XR18" },
          { type: "s", value: "1.18" },
        ]);
        mockMixer.send(reply, rinfo.port, rinfo.address);
      }
    });
    mockMixer.bind(0, "127.0.0.1", resolve);
  });

  const mixerPort = mockMixer.address().port;
  const events = [];
  const bridge = createNetworkMixerBridge({ onEvent: ev => events.push(ev) });

  try {
    // Reject public IP
    const blocked = await bridge.connect({ host: "8.8.8.8", port: mixerPort, model: "XR18" });
    assert.equal(blocked.ok, false);

    // Reject unsupported model
    const badModel = await bridge.connect({ host: "127.0.0.1", port: mixerPort, model: "YAMAHA-TF" });
    assert.equal(badModel.ok, false);

    // Connect to loopback mock XR18
    const connected = await bridge.connect({ host: "127.0.0.1", port: mixerPort, model: "XR18" });
    assert.equal(connected.ok, true);

    await new Promise(r => setTimeout(r, 120));
    assert.ok(events.some(e => e.type === "identity" && e.model === "XR18"));

    // Send parameter updates from DRIX Studio -> mixer
    assert.equal(bridge.setChannelParam({ channel: 1, param: "fader", value: 0.65 }).ok, true);
    assert.equal(bridge.setChannelParam({ channel: 2, param: "muted", value: true }).ok, true);
    assert.equal(bridge.recallSnapshot(3).ok, true);

    // Simulate physical mixer moving fader 3 -> DRIX Studio
    const physicalChange = encodeOscMessage("/ch/03/mix/fader", [{ type: "f", value: 0.42 }]);
    mockMixer.send(physicalChange, clientAddr.port, clientAddr.address);

    await new Promise(r => setTimeout(r, 120));
    assert.ok(receivedAddresses.includes("/ch/01/mix/fader"));
    assert.ok(receivedAddresses.includes("/ch/02/mix/on"));
    assert.ok(receivedAddresses.includes("/-snap/03/load"));
    assert.ok(events.some(e => e.type === "channel" && e.channel === 3 && e.param === "fader" && Math.abs(e.value - 0.42) < 0.001));
  } finally {
    bridge.disconnect();
    assert.equal(bridge.getState().connected, false);
    await new Promise(resolve => mockMixer.close(resolve));
  }
});
