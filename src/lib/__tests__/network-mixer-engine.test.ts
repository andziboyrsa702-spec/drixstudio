import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dbToXAirFader,
  formatDbReadout,
  isPrivateLocalIpv4,
  SUPPORTED_MIXER_PROFILES,
  xAirFaderToDb,
} from "../network-mixer-engine.ts";

test("supported mixer profiles cover XR12/XR16/XR18/X18 and MR12/MR18 honestly", () => {
  assert.equal(SUPPORTED_MIXER_PROFILES.XR18.usbMultitrack, true);
  assert.equal(SUPPORTED_MIXER_PROFILES.MR18.usbMultitrack, true);
  assert.equal(SUPPORTED_MIXER_PROFILES.XR12.usbMultitrack, false);
  assert.equal(SUPPORTED_MIXER_PROFILES.XR16.usbMultitrack, false);
  assert.equal(SUPPORTED_MIXER_PROFILES.MR12.usbMultitrack, false);
});

test("xAirFaderToDb and dbToXAirFader match Behringer 0 dB unity point", () => {
  assert.equal(xAirFaderToDb(0.75), 0);
  assert.ok(Math.abs(dbToXAirFader(0) - 0.75) < 0.001);
  assert.equal(formatDbReadout(-90), "-inf");
  assert.equal(formatDbReadout(3.5), "+3.5");
});

test("isPrivateLocalIpv4 blocks public internet addresses", () => {
  assert.equal(isPrivateLocalIpv4("192.168.0.50"), true);
  assert.equal(isPrivateLocalIpv4("10.10.1.2"), true);
  assert.equal(isPrivateLocalIpv4("8.8.4.4"), false);
  assert.equal(isPrivateLocalIpv4("203.0.113.1"), false);
});
