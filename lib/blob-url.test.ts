import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isVercelBlobUrl } from "./blob-url";

describe("isVercelBlobUrl", () => {
  it("menerima URL blob publik", () => {
    assert.equal(isVercelBlobUrl("https://abc123.public.blob.vercel-storage.com/products/foto.png"), true);
  });

  it("menolak URL lain", () => {
    assert.equal(isVercelBlobUrl("https://example.com/foto.png"), false);
    assert.equal(isVercelBlobUrl("bukan-url"), false);
    assert.equal(isVercelBlobUrl(null), false);
  });
});
