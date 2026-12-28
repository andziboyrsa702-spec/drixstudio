import test from "node:test";
import assert from "node:assert/strict";
import { encodeQrMatrix } from "../qr-code.ts";

function checkFinder(m: boolean[][], top: number, left: number) {
  for (let dr = 0; dr < 7; dr++) {
    for (let dc = 0; dc < 7; dc++) {
      const border = dr === 0 || dr === 6 || dc === 0 || dc === 6;
      const inner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
      assert.equal(m[top + dr][left + dc], border || inner, `finder mismatch at (${top + dr},${left + dc})`);
    }
  }
}

test("encodeQrMatrix produces valid ISO/IEC 18004 structure for Live Remote URL", () => {
  const url = "http://192.168.1.50:4003/live/remote?code=ABCDEFGH";
  const m = encodeQrMatrix(url);
  const n = m.length;
  // 48 bytes with ECC M fits in Version 4 (33x33, capacity 62 bytes)
  assert.equal(n, 33);
  for (const row of m) assert.equal(row.length, n);

  // 3 finder patterns
  checkFinder(m, 0, 0);
  checkFinder(m, 0, n - 7);
  checkFinder(m, n - 7, 0);

  // Dark module at (n - 8, 8)
  assert.equal(m[n - 8][8], true);

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    assert.equal(m[6][i], i % 2 === 0);
    assert.equal(m[i][6], i % 2 === 0);
  }

  // Format info symmetry (top-left copy must match bottom-left + top-right copy)
  const tl: Array<[number, number]> = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
  ];
  const br: Array<[number, number]> = [
    [n - 1, 8], [n - 2, 8], [n - 3, 8], [n - 4, 8], [n - 5, 8], [n - 6, 8], [n - 7, 8],
    [8, n - 8], [8, n - 7], [8, n - 6], [8, n - 5], [8, n - 4], [8, n - 3], [8, n - 2], [8, n - 1]
  ];
  for (let i = 0; i < 15; i++) {
    assert.equal(m[tl[i][0]][tl[i][1]], m[br[i][0]][br[i][1]], `format bit ${i} mismatch`);
  }
});

test("encodeQrMatrix scales cleanly across versions and rejects oversized payloads", () => {
  assert.equal(encodeQrMatrix("hello").length, 21); // v1
  assert.equal(encodeQrMatrix("https://drixstudio.pages.dev/live/remote?code=AB12CD34").length, 33); // v4
  assert.equal(encodeQrMatrix("x".repeat(180)).length, 53); // v9
  assert.throws(() => encodeQrMatrix("x".repeat(250)), /too long/i);
});
