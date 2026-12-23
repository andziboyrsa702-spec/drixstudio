// Pure RFC-compliant OSC 1.0 binary encoder / decoder for Node.js (zero external deps).
// Strictly validates packet boundaries and never throws on malformed network datagrams.

const MAX_OSC_PACKET_BYTES = 65_507;

function pad4(length) {
  const rem = length % 4;
  return rem === 0 ? length : length + (4 - rem);
}

function encodeOscString(value) {
  const strBuf = Buffer.from(String(value ?? ""), "utf8");
  const totalLen = pad4(strBuf.length + 1);
  const out = Buffer.alloc(totalLen);
  strBuf.copy(out, 0);
  return out;
}

function readOscString(buf, offset) {
  if (offset >= buf.length) return null;
  let end = offset;
  while (end < buf.length && buf[end] !== 0) end += 1;
  if (end >= buf.length) return null;
  const value = buf.toString("utf8", offset, end);
  const nextOffset = pad4(end + 1);
  if (nextOffset > buf.length) return null;
  return { value, nextOffset };
}

/**
 * Encodes an OSC message from an address string and typed arguments.
 * Each arg can be { type: 'i'|'f'|'s'|'b', value } or primitive (number -> float, string -> string).
 */
function encodeOscMessage(address, args = []) {
  if (typeof address !== "string" || !address.startsWith("/") || address.length > 256) {
    throw new Error("OSC address must start with '/' and be <= 256 characters.");
  }
  const parts = [encodeOscString(address)];
  let tags = ",";
  const argBuffers = [];

  for (const raw of args) {
    const arg = raw && typeof raw === "object" && "type" in raw
      ? raw
      : typeof raw === "string"
        ? { type: "s", value: raw }
        : { type: "f", value: Number(raw) };

    if (arg.type === "i") {
      tags += "i";
      const b = Buffer.alloc(4);
      b.writeInt32BE(Math.trunc(Number(arg.value) || 0), 0);
      argBuffers.push(b);
    } else if (arg.type === "f") {
      tags += "f";
      const b = Buffer.alloc(4);
      const v = Number(arg.value);
      b.writeFloatBE(Number.isFinite(v) ? v : 0, 0);
      argBuffers.push(b);
    } else if (arg.type === "s") {
      tags += "s";
      argBuffers.push(encodeOscString(arg.value));
    } else if (arg.type === "b") {
      tags += "b";
      const payload = Buffer.isBuffer(arg.value) ? arg.value : Buffer.from(arg.value || []);
      const lenBuf = Buffer.alloc(4);
      lenBuf.writeInt32BE(payload.length, 0);
      const padded = Buffer.alloc(pad4(payload.length));
      payload.copy(padded, 0);
      argBuffers.push(lenBuf, padded);
    } else {
      throw new Error(`Unsupported OSC argument type: ${arg.type}`);
    }
  }

  parts.push(encodeOscString(tags), ...argBuffers);
  const packet = Buffer.concat(parts);
  if (packet.length > MAX_OSC_PACKET_BYTES) {
    throw new Error("OSC packet exceeds UDP maximum size.");
  }
  return packet;
}

/**
 * Decodes an OSC message buffer safely. Returns null on any malformed packet.
 */
function decodeOscMessage(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 4 || buf.length > MAX_OSC_PACKET_BYTES) return null;
  if (buf[0] !== 0x2f) return null; // Must begin with '/'

  const addr = readOscString(buf, 0);
  if (!addr || !addr.value.startsWith("/")) return null;

  if (addr.nextOffset >= buf.length) {
    return { address: addr.value, tags: "", args: [] };
  }

  const tagRes = readOscString(buf, addr.nextOffset);
  if (!tagRes || !tagRes.value.startsWith(",")) return null;

  const tags = tagRes.value.slice(1);
  let cursor = tagRes.nextOffset;
  const args = [];

  for (let i = 0; i < tags.length; i += 1) {
    const t = tags[i];
    if (t === "i") {
      if (cursor + 4 > buf.length) return null;
      args.push({ type: "i", value: buf.readInt32BE(cursor) });
      cursor += 4;
    } else if (t === "f") {
      if (cursor + 4 > buf.length) return null;
      args.push({ type: "f", value: buf.readFloatBE(cursor) });
      cursor += 4;
    } else if (t === "s") {
      const s = readOscString(buf, cursor);
      if (!s) return null;
      args.push({ type: "s", value: s.value });
      cursor = s.nextOffset;
    } else if (t === "b") {
      if (cursor + 4 > buf.length) return null;
      const len = buf.readInt32BE(cursor);
      cursor += 4;
      if (len < 0 || cursor + len > buf.length) return null;
      args.push({ type: "b", value: buf.subarray(cursor, cursor + len) });
      cursor += pad4(len);
    } else if (t === "T") {
      args.push({ type: "i", value: 1 });
    } else if (t === "F") {
      args.push({ type: "i", value: 0 });
    } else {
      // Unknown OSC tag: abort safely
      return null;
    }
  }

  return { address: addr.value, tags, args };
}

/**
 * Decodes Behringer X AIR / Midas M AIR `/meters/1` binary blob (int32 LE count + float32/int16 LE levels).
 */
function decodeXAirMeterBlob(blob) {
  if (!Buffer.isBuffer(blob) || blob.length < 4) return [];
  const count = blob.readInt32LE(0);
  if (count <= 0 || count > 256) return [];
  const bytesLeft = blob.length - 4;
  if (bytesLeft >= count * 4) {
    const levels = [];
    for (let i = 0; i < count; i += 1) {
      const v = blob.readFloatLE(4 + i * 4);
      levels.push(Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0);
    }
    return levels;
  }
  if (bytesLeft >= count * 2) {
    // 16-bit signed short levels (-32768..0 dB mapped linearly 0..1)
    const levels = [];
    for (let i = 0; i < count; i += 1) {
      const raw = blob.readInt16LE(4 + i * 2);
      const db = raw / 256;
      const norm = Math.max(0, Math.min(1, (db + 90) / 90));
      levels.push(Number(norm.toFixed(4)));
    }
    return levels;
  }
  return [];
}

module.exports = {
  MAX_OSC_PACKET_BYTES,
  encodeOscMessage,
  decodeOscMessage,
  decodeXAirMeterBlob,
};
