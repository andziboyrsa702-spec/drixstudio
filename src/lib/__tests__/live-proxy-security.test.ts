import assert from "node:assert/strict";
import test from "node:test";
import { isPublicCameraIpv4, parseCameraProxyUrl } from "../live-proxy-security.js";

test("allows public IPv4 camera destinations", () => {
  assert.equal(isPublicCameraIpv4("8.8.8.8"), true);
  assert.equal(isPublicCameraIpv4("1.1.1.1"), true);
});

test("blocks private, loopback, link-local and reserved IPv4 ranges", () => {
  for (const address of [
    "0.0.0.0",
    "10.0.0.1",
    "100.64.0.1",
    "127.0.0.1",
    "168.63.129.16",
    "169.254.169.254",
    "172.16.0.1",
    "192.0.2.1",
    "192.31.196.1",
    "192.52.193.1",
    "192.168.1.10",
    "192.175.48.1",
    "198.18.0.1",
    "198.51.100.2",
    "203.0.113.8",
    "224.0.0.1",
    "240.0.0.1"
  ]) {
    assert.equal(isPublicCameraIpv4(address), false, address);
  }
});

test("blocks non-IPv4 and IPv6 addresses", () => {
  assert.equal(isPublicCameraIpv4("::1"), false);
  assert.equal(isPublicCameraIpv4("not-an-ip"), false);
});

test("accepts supported public HTTP camera URLs", () => {
  const url = parseCameraProxyUrl("http://8.8.8.8:8080/video?quality=high");
  assert.equal(url.hostname, "8.8.8.8");
  assert.equal(url.port, "8080");
  assert.equal(url.pathname, "/video");
});

test("normalizes unusual numeric loopback URL forms before validation", () => {
  assert.throws(() => parseCameraProxyUrl("http://2130706433/video"));
  assert.throws(() => parseCameraProxyUrl("http://127.1/video"));
});

test("rejects local, private, metadata and IPv6 destinations", () => {
  for (const input of [
    "http://localhost/video",
    "http://camera.local/video",
    "http://service.internal/",
    "http://169.254.169.254/latest/meta-data/",
    "http://192.168.1.20:8080/video",
    "http://[::1]/video"
  ]) {
    assert.throws(() => parseCameraProxyUrl(input), input);
  }
});

test("rejects unsafe protocols, embedded credentials and unusual ports", () => {
  assert.throws(() => parseCameraProxyUrl("file:///etc/passwd"));
  assert.throws(() => parseCameraProxyUrl("http://user:pass@8.8.8.8/video"));
  assert.throws(() => parseCameraProxyUrl("http://8.8.8.8:9001/video"));
});

test("rejects oversized and malformed URLs", () => {
  assert.throws(() => parseCameraProxyUrl(""));
  assert.throws(() => parseCameraProxyUrl("http://" + "a".repeat(2100)));
  assert.throws(() => parseCameraProxyUrl("not a url"));
});
