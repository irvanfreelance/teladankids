import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sanitizeRich } from "./html";

describe("sanitizeRich", () => {
  it("mempertahankan gambar https di deskripsi", () => {
    const html = sanitizeRich('<p>Halo</p><img src="https://abc.public.blob.vercel-storage.com/richtext/a.png" alt="contoh" />');
    assert.match(html, /<img /);
    assert.match(html, /abc\.public\.blob\.vercel-storage\.com/);
    assert.match(html, /alt="contoh"/);
  });

  it("membuang src javascript pada gambar", () => {
    const html = sanitizeRich('<img src="javascript:alert(1)" alt="x" />');
    assert.doesNotMatch(html, /javascript:/);
  });
});
