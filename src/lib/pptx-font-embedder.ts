/**
 * W3C EOT v2.1 wrapper & OOXML PowerPoint (.pptx) embedded-font injector.
 *
 * Microsoft PowerPoint does NOT use Word's XOR-obfuscated .odttf format;
 * it embeds fonts inside `ppt/fonts/fontN.fntdata` with Content-Type
 * `application/x-fontdata`, wrapped in an uncompressed Embedded OpenType (EOT v2.1)
 * header, referenced by `<p:embeddedFontLst>` in `ppt/presentation.xml`.
 */

import JSZip from "jszip";

export type FontEmbedRequest = {
  family: string;
  variant: "regular" | "bold" | "italic" | "boldItalic";
  weight: number;
  italic: boolean;
};

type TtfMetrics = {
  panose: Uint8Array;
  unicodeRange: [number, number, number, number];
  codePageRange: [number, number];
  checkSumAdjustment: number;
  fsType: number;
};

function readUint32BE(buf: Uint8Array, offset: number): number {
  if (offset + 4 > buf.length) return 0;
  return (
    ((buf[offset] << 24) >>> 0) +
    (buf[offset + 1] << 16) +
    (buf[offset + 2] << 8) +
    buf[offset + 3]
  ) >>> 0;
}

function readUint16BE(buf: Uint8Array, offset: number): number {
  if (offset + 2 > buf.length) return 0;
  return (buf[offset] << 8) | buf[offset + 1];
}

function parseTtfMetrics(ttf: Uint8Array): TtfMetrics {
  const out: TtfMetrics = {
    panose: new Uint8Array(10),
    unicodeRange: [0, 0, 0, 0],
    codePageRange: [0, 0],
    checkSumAdjustment: 0,
    fsType: 0
  };

  if (ttf.length < 12) return out;
  const numTables = readUint16BE(ttf, 4);
  for (let i = 0; i < numTables; i++) {
    const rec = 12 + i * 16;
    if (rec + 16 > ttf.length) break;
    const tag = String.fromCharCode(ttf[rec], ttf[rec + 1], ttf[rec + 2], ttf[rec + 3]);
    const offset = readUint32BE(ttf, rec + 8);
    const length = readUint32BE(ttf, rec + 12);
    if (offset + length > ttf.length) continue;

    if (tag === "head" && length >= 12) {
      out.checkSumAdjustment = readUint32BE(ttf, offset + 8);
    } else if (tag === "OS/2" && length >= 58) {
      // fsType is intentionally kept 0 (installable embedding) for open-licensed Google Fonts
      out.panose = ttf.slice(offset + 32, offset + 42);
      out.unicodeRange = [
        readUint32BE(ttf, offset + 42),
        readUint32BE(ttf, offset + 46),
        readUint32BE(ttf, offset + 50),
        readUint32BE(ttf, offset + 54)
      ];
      if (length >= 86) {
        out.codePageRange = [
          readUint32BE(ttf, offset + 78),
          readUint32BE(ttf, offset + 82)
        ];
      }
    }
  }
  return out;
}

function encodeUtf16LE(str: string): Uint8Array {
  const out = new Uint8Array(str.length * 2);
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    out[i * 2] = code & 0xff;
    out[i * 2 + 1] = (code >> 8) & 0xff;
  }
  return out;
}

/**
 * Wraps raw TrueType (.ttf) bytes inside an uncompressed W3C EOT v2.1 container
 * suitable for `ppt/fonts/fontN.fntdata` in Microsoft PowerPoint (.pptx).
 */
export function buildEotFromTtf(
  ttfBytes: Uint8Array,
  familyName: string,
  styleName: string,
  weight: number,
  italic: boolean
): Uint8Array {
  const metrics = parseTtfMetrics(ttfBytes);
  const familyUtf16 = encodeUtf16LE(familyName);
  const styleUtf16 = encodeUtf16LE(styleName);
  const versionUtf16 = encodeUtf16LE("Version 1.0");
  const fullNameUtf16 = encodeUtf16LE(`${familyName} ${styleName}`.trim());
  return buildEotStrict(ttfBytes, metrics, familyUtf16, styleUtf16, versionUtf16, fullNameUtf16, weight, italic);
}

/**
 * Strict W3C EOT v2.1 byte layout (Padding1..Padding5 = 0x0000 between every string field).
 */
function buildEotStrict(
  ttfBytes: Uint8Array,
  metrics: TtfMetrics,
  familyUtf16: Uint8Array,
  styleUtf16: Uint8Array,
  versionUtf16: Uint8Array,
  fullNameUtf16: Uint8Array,
  weight: number,
  italic: boolean
): Uint8Array {
  const fixedSize = 80; // up to and including Reserved4
  const stringsSize =
    2 + 2 + familyUtf16.length + // Padding1 + FamilyNameSize + FamilyName
    2 + 2 + styleUtf16.length + // Padding2 + StyleNameSize + StyleName
    2 + 2 + versionUtf16.length + // Padding3 + VersionNameSize + VersionName
    2 + 2 + fullNameUtf16.length + // Padding4 + FullNameSize + FullName
    2 + // Padding5
    2; // RootStringSize (0)

  const totalSize = fixedSize + stringsSize + ttfBytes.length;
  const out = new Uint8Array(totalSize);
  const view = new DataView(out.buffer);
  let pos = 0;

  const writeU32 = (val: number) => {
    view.setUint32(pos, val >>> 0, true);
    pos += 4;
  };
  const writeU16 = (val: number) => {
    view.setUint16(pos, val & 0xffff, true);
    pos += 2;
  };
  const writeU8 = (val: number) => {
    out[pos] = val & 0xff;
    pos += 1;
  };
  const writePaddedString = (utf16: Uint8Array) => {
    writeU16(0); // PaddingN
    writeU16(utf16.length);
    out.set(utf16, pos);
    pos += utf16.length;
  };

  writeU32(totalSize); // 0: EOTSize
  writeU32(ttfBytes.length); // 4: FontDataSize
  writeU32(0x00020001); // 8: Version 2.1
  writeU32(0x00000000); // 12: Flags
  out.set(metrics.panose.subarray(0, 10), pos); // 16..25: FontPANOSE
  pos += 10;
  writeU8(0); // 26: Charset
  writeU8(italic ? 1 : 0); // 27: Italic
  writeU32(weight || 400); // 28: Weight
  writeU16(metrics.fsType); // 32: fsType
  writeU16(0x504c); // 34: MagicNumber
  writeU32(metrics.unicodeRange[0]); // 36
  writeU32(metrics.unicodeRange[1]); // 40
  writeU32(metrics.unicodeRange[2]); // 44
  writeU32(metrics.unicodeRange[3]); // 48
  writeU32(metrics.codePageRange[0]); // 52
  writeU32(metrics.codePageRange[1]); // 56
  writeU32(metrics.checkSumAdjustment); // 60
  writeU32(0); // 64: Reserved1
  writeU32(0); // 68: Reserved2
  writeU32(0); // 72: Reserved3
  writeU32(0); // 76: Reserved4 (pos === 80)

  writePaddedString(familyUtf16); // Padding1 + FamilyName
  writePaddedString(styleUtf16); // Padding2 + StyleName
  writePaddedString(versionUtf16); // Padding3 + VersionName
  writePaddedString(fullNameUtf16); // Padding4 + FullName
  writeU16(0); // Padding5
  writeU16(0); // RootStringSize

  out.set(ttfBytes, pos);
  return out;
}

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function variantTagName(variant: FontEmbedRequest["variant"]): string {
  if (variant === "bold") return "p:bold";
  if (variant === "italic") return "p:italic";
  if (variant === "boldItalic") return "p:boldItalic";
  return "p:regular";
}

function variantStyleLabel(variant: FontEmbedRequest["variant"]): string {
  if (variant === "bold") return "Bold";
  if (variant === "italic") return "Italic";
  if (variant === "boldItalic") return "Bold Italic";
  return "Regular";
}

/**
 * Injects embedded TrueType/EOT fonts directly into a pptxgenjs `.pptx` ArrayBuffer.
 * Respects strict ECMA-376 element order in `ppt/presentation.xml`.
 */
export async function embedFontsIntoPptxBuffer(
  pptxBuffer: ArrayBuffer,
  requests: FontEmbedRequest[],
  fetchTtf: (req: FontEmbedRequest) => Promise<Uint8Array | null>
): Promise<{ buffer: ArrayBuffer; embeddedFamilies: string[] }> {
  if (requests.length === 0) {
    return { buffer: pptxBuffer, embeddedFamilies: [] };
  }

  // Group requests by family name (case-preserving)
  const uniqueMap = new Map<string, FontEmbedRequest>();
  for (const req of requests) {
    const family = req.family.trim();
    if (!family) continue;
    const key = `${family.toLowerCase()}::${req.variant}`;
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, { ...req, family });
    }
  }

  const resolved: Array<{ req: FontEmbedRequest; eot: Uint8Array }> = [];
  await Promise.all(
    Array.from(uniqueMap.values()).map(async req => {
      try {
        const ttf = await fetchTtf(req);
        if (!ttf || ttf.length < 256) return;
        const eot = buildEotFromTtf(ttf, req.family, variantStyleLabel(req.variant), req.weight, req.italic);
        resolved.push({ req, eot });
      } catch {
        // Gracefully skip individual unreachable font
      }
    })
  );

  if (resolved.length === 0) {
    return { buffer: pptxBuffer, embeddedFamilies: [] };
  }

  const zip = await JSZip.loadAsync(pptxBuffer);
  const contentTypesFile = zip.file("[Content_Types].xml");
  const relsFile = zip.file("ppt/_rels/presentation.xml.rels");
  const presFile = zip.file("ppt/presentation.xml");
  if (!contentTypesFile || !relsFile || !presFile) {
    return { buffer: pptxBuffer, embeddedFamilies: [] };
  }

  let contentTypesXml = await contentTypesFile.async("text");
  let relsXml = await relsFile.async("text");
  let presXml = await presFile.async("text");

  // 1. Register `.fntdata` MIME type in [Content_Types].xml
  if (!/Extension="fntdata"/i.test(contentTypesXml)) {
    contentTypesXml = contentTypesXml.replace(
      "</Types>",
      '<Default Extension="fntdata" ContentType="application/x-fontdata"/></Types>'
    );
  }

  // 2. Find max existing rId number in presentation.xml.rels
  let maxRid = 0;
  for (const m of relsXml.matchAll(/Id="rId(\d+)"/g)) {
    const n = Number(m[1]);
    if (Number.isFinite(n) && n > maxRid) maxRid = n;
  }

  // 3. Write font parts & build relationships grouped by family
  const byFamily = new Map<string, Array<{ variant: FontEmbedRequest["variant"]; rId: string }>>();
  let fontIdx = 1;
  const newRels: string[] = [];

  for (const { req, eot } of resolved) {
    const fileName = `font${fontIdx++}.fntdata`;
    const rId = `rId${++maxRid}`;
    zip.file(`ppt/fonts/${fileName}`, eot);
    newRels.push(
      `<Relationship Id="${rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/font" Target="fonts/${fileName}"/>`
    );
    const list = byFamily.get(req.family) ?? [];
    list.push({ variant: req.variant, rId });
    byFamily.set(req.family, list);
  }

  relsXml = relsXml.replace("</Relationships>", `${newRels.join("")}</Relationships>`);

  // 4. Enable embedTrueTypeFonts (and saveSubsetFonts if missing) WITHOUT duplicating attributes
  const attrsToAdd: string[] = [];
  if (!/\bembedTrueTypeFonts="/i.test(presXml)) {
    attrsToAdd.push('embedTrueTypeFonts="1"');
  }
  if (!/\bsaveSubsetFonts="/i.test(presXml)) {
    attrsToAdd.push('saveSubsetFonts="1"');
  }
  if (attrsToAdd.length > 0) {
    presXml = presXml.replace("<p:presentation ", `<p:presentation ${attrsToAdd.join(" ")} `);
  }

  const embeddedEntries = Array.from(byFamily.entries()).map(([family, variants]) => {
    const variantXml = variants
      .map(v => `<${variantTagName(v.variant)} r:id="${v.rId}"/>`)
      .join("");
    return `<p:embeddedFont><p:font typeface="${escapeXmlAttr(family)}" charset="0"/>${variantXml}</p:embeddedFont>`;
  });
  const embeddedListXml = `<p:embeddedFontLst>${embeddedEntries.join("")}</p:embeddedFontLst>`;

  if (/<p:embeddedFontLst>[\s\S]*?<\/p:embeddedFontLst>/i.test(presXml)) {
    presXml = presXml.replace(/<p:embeddedFontLst>[\s\S]*?<\/p:embeddedFontLst>/i, embeddedListXml);
  } else if (/<p:notesSz[^/]*\/>/i.test(presXml)) {
    presXml = presXml.replace(/(<p:notesSz[^/]*\/>)/i, `$1${embeddedListXml}`);
  } else if (/<p:defaultTextStyle/i.test(presXml)) {
    presXml = presXml.replace(/<p:defaultTextStyle/i, `${embeddedListXml}<p:defaultTextStyle`);
  } else {
    presXml = presXml.replace("</p:presentation>", `${embeddedListXml}</p:presentation>`);
  }

  zip.file("[Content_Types].xml", contentTypesXml);
  zip.file("ppt/_rels/presentation.xml.rels", relsXml);
  zip.file("ppt/presentation.xml", presXml);

  const outBuf = await zip.generateAsync({ type: "arraybuffer", compression: "DEFLATE" });
  return { buffer: outBuf, embeddedFamilies: Array.from(byFamily.keys()) };
}
