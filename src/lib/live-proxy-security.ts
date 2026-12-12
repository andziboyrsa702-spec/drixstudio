import { lookup } from "node:dns/promises";
import { isIP, type LookupFunction } from "node:net";
import { request as httpRequest, type IncomingMessage } from "node:http";
import { request as httpsRequest } from "node:https";

const ALLOWED_PORTS = new Set([80, 443, 4747, 8080]);
const MAX_URL_LENGTH = 2048;
const MAX_REDIRECTS = 3;
const CONNECT_TIMEOUT_MS = 12_000;

const BLOCKED_IPV4_CIDRS: Array<[string, number]> = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["168.63.129.16", 32],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.31.196.0", 24],
  ["192.52.193.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["192.175.48.0", 24],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4]
];

function ipv4Number(address: string): number | null {
  if (isIP(address) !== 4) return null;
  const octets = address.split(".").map(Number);
  if (octets.length !== 4 || octets.some(value => !Number.isInteger(value) || value < 0 || value > 255)) {
    return null;
  }
  return (((octets[0] * 256 + octets[1]) * 256 + octets[2]) * 256 + octets[3]);
}

function inCidr(address: number, network: string, prefix: number): boolean {
  const base = ipv4Number(network);
  if (base === null) return true;
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  return ((address & mask) >>> 0) === ((base & mask) >>> 0);
}

export function isPublicCameraIpv4(address: string): boolean {
  const value = ipv4Number(address);
  if (value === null) return false;
  return !BLOCKED_IPV4_CIDRS.some(([network, prefix]) => inCidr(value, network, prefix));
}

export function parseCameraProxyUrl(input: string): URL {
  if (!input || input.length > MAX_URL_LENGTH) {
    throw new Error("A camera URL is required and must be shorter than 2048 characters.");
  }

  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new Error("The camera URL is invalid.");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Only HTTP and HTTPS camera streams are supported by the hosted proxy.");
  }
  if (url.username || url.password) {
    throw new Error("Camera URLs containing embedded credentials are not supported.");
  }

  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (
    !hostname ||
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname === "metadata.google.internal"
  ) {
    throw new Error("Private, local and metadata destinations are blocked by the hosted camera proxy. Use the DRIX Desktop local camera bridge for LAN cameras.");
  }

  if (isIP(hostname) === 6) {
    throw new Error("IPv6 camera destinations are not supported by the hosted proxy.");
  }
  if (isIP(hostname) === 4 && !isPublicCameraIpv4(hostname)) {
    throw new Error("Private or reserved camera IP addresses are blocked by the hosted proxy. Use the DRIX Desktop local camera bridge for LAN cameras.");
  }

  const port = Number(url.port || (url.protocol === "https:" ? 443 : 80));
  if (!ALLOWED_PORTS.has(port)) {
    throw new Error("This camera port is not allowed by the hosted proxy.");
  }

  url.hash = "";
  return url;
}

async function resolvePinnedPublicIpv4(url: URL): Promise<string> {
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (isIP(host) === 4) return host;

  let records: Array<{ address: string; family: number }>;
  try {
    records = await new Promise<Array<{ address: string; family: number }>>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("DNS lookup timed out.")), 5_000);
      lookup(host, { all: true, family: 4, verbatim: true })
        .then(value => { clearTimeout(timer); resolve(value); })
        .catch(error => { clearTimeout(timer); reject(error); });
    });
  } catch {
    throw new Error("The camera hostname could not be resolved.");
  }

  if (records.length === 0 || records.some(record => record.family !== 4 || !isPublicCameraIpv4(record.address))) {
    throw new Error("The camera hostname resolves to a private, reserved or unsupported address.");
  }

  return records[0].address;
}

function pinnedLookup(address: string): LookupFunction {
  return ((_hostname: string, _options: unknown, callback: (...values: unknown[]) => void) => {
    callback(null, address, 4);
  }) as unknown as LookupFunction;
}

function requestCameraOnce(url: URL, address: string, signal: AbortSignal): Promise<IncomingMessage> {
  return new Promise((resolve, reject) => {
    const requestOptions = {
      protocol: url.protocol,
      hostname: url.hostname,
      port: url.port ? Number(url.port) : undefined,
      path: url.pathname + url.search,
      method: "GET",
      headers: {
        Accept: "image/*, video/*, multipart/x-mixed-replace, application/vnd.apple.mpegurl, application/x-mpegURL, application/octet-stream",
        "User-Agent": "DRIX-Studio-Camera-Proxy"
      },
      agent: false,
      lookup: pinnedLookup(address),
      servername: url.protocol === "https:" ? url.hostname : undefined,
      signal
    };

    const request = url.protocol === "https:"
      ? httpsRequest(requestOptions, resolve)
      : httpRequest(requestOptions, resolve);

    request.setTimeout(CONNECT_TIMEOUT_MS, () => {
      request.destroy(new Error("The camera connection timed out."));
    });
    request.once("error", reject);
    request.end();
  });
}

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

async function openCameraStream(
  url: URL,
  signal: AbortSignal,
  originalHostname: string,
  redirectCount: number
): Promise<IncomingMessage> {
  const address = await resolvePinnedPublicIpv4(url);
  const response = await requestCameraOnce(url, address, signal);
  const status = response.statusCode ?? 0;

  if (REDIRECT_STATUSES.has(status)) {
    const location = response.headers.location;
    response.resume();
    if (!location || redirectCount >= MAX_REDIRECTS) {
      throw new Error("The camera returned an unsupported redirect.");
    }

    let next: URL;
    try {
      next = parseCameraProxyUrl(new URL(location, url).toString());
    } catch {
      throw new Error("The camera redirected to a blocked destination.");
    }

    if (next.hostname.toLowerCase() !== originalHostname || (url.protocol === "https:" && next.protocol !== "https:")) {
      throw new Error("Cross-host and HTTPS downgrade redirects are blocked.");
    }
    return openCameraStream(next, signal, originalHostname, redirectCount + 1);
  }

  if (status !== 200) {
    response.resume();
    throw new Error("The camera returned an unsuccessful response.");
  }

  const contentType = (response.headers["content-type"] ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  const isMediaType =
    contentType.startsWith("image/") ||
    contentType.startsWith("video/") ||
    contentType === "multipart/x-mixed-replace" ||
    contentType === "application/vnd.apple.mpegurl" ||
    contentType === "application/x-mpegurl" ||
    contentType === "application/octet-stream";

  if (!isMediaType) {
    response.resume();
    throw new Error("The camera endpoint did not return a supported media stream.");
  }

  return response;
}

export async function connectPublicCameraStream(input: string, signal: AbortSignal): Promise<IncomingMessage> {
  const url = parseCameraProxyUrl(input);
  return openCameraStream(url, signal, url.hostname.toLowerCase(), 0);
}
