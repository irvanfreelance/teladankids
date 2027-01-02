"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  BookOpen,
  CheckCircle2,
  ListChecks,
  Pencil,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import {
  META_PAGE_PRESETS,
  META_STANDARD_EVENTS,
  type MetaMatchType,
  type MetaTrackingRulePublic,
} from "@/lib/meta-tracking";
import {
  createMetaTrackingRuleAction,
  deleteMetaTrackingRuleAction,
  saveMetaTrackingSettingsAction,
  testMetaCapiAction,
  toggleMetaTrackingRuleAction,
  updateMetaTrackingRuleAction,
} from "@/server/admin/meta-tracking-actions";

interface SettingsView {
  enabled: boolean;
  pixelId: string;
  hasCapiToken: boolean;
  testEventCode: string;
  autoPageView: boolean;
  enableCapi: boolean;
  trackCheckoutSubmit: boolean;
  trackPaidOrder: boolean;
}

type TabKey = "config" | "rules" | "guide";

export function MetaTrackingManager({
  initialSettings,
  initialRules,
}: {
  initialSettings: SettingsView;
  initialRules: MetaTrackingRulePublic[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("config");
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  // Settings form state
  const [enabled, setEnabled] = useState(initialSettings.enabled);
  const [pixelId, setPixelId] = useState(initialSettings.pixelId);
  const [capiAccessToken, setCapiAccessToken] = useState("");
  const [clearCapiToken, setClearCapiToken] = useState(false);
  const [testEventCode, setTestEventCode] = useState(initialSettings.testEventCode);
  const [autoPageView, setAutoPageView] = useState(initialSettings.autoPageView);
  const [enableCapi, setEnableCapi] = useState(initialSettings.enableCapi);
  const [trackCheckoutSubmit, setTrackCheckoutSubmit] = useState(initialSettings.trackCheckoutSubmit);
  const [trackPaidOrder, setTrackPaidOrder] = useState(initialSettings.trackPaidOrder);

  // Rule form state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [ruleName, setRuleName] = useState("");
  const [pathPattern, setPathPattern] = useState("");
  const [matchType, setMatchType] = useState<MetaMatchType>("wildcard");
  const [eventName, setEventName] = useState("ViewContent");
  const [isCustomEvent, setIsCustomEvent] = useState(false);
  const [sendPixel, setSendPixel] = useState(true);
  const [sendCapi, setSendCapi] = useState(true);
  const [customDataJson, setCustomDataJson] = useState("");
  const [ruleEnabled, setRuleEnabled] = useState(true);
  const [sortOrder, setSortOrder] = useState("10");

  function resetRuleForm() {
    setEditingId(null);
    setRuleName("");
    setPathPattern("");
    setMatchType("wildcard");
    setEventName("ViewContent");
    setIsCustomEvent(false);
    setSendPixel(true);
    setSendCapi(true);
    setCustomDataJson("");
    setRuleEnabled(true);
    setSortOrder("10");
  }

  function startEditRule(rule: MetaTrackingRulePublic) {
    setEditingId(rule.id);
    setRuleName(rule.name);
    setPathPattern(rule.pathPattern);
    setMatchType(rule.matchType);
    setEventName(rule.eventName);
    setIsCustomEvent(rule.isCustomEvent);
    setSendPixel(rule.sendPixel);
    setSendCapi(rule.sendCapi);
    setCustomDataJson(rule.customDataJson ?? "");
    setRuleEnabled(rule.enabled);
    setSortOrder(String(rule.sortOrder));
    setTab("rules");
  }

  function applyPreset(preset: (typeof META_PAGE_PRESETS)[number]) {
    setRuleName(preset.label);
    setPathPattern(preset.pathPattern);
    setMatchType(preset.matchType);
    setEventName(preset.suggestedEvent);
    setIsCustomEvent(false);
  }

  function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const fd = new FormData();
    fd.set("enabled", String(enabled));
    fd.set("pixelId", pixelId);
    fd.set("capiAccessToken", capiAccessToken);
    fd.set("clearCapiToken", String(clearCapiToken));
    fd.set("testEventCode", testEventCode);
    fd.set("autoPageView", String(autoPageView));
    fd.set("enableCapi", String(enableCapi));
    fd.set("trackCheckoutSubmit", String(trackCheckoutSubmit));
    fd.set("trackPaidOrder", String(trackPaidOrder));

    startTransition(async () => {
      const res = await saveMetaTrackingSettingsAction(fd);
      setFeedback(res);
      if (res.ok) {
        setCapiAccessToken("");
        setClearCapiToken(false);
        router.refresh();
      }
    });
  }

  function handleTestCapi() {
    setFeedback(null);
    startTransition(async () => {
      const res = await testMetaCapiAction();
      setFeedback(res);
    });
  }

  function handleSaveRule(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const fd = new FormData();
    fd.set("name", ruleName);
    fd.set("pathPattern", pathPattern);
    fd.set("matchType", matchType);
    fd.set("eventName", eventName);
    fd.set("isCustomEvent", String(isCustomEvent));
    fd.set("sendPixel", String(sendPixel));
    fd.set("sendCapi", String(sendCapi));
    fd.set("customDataJson", customDataJson);
    fd.set("enabled", String(ruleEnabled));
    fd.set("sortOrder", sortOrder);

    startTransition(async () => {
      const res = editingId
        ? await updateMetaTrackingRuleAction(editingId, fd)
        : await createMetaTrackingRuleAction(fd);
      setFeedback(res);
      if (res.ok) {
        resetRuleForm();
        router.refresh();
      }
    });
  }

  function handleToggleRule(id: number, nextEnabled: boolean) {
    setFeedback(null);
    startTransition(async () => {
      const res = await toggleMetaTrackingRuleAction(id, nextEnabled);
      setFeedback(res);
      router.refresh();
    });
  }

  function handleDeleteRule(id: number, name: string) {
    if (!window.confirm(`Hapus aturan "${name}"?`)) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteMetaTrackingRuleAction(id);
      setFeedback(res);
      if (editingId === id) resetRuleForm();
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {/* Status ringkas */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            Status Tracking
          </p>
          <p className="mt-1 text-base font-bold text-gray-900">
            {initialSettings.enabled ? "Aktif" : "Nonaktif"}
          </p>
          <p className="mt-0.5 text-xs text-gray-500">
            Pixel ID: {initialSettings.pixelId || "Belum diisi"}
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            Conversions API (CAPI)
          </p>
          <p className="mt-1 text-base font-bold text-gray-900">
            {initialSettings.enableCapi && initialSettings.hasCapiToken
              ? "Siap (Token tersimpan)"
              : initialSettings.hasCapiToken
                ? "Token ada (CAPI nonaktif)"
                : "Belum ada token"}
          </p>
          <p className="mt-0.5 text-xs text-gray-500">
            Deduplikasi otomatis via event_id
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            Aturan Event Halaman
          </p>
          <p className="mt-1 text-base font-bold text-gray-900">
            {initialRules.filter((r) => r.enabled).length} aktif / {initialRules.length} total
          </p>
          <p className="mt-0.5 text-xs text-gray-500">
            Auto PageView: {initialSettings.autoPageView ? "Aktif" : "Nonaktif"}
          </p>
        </div>
      </div>

      {/* Tab navigasi */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        <button
          type="button"
          onClick={() => setTab("config")}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
            tab === "config"
              ? "bg-gray-900 text-white"
              : "bg-white text-gray-700 hover:bg-gray-100"
          }`}
        >
          <Activity className="h-4 w-4" />
          Konfigurasi Pixel &amp; CAPI
        </button>
        <button
          type="button"
          onClick={() => setTab("rules")}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
            tab === "rules"
              ? "bg-gray-900 text-white"
              : "bg-white text-gray-700 hover:bg-gray-100"
          }`}
        >
          <ListChecks className="h-4 w-4" />
          Aturan Halaman &amp; Event ({initialRules.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("guide")}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
            tab === "guide"
              ? "bg-gray-900 text-white"
              : "bg-white text-gray-700 hover:bg-gray-100"
          }`}
        >
          <BookOpen className="h-4 w-4" />
          Panduan Setup (FB &amp; IG Ads)
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* TAB 1: KONFIGURASI */}
      {tab === "config" && (
        <form
          onSubmit={handleSaveSettings}
          className="space-y-5 rounded-xl border border-gray-200 bg-white p-5"
        >
          <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-gray-900">
                Kredensial Meta Events Manager
              </h2>
              <p className="text-xs text-gray-500">
                Satu Pixel/Dataset dipakai bersama untuk iklan Facebook &amp; Instagram Ads.
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-gray-900">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300"
              />
              Aktifkan Tracking
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-gray-700">
                Meta Pixel ID / Dataset ID
              </label>
              <input
                type="text"
                value={pixelId}
                onChange={(e) => setPixelId(e.target.value)}
                placeholder="Contoh: 123456789012345"
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
              />
              <p className="mt-1 text-xs text-gray-500">
                Temukan di Meta Events Manager → Data Sources → Settings → Dataset ID.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700">
                Test Event Code (Opsional)
              </label>
              <input
                type="text"
                value={testEventCode}
                onChange={(e) => setTestEventCode(e.target.value)}
                placeholder="Contoh: TEST12345"
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
              />
              <p className="mt-1 text-xs text-gray-500">
                Isi saat testing di tab Test Events. Kosongkan kembali saat sudah live.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700">
              Conversions API (CAPI) Access Token
            </label>
            <input
              type="password"
              value={capiAccessToken}
              onChange={(e) => {
                setCapiAccessToken(e.target.value);
                if (e.target.value) setClearCapiToken(false);
              }}
              placeholder={
                initialSettings.hasCapiToken
                  ? "Token sudah tersimpan aman (kosongkan jika tidak ingin mengganti)"
                  : "Tempel Access Token dari Meta Events Manager"
              }
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
            />
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
              <span>
                Token disimpan hanya di server (tidak pernah dikirim ke browser pengunjung).
              </span>
              {initialSettings.hasCapiToken && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-red-600">
                  <input
                    type="checkbox"
                    checked={clearCapiToken}
                    onChange={(e) => setClearCapiToken(e.target.checked)}
                  />
                  Hapus token tersimpan
                </label>
              )}
            </div>
          </div>

          <div className="grid gap-3 rounded-lg bg-gray-50 p-4 sm:grid-cols-2">
            <label className="flex cursor-pointer items-start gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={autoPageView}
                onChange={(e) => setAutoPageView(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-gray-300"
              />
              <span>
                <strong className="block text-gray-900">Auto PageView</strong>
                <span className="text-xs text-gray-600">
                  Otomatis kirim event <code>PageView</code> di setiap halaman toko publik.
                </span>
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={enableCapi}
                onChange={(e) => setEnableCapi(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-gray-300"
              />
              <span>
                <strong className="block text-gray-900">Aktifkan Server-Side CAPI</strong>
                <span className="text-xs text-gray-600">
                  Kirim salinan event dari server dengan <code>event_id</code> yang sama agar
                  terdeduplikasi otomatis.
                </span>
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={trackCheckoutSubmit}
                onChange={(e) => setTrackCheckoutSubmit(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-gray-300"
              />
              <span>
                <strong className="block text-gray-900">Trigger CAPI saat Checkout Submit</strong>
                <span className="text-xs text-gray-600">
                  Kirim <code>InitiateCheckout</code> dari server saat pesanan dibuat (nominal &amp;
                  item asli).
                </span>
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={trackPaidOrder}
                onChange={(e) => setTrackPaidOrder(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-gray-300"
              />
              <span>
                <strong className="block text-gray-900">Trigger CAPI saat Pembayaran PAID</strong>
                <span className="text-xs text-gray-600">
                  Kirim <code>Purchase</code> dari server saat webhook Midtrans/Orchestrator lunas
                  (dengan hash email &amp; HP).
                </span>
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={pending}
              className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {pending ? "Menyimpan..." : "Simpan Konfigurasi"}
            </button>

            <button
              type="button"
              disabled={pending || !initialSettings.pixelId || !initialSettings.hasCapiToken}
              onClick={handleTestCapi}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              Kirim Test Event CAPI
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: ATURAN HALAMAN & EVENT */}
      {tab === "rules" && (
        <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
          {/* Daftar Aturan */}
          <div className="space-y-3">
            <div className="rounded-xl border border-gray-200 bg-white">
              <div className="border-b border-gray-100 px-4 py-3">
                <h2 className="text-sm font-bold text-gray-900">
                  Daftar Pemetaan Halaman → Event
                </h2>
                <p className="text-xs text-gray-500">
                  Saat pengunjung membuka halaman yang cocok, event akan dikirim sesuai pengaturan
                  Pixel dan/atau CAPI.
                </p>
              </div>

              {initialRules.length === 0 ? (
                <p className="p-5 text-sm text-gray-500">
                  Belum ada aturan event. Tambahkan di form sebelah kanan.
                </p>
              ) : (
                <div className="divide-y divide-gray-100">
                  {initialRules.map((rule) => (
                    <div
                      key={rule.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-gray-900">{rule.name}</span>
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                            {rule.eventName}
                            {rule.isCustomEvent ? " (Custom)" : ""}
                          </span>
                          {!rule.enabled && (
                            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500">
                              Nonaktif
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-gray-600">
                          Path:{" "}
                          <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-gray-800">
                            {rule.pathPattern}
                          </code>{" "}
                          <span className="text-gray-400">({rule.matchType})</span> · Jalur:{" "}
                          {[rule.sendPixel ? "Pixel" : null, rule.sendCapi ? "CAPI" : null]
                            .filter(Boolean)
                            .join(" + ")}
                        </p>
                        {rule.customDataJson && (
                          <p className="mt-0.5 truncate text-xs text-gray-500">
                            Data: <code>{rule.customDataJson}</code>
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => handleToggleRule(rule.id, !rule.enabled)}
                          className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                        >
                          {rule.enabled ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditRule(rule)}
                          aria-label="Edit aturan"
                          className="rounded-lg border border-gray-200 p-1.5 text-gray-700 hover:bg-gray-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => handleDeleteRule(rule.id, rule.name)}
                          aria-label="Hapus aturan"
                          className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Form Tambah / Edit Aturan */}
          <form
            onSubmit={handleSaveRule}
            className="space-y-4 rounded-xl border border-gray-200 bg-white p-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900">
                {editingId ? "Edit Aturan Event" : "Tambah Aturan Event"}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={resetRuleForm}
                  className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-800"
                >
                  <X className="h-3.5 w-3.5" /> Batal
                </button>
              )}
            </div>

            {/* Preset cepat */}
            <div>
              <p className="mb-1.5 text-xs font-semibold text-gray-600">
                Isi cepat dari halaman Teladan Kids:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {META_PAGE_PRESETS.map((preset) => (
                  <button
                    key={preset.pathPattern}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="rounded-md border border-gray-200 bg-gray-50 px-2 py-1 text-[11px] font-medium text-gray-700 hover:bg-gray-100"
                  >
                    {preset.pathPattern} → {preset.suggestedEvent}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700">Nama Aturan</label>
              <input
                type="text"
                required
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                placeholder="Contoh: Halaman Detail Produk"
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-[1fr_115px] gap-2">
              <div>
                <label className="block text-xs font-semibold text-gray-700">
                  Pola Path Halaman
                </label>
                <input
                  type="text"
                  required
                  value={pathPattern}
                  onChange={(e) => setPathPattern(e.target.value)}
                  placeholder="/produk/*"
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700">Cocokkan</label>
                <select
                  value={matchType}
                  onChange={(e) => setMatchType(e.target.value as MetaMatchType)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-2.5 py-2 text-sm"
                >
                  <option value="wildcard">Wildcard (*)</option>
                  <option value="exact">Persis</option>
                  <option value="prefix">Awalan</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-gray-700">Nama Event</label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-gray-600">
                  <input
                    type="checkbox"
                    checked={isCustomEvent}
                    onChange={(e) => setIsCustomEvent(e.target.checked)}
                  />
                  Custom Event
                </label>
              </div>
              {isCustomEvent ? (
                <input
                  type="text"
                  required
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  placeholder="Contoh: LihatPromoRamadan"
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              ) : (
                <select
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  {META_STANDARD_EVENTS.map((ev) => (
                    <option key={ev.value} value={ev.value}>
                      {ev.label} — {ev.description}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700">
                Parameter Tambahan JSON (Opsional)
              </label>
              <textarea
                rows={2}
                value={customDataJson}
                onChange={(e) => setCustomDataJson(e.target.value)}
                placeholder='{"currency":"IDR","content_category":"baju-anak"}'
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-mono text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-4 text-xs font-medium text-gray-700">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={sendPixel}
                  onChange={(e) => setSendPixel(e.target.checked)}
                />
                Kirim via Pixel (Browser)
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={sendCapi}
                  onChange={(e) => setSendCapi(e.target.checked)}
                />
                Kirim via CAPI (Server)
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={ruleEnabled}
                  onChange={(e) => setRuleEnabled(e.target.checked)}
                />
                Aktif
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700">Urutan</label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="mt-1 w-28 rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={pending}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {pending
                ? "Menyimpan..."
                : editingId
                  ? "Simpan Perubahan"
                  : "Tambah Aturan"}
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: PANDUAN SETUP */}
      {tab === "guide" && (
        <div className="space-y-5 rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-700">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              Panduan Setup Meta Pixel &amp; Conversions API (Facebook &amp; Instagram Ads)
            </h2>
            <p className="mt-1 text-gray-600">
              Meta Pixel dan Conversions API (CAPI) menggunakan satu <strong>Dataset / Pixel ID</strong>{" "}
              yang sama di Meta Events Manager untuk optimasi iklan <strong>Facebook</strong> maupun{" "}
              <strong>Instagram</strong>.
            </p>
          </div>

          <ol className="list-decimal space-y-4 pl-5">
            <li>
              <strong className="text-gray-900">Ambil Meta Pixel ID (Dataset ID)</strong>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-gray-600">
                <li>
                  Buka <strong>Meta Business Suite / Meta Events Manager</strong> → menu{" "}
                  <strong>Data Sources</strong>.
                </li>
                <li>
                  Pilih Dataset/Pixel toko Anda (atau buat baru: <em>Connect Data → Web</em>).
                </li>
                <li>
                  Masuk ke tab <strong>Settings</strong>, lalu salin angka{" "}
                  <strong>Dataset ID / Pixel ID</strong>.
                </li>
                <li>
                  Tempel di tab <strong>Konfigurasi Pixel &amp; CAPI</strong> di atas.
                </li>
              </ul>
            </li>

            <li>
              <strong className="text-gray-900">
                Buat Conversions API (CAPI) Access Token
              </strong>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-gray-600">
                <li>
                  Masih di <strong>Events Manager → Settings</strong>, gulir ke bagian{" "}
                  <strong>Conversions API → Set up direct integration</strong>.
                </li>
                <li>
                  Klik <strong>Generate access token</strong>, lalu salin token tersebut.
                </li>
                <li>
                  Tempel ke kolom <strong>CAPI Access Token</strong> di tab Konfigurasi lalu klik{" "}
                  <strong>Simpan Konfigurasi</strong>. Token disimpan aman di server dan tidak
                  terekspos ke browser pengunjung.
                </li>
              </ul>
            </li>

            <li>
              <strong className="text-gray-900">
                Atur Pemetaan Halaman → Event secara Dinamis
              </strong>
              <p className="mt-1 text-xs text-gray-600">
                Buka tab <strong>Aturan Halaman &amp; Event</strong> untuk menentukan halaman mana
                memicu event apa. Sistem otomatis mengirim <code>event_id</code> yang sama ke Pixel
                (Browser) dan CAPI (Server) agar Meta melakukan <strong>deduplikasi</strong>{" "}
                (tidak terhitung ganda).
              </p>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                      <th className="px-3 py-2 font-semibold">Pola Path</th>
                      <th className="px-3 py-2 font-semibold">Tipe</th>
                      <th className="px-3 py-2 font-semibold">Event Rekomendasi</th>
                      <th className="px-3 py-2 font-semibold">Kegunaan Iklan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    <tr>
                      <td className="px-3 py-1.5 font-mono">/produk/*</td>
                      <td className="px-3 py-1.5">Wildcard</td>
                      <td className="px-3 py-1.5 font-semibold">ViewContent</td>
                      <td className="px-3 py-1.5">Retargeting pengunjung yang lihat produk</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5 font-mono">/cari</td>
                      <td className="px-3 py-1.5">Exact</td>
                      <td className="px-3 py-1.5 font-semibold">Search</td>
                      <td className="px-3 py-1.5">Audiens yang aktif mencari produk</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5 font-mono">/keranjang</td>
                      <td className="px-3 py-1.5">Exact</td>
                      <td className="px-3 py-1.5 font-semibold">AddToCart</td>
                      <td className="px-3 py-1.5">Retargeting yang sudah buka keranjang</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5 font-mono">/checkout</td>
                      <td className="px-3 py-1.5">Exact</td>
                      <td className="px-3 py-1.5 font-semibold">InitiateCheckout</td>
                      <td className="px-3 py-1.5">Optimasi niat beli tinggi</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5 font-mono">/bayar/*</td>
                      <td className="px-3 py-1.5">Wildcard</td>
                      <td className="px-3 py-1.5 font-semibold">Purchase</td>
                      <td className="px-3 py-1.5">Konversi pembelian iklan FB/IG</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </li>

            <li>
              <strong className="text-gray-900">Verifikasi &amp; Testing Event</strong>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-gray-600">
                <li>
                  Di Meta Events Manager, buka tab <strong>Test Events</strong>, salin{" "}
                  <strong>Test Event Code</strong> (mis. <code>TEST12345</code>), masukkan di tab
                  Konfigurasi, lalu simpan.
                </li>
                <li>
                  Klik tombol <strong>Kirim Test Event CAPI</strong> untuk memastikan server bisa
                  mengirim ke Meta Graph API.
                </li>
                <li>
                  Buka situs toko di browser, kunjungi halaman produk / checkout, lalu cek tab{" "}
                  <strong>Test Events</strong> di Meta Events Manager: pastikan muncul event dari{" "}
                  <em>Browser</em> dan <em>Server</em> dengan status <strong>Deduplicated</strong>.
                </li>
                <li>
                  Setelah terverifikasi, <strong>kosongkan kembali Test Event Code</strong> dan
                  simpan agar event masuk ke data produksi.
                </li>
              </ul>
            </li>

            <li>
              <strong className="text-gray-900">Pakai di Iklan Facebook &amp; Instagram Ads</strong>
              <p className="mt-1 text-xs text-gray-600">
                Di <strong>Meta Ads Manager</strong>, saat membuat kampanye{" "}
                <em>Sales / Leads</em>, pilih <strong>Website</strong> lalu pilih Dataset/Pixel yang
                sama dan pilih <strong>Conversion Event</strong> (mis. <code>Purchase</code> atau{" "}
                <code>ViewContent</code>). Penempatan iklan bisa dipilih Instagram Feed, Reels,
                Stories, maupun Facebook Feed.
              </p>
            </li>
          </ol>
        </div>
      )}
    </div>
  );
}
