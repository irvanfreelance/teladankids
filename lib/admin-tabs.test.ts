import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { adminTabHref, firstSearchParam, resolveAdminTab } from "./admin-tabs";

describe("admin tabs", () => {
  it("mengambil nilai pertama dari search param", () => {
    assert.equal(firstSearchParam("log"), "log");
    assert.equal(firstSearchParam(["materi", "log"]), "materi");
    assert.equal(firstSearchParam(undefined), undefined);
  });

  it("mengembalikan tab yang sah atau fallback", () => {
    const ids = ["template", "log"] as const;
    assert.equal(resolveAdminTab("log", ids), "log");
    assert.equal(resolveAdminTab("asing", ids), "template");
    assert.equal(resolveAdminTab(undefined, ids), "template");
    assert.equal(resolveAdminTab(["log"], ids), "log");
  });

  it("menyusun href tab dan mempertahankan query lain", () => {
    assert.equal(adminTabHref("/admin/notifikasi", "template", "template"), "/admin/notifikasi");
    assert.equal(adminTabHref("/admin/notifikasi", "log", "template"), "/admin/notifikasi?tab=log");
    assert.equal(
      adminTabHref("/admin/laporan", "transaksi", "grafik", { from: "2026-01-01", to: "2026-01-31" }),
      "/admin/laporan?from=2026-01-01&to=2026-01-31&tab=transaksi",
    );
    assert.equal(
      adminTabHref("/admin/laporan", "grafik", "grafik", { from: "2026-01-01", to: "2026-01-31" }),
      "/admin/laporan?from=2026-01-01&to=2026-01-31",
    );
  });
});
