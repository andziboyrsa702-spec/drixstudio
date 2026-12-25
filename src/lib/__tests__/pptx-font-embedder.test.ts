import assert from "node:assert/strict";
import test from "node:test";
import JSZip from "jszip";
import PptxGenJS from "pptxgenjs";
import { buildEotFromTtf, embedFontsIntoPptxBuffer } from "../pptx-font-embedder.ts";

function makeSyntheticTtf(size = 512): Uint8Array {
  const buf = new Uint8Array(size);
  // Standard TrueType sfnt version 0x00010000
  buf[0] = 0x00;
  buf[1] = 0x01;
  buf[2] = 0x00;
  buf[3] = 0x00;
  return buf;
}

test("buildEotFromTtf emits valid W3C EOT v2.1 header wrapping TTF bytes", () => {
  const ttf = makeSyntheticTtf(400);
  const eot = buildEotFromTtf(ttf, "Playfair Display", "Regular", 400, false);
  const view = new DataView(eot.buffer, eot.byteOffset, eot.byteLength);

  assert.equal(view.getUint32(0, true), eot.byteLength); // EOTSize
  assert.equal(view.getUint32(4, true), ttf.byteLength); // FontDataSize
  assert.equal(view.getUint32(8, true), 0x00020001); // Version 2.1
  assert.equal(view.getUint32(12, true), 0); // Flags = uncompressed
  assert.equal(view.getUint32(28, true), 400); // Weight
  assert.equal(view.getUint16(32, true), 0); // fsType = installable
  assert.equal(view.getUint16(34, true), 0x504c); // MagicNumber 'LP'

  // Tail must be exact raw TTF payload
  assert.deepEqual(eot.slice(eot.length - ttf.length), ttf);
});

test("embedFontsIntoPptxBuffer injects ppt/fonts/*.fntdata, Content_Types, rels, and embeddedFontLst in ECMA-376 order", async () => {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  const s = pptx.addSlide();
  s.addText("Hello Studio", { x: 1, y: 1, w: 6, h: 1, fontFace: "Playfair Display", fontSize: 48 });
  const rawBuf = (await pptx.write({ outputType: "arraybuffer" })) as ArrayBuffer;

  const ttf = makeSyntheticTtf(512);
  const { buffer, embeddedFamilies } = await embedFontsIntoPptxBuffer(
    rawBuf,
    [
      { family: "Playfair Display", variant: "regular", weight: 400, italic: false },
      { family: "Playfair Display", variant: "bold", weight: 700, italic: false }
    ],
    async () => ttf
  );

  assert.deepEqual(embeddedFamilies, ["Playfair Display"]);

  const zip = await JSZip.loadAsync(buffer);
  assert.ok(zip.file("ppt/fonts/font1.fntdata"));
  assert.ok(zip.file("ppt/fonts/font2.fntdata"));

  const ct = await zip.file("[Content_Types].xml")!.async("text");
  assert.ok(ct.includes('Extension="fntdata" ContentType="application/x-fontdata"'));

  const rels = await zip.file("ppt/_rels/presentation.xml.rels")!.async("text");
  assert.ok(rels.includes('relationships/font" Target="fonts/font1.fntdata"'));
  assert.ok(rels.includes('relationships/font" Target="fonts/font2.fntdata"'));

  const pres = await zip.file("ppt/presentation.xml")!.async("text");
  assert.equal((pres.match(/\bembedTrueTypeFonts="/g) ?? []).length, 1, "embedTrueTypeFonts must appear exactly once");
  assert.equal((pres.match(/\bsaveSubsetFonts="/g) ?? []).length, 1, "saveSubsetFonts must appear exactly once (no duplicate XML attr)");
  assert.ok(pres.includes('<p:embeddedFont><p:font typeface="Playfair Display" charset="0"/>'));
  assert.ok(pres.includes("<p:regular "));
  assert.ok(pres.includes("<p:bold "));

  // Verify ECMA-376 element order: notesSz < embeddedFontLst < defaultTextStyle
  const idxNotes = pres.indexOf("<p:notesSz");
  const idxEmb = pres.indexOf("<p:embeddedFontLst>");
  const idxDefault = pres.indexOf("<p:defaultTextStyle");
  assert.ok(idxNotes > 0 && idxEmb > idxNotes && (idxDefault === -1 || idxDefault > idxEmb));
});
