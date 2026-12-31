import assert from "node:assert/strict";
import test from "node:test";
import { encodeWavWithFormat } from "../audio-dsp-engine.ts";

for (const rate of [44100, 48000, 96000]) {
  for (const depth of [16, 24, 32] as const) {
    test(`stereo WAV at ${rate} Hz, ${depth} bit has correct header, channel order and headroom`, () => {
      const wav = encodeWavWithFormat([
        new Float32Array([1.5, NaN]),
        new Float32Array([-1.25, Infinity])
      ], rate, depth);
      const view = new DataView(wav);
      const bytes = depth / 8;
      assert.equal(Buffer.from(wav, 0, 4).toString(), "RIFF");
      assert.equal(view.getUint32(4, true), wav.byteLength - 8);
      assert.equal(view.getUint16(20, true), depth === 32 ? 3 : 1);
      assert.equal(view.getUint16(22, true), 2);
      assert.equal(view.getUint32(24, true), rate);
      assert.equal(view.getUint32(28, true), rate * 2 * bytes);
      assert.equal(view.getUint16(32, true), 2 * bytes);
      assert.equal(view.getUint16(34, true), depth);
      assert.equal(view.getUint32(40, true), 4 * bytes);
      const samples = Buffer.from(wav, 44);
      if (depth === 32) {
        assert.equal(samples.readFloatLE(0), 1.5);
        assert.equal(samples.readFloatLE(bytes), -1.25);
      } else {
        assert.equal(samples.readIntLE(0, bytes), 2 ** (depth - 1) - 1);
        assert.equal(samples.readIntLE(bytes, bytes), -(2 ** (depth - 1)));
      }
      assert.ok(samples.subarray(2 * bytes).every(byte => byte === 0));
    });
  }
}
