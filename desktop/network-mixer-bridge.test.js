"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { OSC_PORT, MIXER_PROFILES, isPrivateMixerAddress, encodeOscMessage, decodeOscMessage, channelAddress, createNetworkMixerBridge } = require("./network-mixer-bridge");
test("registers supported X AIR and M AIR models on OSC port 10024", () => {
  assert.equal(OSC_PORT, 10024);
  assert.deepEqual(Object.keys(MIXER_PROFILES), ["behringer-xr12","behringer-xr16","behringer-xr18","behringer-x18","midas-mr12","midas-mr18"]);
  assert.equal(MIXER_PROFILES["behringer-xr18"].channels, 16);
});
test("accepts private IPv4 mixer targets and rejects public, loopback and hostname targets", () => {
  for (const ip of ["10.0.0.4","172.16.0.8","172.31.255.1","192.168.1.1","169.254.1.2"]) assert.equal(isPrivateMixerAddress(ip), true, ip);
  for (const ip of ["8.8.8.8","172.32.0.1","192.167.1.1","127.0.0.1","::1","mixer.local"]) assert.equal(isPrivateMixerAddress(ip), false, ip);
});
test("encodes and decodes OSC strings, integers, floats and booleans", () => {
  const faderPacket = encodeOscMessage("/ch/01/mix/fader", [1], { floatIndices: [0] });
  assert.ok(faderPacket.includes(Buffer.from(",f\\0\\0", "binary")));
  const decoded = decodeOscMessage(encodeOscMessage("/ch/01/mix/fader", [0.5]));
  assert.equal(decoded.address, "/ch/01/mix/fader"); assert.equal(decoded.args[0], 0.5);
  const mixed = decodeOscMessage(encodeOscMessage("/info", ["v1","Stage","XR18","1.2",1,true,false]));
  assert.deepEqual(mixed.args, ["v1","Stage","XR18","1.2",1,true,false]);
});
test("rejects malformed OSC messages and invalid channel paths", () => {
  assert.equal(decodeOscMessage(Buffer.from("not osc")), null);
  assert.throws(() => channelAddress(0,"mix/fader"), /Channel/);
  assert.throws(() => encodeOscMessage("ch/01/mix/fader",[0.5]), /address/);
});
test("does not allow writes before connection", () => {
  const bridge = createNetworkMixerBridge();
  assert.equal(bridge.setFader(1,0.5).ok,false); assert.equal(bridge.setMute(1,true).ok,false); assert.equal(bridge.getStatus().connected,false);
});
