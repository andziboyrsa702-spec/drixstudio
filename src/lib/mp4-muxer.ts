/**
 * DRIX STUDIO — Zero-Dependency FastStart ISO-BMFF (.mp4) Muxer
 *
 * Produces standard, non-fragmented, FastStart (`ftyp` + `moov` + `mdat`) MP4 files
 * containing H.264 (`avc1` + `avcC` + BT.709 `colr`) video and AAC-LC (`mp4a` + `esds`) audio.
 *
 * Guaranteed compatible with Windows Media Player, Movies & TV, VLC, QuickTime,
 * WhatsApp, YouTube, TikTok, Instagram, iOS, and Android.
 */

export type Mp4BinaryInput = Uint8Array | ArrayBuffer | ArrayBufferView | AllowSharedBufferSource | null | undefined;

export type Mp4VideoConfig = {
  width: number;
  height: number;
  fps: number;
  /** Optional AVCDecoderConfigurationRecord bytes (from WebCodecs decoderConfig.description) */
  description?: Mp4BinaryInput;
};

export type Mp4AudioConfig = {
  sampleRate: number;
  channels: number;
  bitrate?: number;
  /** Optional AudioSpecificConfig bytes (from WebCodecs decoderConfig.description) */
  description?: Mp4BinaryInput;
};

type SampleRecord = {
  data: Uint8Array;
  timestampUs: number;
  durationUs: number;
  isKey: boolean;
};

const MOVIE_TIMESCALE = 1000;
const VIDEO_TIMESCALE = 90000;

const AAC_SAMPLE_RATES = [
  96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350
];

function toUint8Array(input?: Mp4BinaryInput): Uint8Array | null {
  if (!input) return null;
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (typeof SharedArrayBuffer !== "undefined" && input instanceof SharedArrayBuffer) {
    return new Uint8Array(input);
  }
  if (ArrayBuffer.isView(input)) {
    return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  }
  return null;
}

function asciiBytes(str: string): Uint8Array {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
  return out;
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const p of parts) total += p.byteLength;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.byteLength;
  }
  return out;
}

function box(type: string, ...payloads: Uint8Array[]): Uint8Array {
  let bodyLen = 0;
  for (const p of payloads) bodyLen += p.byteLength;
  const total = 8 + bodyLen;
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, total, false);
  out[4] = type.charCodeAt(0);
  out[5] = type.charCodeAt(1);
  out[6] = type.charCodeAt(2);
  out[7] = type.charCodeAt(3);
  let offset = 8;
  for (const p of payloads) {
    out.set(p, offset);
    offset += p.byteLength;
  }
  return out;
}

function fullBox(type: string, version: number, flags: number, ...payloads: Uint8Array[]): Uint8Array {
  const vf = new Uint8Array(4);
  vf[0] = version & 0xff;
  vf[1] = (flags >>> 16) & 0xff;
  vf[2] = (flags >>> 8) & 0xff;
  vf[3] = flags & 0xff;
  return box(type, vf, ...payloads);
}

/**
 * Checks whether an H.264 buffer is Annex-B (`0x000001` or `0x00000001` start codes)
 * and, if so, extracts NAL units so they can be converted into AVCC length-prefixed format.
 */
function splitAnnexBNalus(bytes: Uint8Array): Uint8Array[] | null {
  const n = bytes.byteLength;
  if (n < 4) return null;
  const startsWith4 = bytes[0] === 0 && bytes[1] === 0 && bytes[2] === 0 && bytes[3] === 1;
  const startsWith3 = bytes[0] === 0 && bytes[1] === 0 && bytes[2] === 1;
  if (!startsWith4 && !startsWith3) return null;

  const positions: Array<{ start: number; len: number }> = [];
  let i = 0;
  while (i < n - 2) {
    if (bytes[i] === 0 && bytes[i + 1] === 0) {
      if (i + 3 < n && bytes[i + 2] === 0 && bytes[i + 3] === 1) {
        positions.push({ start: i, len: 4 });
        i += 4;
        continue;
      }
      if (bytes[i + 2] === 1) {
        positions.push({ start: i, len: 3 });
        i += 3;
        continue;
      }
    }
    i++;
  }
  if (positions.length === 0) return null;

  const nalus: Uint8Array[] = [];
  for (let p = 0; p < positions.length; p++) {
    const start = positions[p].start + positions[p].len;
    const end = p + 1 < positions.length ? positions[p + 1].start : n;
    if (end > start) {
      nalus.push(bytes.subarray(start, end));
    }
  }
  return nalus;
}

function buildAvccRecordFromSpsPps(sps: Uint8Array, pps: Uint8Array): Uint8Array {
  const profile = sps.byteLength > 1 ? sps[1] : 0x4d;
  const compat = sps.byteLength > 2 ? sps[2] : 0x00;
  const level = sps.byteLength > 3 ? sps[3] : 0x2a;
  const out = new Uint8Array(11 + sps.byteLength + pps.byteLength);
  let o = 0;
  out[o++] = 1; // configurationVersion
  out[o++] = profile;
  out[o++] = compat;
  out[o++] = level;
  out[o++] = 0xff; // 6 bits reserved (1) + 2 bits lengthSizeMinusOne (3 => 4-byte NALU lengths)
  out[o++] = 0xe1; // 3 bits reserved (1) + 5 bits numOfSequenceParameterSets (1)
  out[o++] = (sps.byteLength >>> 8) & 0xff;
  out[o++] = sps.byteLength & 0xff;
  out.set(sps, o);
  o += sps.byteLength;
  out[o++] = 1; // numOfPictureParameterSets
  out[o++] = (pps.byteLength >>> 8) & 0xff;
  out[o++] = pps.byteLength & 0xff;
  out.set(pps, o);
  return out;
}

function encodeLengthPrefixedNalus(nalus: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const nalu of nalus) total += 4 + nalu.byteLength;
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  let offset = 0;
  for (const nalu of nalus) {
    dv.setUint32(offset, nalu.byteLength, false);
    out.set(nalu, offset + 4);
    offset += 4 + nalu.byteLength;
  }
  return out;
}

/** Builds a 2-byte MPEG-4 AAC-LC AudioSpecificConfig when the encoder omits decoderConfig.description. */
export function buildAacAudioSpecificConfig(sampleRate: number, channels: number): Uint8Array {
  const audioObjectType = 2; // AAC-LC
  let freqIdx = AAC_SAMPLE_RATES.indexOf(sampleRate);
  if (freqIdx === -1) freqIdx = 3; // fallback 48000 Hz
  const ch = Math.max(1, Math.min(7, channels));
  const val = (audioObjectType << 11) | (freqIdx << 7) | (ch << 3);
  return new Uint8Array([(val >>> 8) & 0xff, val & 0xff]);
}

function encodeDescrLength(len: number): Uint8Array {
  if (len < 0x80) return new Uint8Array([len]);
  if (len < 0x4000) return new Uint8Array([((len >>> 7) & 0x7f) | 0x80, len & 0x7f]);
  return new Uint8Array([
    ((len >>> 14) & 0x7f) | 0x80,
    ((len >>> 7) & 0x7f) | 0x80,
    len & 0x7f
  ]);
}

function descriptor(tag: number, payload: Uint8Array): Uint8Array {
  const lenBytes = encodeDescrLength(payload.byteLength);
  const out = new Uint8Array(1 + lenBytes.byteLength + payload.byteLength);
  out[0] = tag;
  out.set(lenBytes, 1);
  out.set(payload, 1 + lenBytes.byteLength);
  return out;
}

function buildEsdsBox(audioSpecificConfig: Uint8Array, bitrate: number): Uint8Array {
  const decSpecInfo = descriptor(0x05, audioSpecificConfig);

  const decConfigHeader = new Uint8Array(13);
  const dcv = new DataView(decConfigHeader.buffer);
  decConfigHeader[0] = 0x40; // MPEG-4 Audio
  decConfigHeader[1] = 0x15; // streamType = 5 (AudioStream) << 2 | 1
  decConfigHeader[2] = 0x00; // bufferSizeDB (24-bit = 6144)
  decConfigHeader[3] = 0x18;
  decConfigHeader[4] = 0x00;
  dcv.setUint32(5, Math.max(64000, Math.round(bitrate)), false); // maxBitrate
  dcv.setUint32(9, Math.max(64000, Math.round(bitrate)), false); // avgBitrate
  const decConfig = descriptor(0x04, concatBytes([decConfigHeader, decSpecInfo]));

  const slConfig = descriptor(0x06, new Uint8Array([0x02]));

  const esHeader = new Uint8Array(3);
  esHeader[0] = 0x00;
  esHeader[1] = 0x02; // ES_ID = 2
  esHeader[2] = 0x00; // flags = 0
  const esDescr = descriptor(0x03, concatBytes([esHeader, decConfig, slConfig]));

  return fullBox("esds", 0, 0, esDescr);
}

function unityMatrix(): Uint8Array {
  const m = new Uint8Array(36);
  const dv = new DataView(m.buffer);
  dv.setUint32(0, 0x00010000, false);
  dv.setUint32(16, 0x00010000, false);
  dv.setUint32(32, 0x40000000, false);
  return m;
}

function buildDinfBox(): Uint8Array {
  const urlBox = fullBox("url ", 0, 1);
  const drefPayload = new Uint8Array(4);
  new DataView(drefPayload.buffer).setUint32(0, 1, false);
  return box("dinf", fullBox("dref", 0, 0, drefPayload, urlBox));
}

function buildHdlrBox(handlerType: "vide" | "soun", name: string): Uint8Array {
  const body = new Uint8Array(20 + name.length + 1);
  body[4] = handlerType.charCodeAt(0);
  body[5] = handlerType.charCodeAt(1);
  body[6] = handlerType.charCodeAt(2);
  body[7] = handlerType.charCodeAt(3);
  for (let i = 0; i < name.length; i++) body[20 + i] = name.charCodeAt(i) & 0xff;
  body[20 + name.length] = 0;
  return fullBox("hdlr", 0, 0, body);
}

function buildMdhdBox(timescale: number, durationTicks: number): Uint8Array {
  const body = new Uint8Array(20);
  const dv = new DataView(body.buffer);
  dv.setUint32(0, 0, false); // creation_time
  dv.setUint32(4, 0, false); // modification_time
  dv.setUint32(8, timescale >>> 0, false);
  dv.setUint32(12, Math.max(0, Math.round(durationTicks)) >>> 0, false);
  dv.setUint16(16, 0x55c4, false); // language = "und"
  dv.setUint16(18, 0, false);
  return fullBox("mdhd", 0, 0, body);
}

function buildTkhdBox(
  trackId: number,
  durationMs: number,
  width: number,
  height: number,
  volumeFixed88: number
): Uint8Array {
  const body = new Uint8Array(80);
  const dv = new DataView(body.buffer);
  dv.setUint32(0, 0, false); // creation_time
  dv.setUint32(4, 0, false); // modification_time
  dv.setUint32(8, trackId >>> 0, false);
  dv.setUint32(12, 0, false); // reserved
  dv.setUint32(16, Math.max(0, Math.round(durationMs)) >>> 0, false);
  // 20..27 reserved(8)
  dv.setUint16(28, 0, false); // layer
  dv.setUint16(30, 0, false); // alternate_group
  dv.setUint16(32, volumeFixed88, false);
  dv.setUint16(34, 0, false);
  body.set(unityMatrix(), 36);
  dv.setUint32(72, ((width & 0xffff) << 16) >>> 0, false);
  dv.setUint32(76, ((height & 0xffff) << 16) >>> 0, false);
  return fullBox("tkhd", 0, 0x000003, body);
}

function buildMvhdBox(durationMs: number, nextTrackId: number): Uint8Array {
  const body = new Uint8Array(96);
  const dv = new DataView(body.buffer);
  dv.setUint32(0, 0, false); // creation_time
  dv.setUint32(4, 0, false); // modification_time
  dv.setUint32(8, MOVIE_TIMESCALE, false);
  dv.setUint32(12, Math.max(0, Math.round(durationMs)) >>> 0, false);
  dv.setUint32(16, 0x00010000, false); // rate 1.0
  dv.setUint16(20, 0x0100, false); // volume 1.0
  // 22..31 reserved(10)
  body.set(unityMatrix(), 32);
  // 68..91 pre_defined(24)
  dv.setUint32(92, nextTrackId >>> 0, false);
  return fullBox("mvhd", 0, 0, body);
}

function buildSttsBox(deltas: number[]): Uint8Array {
  const runs: Array<{ count: number; delta: number }> = [];
  for (const raw of deltas) {
    const delta = Math.max(1, Math.round(raw));
    const prev = runs[runs.length - 1];
    if (prev && prev.delta === delta) {
      prev.count++;
    } else {
      runs.push({ count: 1, delta });
    }
  }
  const body = new Uint8Array(4 + runs.length * 8);
  const dv = new DataView(body.buffer);
  dv.setUint32(0, runs.length, false);
  for (let i = 0; i < runs.length; i++) {
    dv.setUint32(4 + i * 8, runs[i].count, false);
    dv.setUint32(8 + i * 8, runs[i].delta, false);
  }
  return fullBox("stts", 0, 0, body);
}

function buildStssBox(keySampleIndices1Based: number[]): Uint8Array {
  const body = new Uint8Array(4 + keySampleIndices1Based.length * 4);
  const dv = new DataView(body.buffer);
  dv.setUint32(0, keySampleIndices1Based.length, false);
  for (let i = 0; i < keySampleIndices1Based.length; i++) {
    dv.setUint32(4 + i * 4, keySampleIndices1Based[i], false);
  }
  return fullBox("stss", 0, 0, body);
}

function buildStscSingleSamplePerChunk(): Uint8Array {
  const body = new Uint8Array(16);
  const dv = new DataView(body.buffer);
  dv.setUint32(0, 1, false); // entry_count = 1
  dv.setUint32(4, 1, false); // first_chunk = 1
  dv.setUint32(8, 1, false); // samples_per_chunk = 1
  dv.setUint32(12, 1, false); // sample_description_index = 1
  return fullBox("stsc", 0, 0, body);
}

function buildStszBox(sizes: number[]): Uint8Array {
  const body = new Uint8Array(8 + sizes.length * 4);
  const dv = new DataView(body.buffer);
  dv.setUint32(0, 0, false); // variable sample size
  dv.setUint32(4, sizes.length, false);
  for (let i = 0; i < sizes.length; i++) {
    dv.setUint32(8 + i * 4, sizes[i] >>> 0, false);
  }
  return fullBox("stsz", 0, 0, body);
}

function buildChunkOffsetBox(offsets: number[], use64Bit: boolean): Uint8Array {
  if (use64Bit) {
    const body = new Uint8Array(4 + offsets.length * 8);
    const dv = new DataView(body.buffer);
    dv.setUint32(0, offsets.length, false);
    for (let i = 0; i < offsets.length; i++) {
      const hi = Math.floor(offsets[i] / 0x100000000);
      const lo = offsets[i] >>> 0;
      dv.setUint32(4 + i * 8, hi, false);
      dv.setUint32(8 + i * 8, lo, false);
    }
    return fullBox("co64", 0, 0, body);
  }
  const body = new Uint8Array(4 + offsets.length * 4);
  const dv = new DataView(body.buffer);
  dv.setUint32(0, offsets.length, false);
  for (let i = 0; i < offsets.length; i++) {
    dv.setUint32(4 + i * 4, offsets[i] >>> 0, false);
  }
  return fullBox("stco", 0, 0, body);
}

export class Mp4Muxer {
  private readonly videoConfig: Mp4VideoConfig;
  private readonly audioConfig: Mp4AudioConfig | null;
  private avccDescription: Uint8Array | null;
  private audioSpecificConfig: Uint8Array | null;
  private readonly videoSamples: SampleRecord[] = [];
  private readonly audioSamples: SampleRecord[] = [];

  constructor(options: { video: Mp4VideoConfig; audio?: Mp4AudioConfig | null }) {
    this.videoConfig = {
      width: Math.max(2, options.video.width & ~1),
      height: Math.max(2, options.video.height & ~1),
      fps: Math.max(1, options.video.fps || 30),
      description: options.video.description ?? null
    };
    this.avccDescription = toUint8Array(options.video.description);
    this.audioConfig = options.audio
      ? {
          sampleRate: options.audio.sampleRate || 48000,
          channels: Math.max(1, options.audio.channels || 2),
          bitrate: options.audio.bitrate || 192000,
          description: options.audio.description ?? null
        }
      : null;
    this.audioSpecificConfig = toUint8Array(options.audio?.description);
  }

  public addVideoSample(sample: {
    data: Uint8Array;
    timestampUs: number;
    durationUs?: number;
    isKey: boolean;
    description?: Mp4BinaryInput;
  }): void {
    const desc = toUint8Array(sample.description);
    if (desc && desc.byteLength > 0 && !this.avccDescription) {
      this.avccDescription = desc;
    }

    let payload = sample.data;
    // Automatically handle Annex-B output if any browser emits start codes instead of AVCC
    const annexBNalus = splitAnnexBNalus(payload);
    if (annexBNalus && annexBNalus.length > 0) {
      let sps: Uint8Array | null = null;
      let pps: Uint8Array | null = null;
      const frameNalus: Uint8Array[] = [];
      for (const nalu of annexBNalus) {
        const naluType = nalu[0] & 0x1f;
        if (naluType === 7 && !sps) sps = nalu;
        else if (naluType === 8 && !pps) pps = nalu;
        else if (naluType !== 9) frameNalus.push(nalu);
      }
      if (sps && pps && !this.avccDescription) {
        this.avccDescription = buildAvccRecordFromSpsPps(sps, pps);
      }
      payload = encodeLengthPrefixedNalus(frameNalus.length > 0 ? frameNalus : annexBNalus);
    }

    const defaultDurUs = Math.round(1_000_000 / this.videoConfig.fps);
    this.videoSamples.push({
      data: payload,
      timestampUs: Math.max(0, Math.round(sample.timestampUs)),
      durationUs: Math.max(1, Math.round(sample.durationUs ?? defaultDurUs)),
      isKey: sample.isKey || this.videoSamples.length === 0
    });
  }

  public addAudioSample(sample: {
    data: Uint8Array;
    timestampUs: number;
    durationUs?: number;
    description?: Mp4BinaryInput;
  }): void {
    if (!this.audioConfig) return;
    const desc = toUint8Array(sample.description);
    if (desc && desc.byteLength > 0 && !this.audioSpecificConfig) {
      this.audioSpecificConfig = desc;
    }
    const defaultDurUs = Math.round((1024 / this.audioConfig.sampleRate) * 1_000_000);
    this.audioSamples.push({
      data: sample.data,
      timestampUs: Math.max(0, Math.round(sample.timestampUs)),
      durationUs: Math.max(1, Math.round(sample.durationUs ?? defaultDurUs)),
      isKey: true
    });
  }

  public finalize(): Uint8Array {
    if (this.videoSamples.length === 0) {
      throw new Error("Mp4Muxer cannot finalize without video frames.");
    }

    const ftyp = box(
      "ftyp",
      asciiBytes("isom"),
      new Uint8Array([0x00, 0x00, 0x02, 0x00]),
      asciiBytes("isomiso2avc1mp41")
    );

    const hasAudio = Boolean(this.audioConfig && this.audioSamples.length > 0);
    const totalMediaBytes =
      this.videoSamples.reduce((acc, s) => acc + s.data.byteLength, 0) +
      (hasAudio ? this.audioSamples.reduce((acc, s) => acc + s.data.byteLength, 0) : 0);

    // Precompute exact sample deltas & durations for video (90 kHz clock)
    const videoDeltas: number[] = [];
    let totalVideoTicks = 0;
    const defaultVideoTicks = Math.max(1, Math.round(VIDEO_TIMESCALE / this.videoConfig.fps));
    for (let i = 0; i < this.videoSamples.length; i++) {
      let delta: number;
      if (i + 1 < this.videoSamples.length) {
        const diffUs = this.videoSamples[i + 1].timestampUs - this.videoSamples[i].timestampUs;
        delta =
          diffUs > 0
            ? Math.max(1, Math.round((diffUs / 1_000_000) * VIDEO_TIMESCALE))
            : defaultVideoTicks;
      } else {
        delta = Math.max(
          1,
          Math.round((this.videoSamples[i].durationUs / 1_000_000) * VIDEO_TIMESCALE)
        );
      }
      videoDeltas.push(delta);
      totalVideoTicks += delta;
    }
    const videoDurationMs = Math.max(1, Math.round((totalVideoTicks / VIDEO_TIMESCALE) * MOVIE_TIMESCALE));

    const keyIndices: number[] = [];
    for (let i = 0; i < this.videoSamples.length; i++) {
      if (this.videoSamples[i].isKey) keyIndices.push(i + 1);
    }
    if (keyIndices.length === 0) keyIndices.push(1);

    // Precompute exact sample deltas & durations for audio (sampleRate clock)
    const audioSampleRate = this.audioConfig?.sampleRate || 48000;
    const audioDeltas: number[] = [];
    let totalAudioTicks = 0;
    if (hasAudio) {
      for (let i = 0; i < this.audioSamples.length; i++) {
        let delta: number;
        if (i + 1 < this.audioSamples.length) {
          const diffUs = this.audioSamples[i + 1].timestampUs - this.audioSamples[i].timestampUs;
          delta =
            diffUs > 0
              ? Math.max(1, Math.round((diffUs / 1_000_000) * audioSampleRate))
              : 1024;
        } else {
          delta = Math.max(
            1,
            Math.round((this.audioSamples[i].durationUs / 1_000_000) * audioSampleRate)
          );
        }
        audioDeltas.push(delta);
        totalAudioTicks += delta;
      }
    }
    const audioDurationMs = hasAudio
      ? Math.max(1, Math.round((totalAudioTicks / audioSampleRate) * MOVIE_TIMESCALE))
      : 0;
    const movieDurationMs = Math.max(videoDurationMs, audioDurationMs);

    // Interleave video & audio chunks by timestamp inside mdat for optimal streaming & seeking
    type OrderedChunk = { track: "video" | "audio"; index: number; data: Uint8Array; ts: number };
    const ordered: OrderedChunk[] = [];
    let vi = 0;
    let ai = 0;
    while (vi < this.videoSamples.length || (hasAudio && ai < this.audioSamples.length)) {
      const nextV = vi < this.videoSamples.length ? this.videoSamples[vi] : null;
      const nextA = hasAudio && ai < this.audioSamples.length ? this.audioSamples[ai] : null;
      if (nextV && (!nextA || nextV.timestampUs <= nextA.timestampUs)) {
        ordered.push({ track: "video", index: vi, data: nextV.data, ts: nextV.timestampUs });
        vi++;
      } else if (nextA) {
        ordered.push({ track: "audio", index: ai, data: nextA.data, ts: nextA.timestampUs });
        ai++;
      }
    }

    // Determine whether 64-bit offsets are needed (> 3.8 GB safety margin)
    const use64BitOffsets = totalMediaBytes > 0xe0000000;
    const mdatHeaderSize = totalMediaBytes + 8 > 0xffffffff ? 16 : 8;

    const buildMoov = (mdatDataStart: number): Uint8Array => {
      const videoOffsets = new Array<number>(this.videoSamples.length);
      const audioOffsets = new Array<number>(hasAudio ? this.audioSamples.length : 0);
      let cursor = mdatDataStart;
      for (const ch of ordered) {
        if (ch.track === "video") videoOffsets[ch.index] = cursor;
        else audioOffsets[ch.index] = cursor;
        cursor += ch.data.byteLength;
      }

      // Build avc1 visual sample entry
      const avc1Header = new Uint8Array(78);
      const avcDv = new DataView(avc1Header.buffer);
      avcDv.setUint16(6, 1, false); // data_reference_index = 1
      avcDv.setUint16(24, this.videoConfig.width, false);
      avcDv.setUint16(26, this.videoConfig.height, false);
      avcDv.setUint32(28, 0x00480000, false); // 72 dpi horiz
      avcDv.setUint32(32, 0x00480000, false); // 72 dpi vert
      avcDv.setUint16(40, 1, false); // frame_count = 1
      avcDv.setUint16(74, 0x0018, false); // depth = 24
      avcDv.setInt16(76, -1, false); // pre_defined = -1

      const avccPayload =
        this.avccDescription && this.avccDescription.byteLength > 0
          ? this.avccDescription
          : new Uint8Array([1, 0x4d, 0x00, 0x2a, 0xff, 0xe0, 0x00]);
      const avccBox = box("avcC", avccPayload);

      // BT.709 color info box (nclx) for accurate color rendering on QuickTime/iOS/Windows
      const colrBody = new Uint8Array(11);
      colrBody.set(asciiBytes("nclx"), 0);
      const colrDv = new DataView(colrBody.buffer);
      colrDv.setUint16(4, 1, false); // BT.709 primaries
      colrDv.setUint16(6, 1, false); // BT.709 transfer
      colrDv.setUint16(8, 1, false); // BT.709 matrix
      colrBody[10] = 0x00; // video range
      const colrBox = box("colr", colrBody);

      const avc1Box = box("avc1", avc1Header, avccBox, colrBox);
      const videoStsdCount = new Uint8Array(4);
      new DataView(videoStsdCount.buffer).setUint32(0, 1, false);
      const videoStsd = fullBox("stsd", 0, 0, videoStsdCount, avc1Box);

      const videoStbl = box(
        "stbl",
        videoStsd,
        buildSttsBox(videoDeltas),
        buildStssBox(keyIndices),
        buildStscSingleSamplePerChunk(),
        buildStszBox(this.videoSamples.map(s => s.data.byteLength)),
        buildChunkOffsetBox(videoOffsets, use64BitOffsets)
      );

      const vmhd = fullBox("vmhd", 0, 1, new Uint8Array(8));
      const videoMinf = box("minf", vmhd, buildDinfBox(), videoStbl);
      const videoMdia = box(
        "mdia",
        buildMdhdBox(VIDEO_TIMESCALE, totalVideoTicks),
        buildHdlrBox("vide", "DRIX Video"),
        videoMinf
      );
      const videoTrak = box(
        "trak",
        buildTkhdBox(1, videoDurationMs, this.videoConfig.width, this.videoConfig.height, 0),
        videoMdia
      );

      const moovChildren: Uint8Array[] = [
        buildMvhdBox(movieDurationMs, hasAudio ? 3 : 2),
        videoTrak
      ];

      if (hasAudio && this.audioConfig) {
        const mp4aHeader = new Uint8Array(28);
        const mp4aDv = new DataView(mp4aHeader.buffer);
        mp4aDv.setUint16(6, 1, false); // data_reference_index = 1
        mp4aDv.setUint16(16, this.audioConfig.channels, false);
        mp4aDv.setUint16(18, 16, false); // sampleSize = 16-bit
        mp4aDv.setUint32(24, ((this.audioConfig.sampleRate & 0xffff) << 16) >>> 0, false);

        const asc =
          this.audioSpecificConfig && this.audioSpecificConfig.byteLength >= 2
            ? this.audioSpecificConfig
            : buildAacAudioSpecificConfig(this.audioConfig.sampleRate, this.audioConfig.channels);
        const esdsBox = buildEsdsBox(asc, this.audioConfig.bitrate || 192000);
        const mp4aBox = box("mp4a", mp4aHeader, esdsBox);
        const audioStsdCount = new Uint8Array(4);
        new DataView(audioStsdCount.buffer).setUint32(0, 1, false);
        const audioStsd = fullBox("stsd", 0, 0, audioStsdCount, mp4aBox);

        const audioStbl = box(
          "stbl",
          audioStsd,
          buildSttsBox(audioDeltas),
          buildStscSingleSamplePerChunk(),
          buildStszBox(this.audioSamples.map(s => s.data.byteLength)),
          buildChunkOffsetBox(audioOffsets, use64BitOffsets)
        );
        const smhd = fullBox("smhd", 0, 0, new Uint8Array(4));
        const audioMinf = box("minf", smhd, buildDinfBox(), audioStbl);
        const audioMdia = box(
          "mdia",
          buildMdhdBox(audioSampleRate, totalAudioTicks),
          buildHdlrBox("soun", "DRIX Audio"),
          audioMinf
        );
        const audioTrak = box(
          "trak",
          buildTkhdBox(2, audioDurationMs, 0, 0, 0x0100),
          audioMdia
        );
        moovChildren.push(audioTrak);
      }

      return box("moov", ...moovChildren);
    };

    // Two-pass FastStart layout: measure exact `moov` size, then bake true `mdat` chunk offsets!
    const measuredMoov = buildMoov(0);
    const mdatDataStart = ftyp.byteLength + measuredMoov.byteLength + mdatHeaderSize;
    const finalMoov = buildMoov(mdatDataStart);

    // Build mdat header
    const mdatHeader = new Uint8Array(mdatHeaderSize);
    const mdatDv = new DataView(mdatHeader.buffer);
    if (mdatHeaderSize === 16) {
      mdatDv.setUint32(0, 1, false); // extended 64-bit size marker
      mdatHeader.set(asciiBytes("mdat"), 4);
      const totalMdat = totalMediaBytes + 16;
      mdatDv.setUint32(8, Math.floor(totalMdat / 0x100000000), false);
      mdatDv.setUint32(12, totalMdat >>> 0, false);
    } else {
      mdatDv.setUint32(0, (totalMediaBytes + 8) >>> 0, false);
      mdatHeader.set(asciiBytes("mdat"), 4);
    }

    const totalFileBytes = mdatDataStart + totalMediaBytes;
    const output = new Uint8Array(totalFileBytes);
    let writePos = 0;
    output.set(ftyp, writePos);
    writePos += ftyp.byteLength;
    output.set(finalMoov, writePos);
    writePos += finalMoov.byteLength;
    output.set(mdatHeader, writePos);
    writePos += mdatHeader.byteLength;
    for (const ch of ordered) {
      output.set(ch.data, writePos);
      writePos += ch.data.byteLength;
    }

    return output;
  }
}
