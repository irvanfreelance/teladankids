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
import type { MetaMatchType } from "@/lib/meta-tracking";
import {
  TIKTOK_PAGE_PRESETS,
  TIKTOK_STANDARD_EVENTS,
  type TikTokTrackingRulePublic,
} from "@/lib/tiktok-tracking";
import {
  createTikTokTrackingRuleAction,
  deleteTikTokTrackingRuleAction,
  saveTikTokTrackingSettingsAction,
  testTikTokEventsApiAction,
  toggleTikTokTrackingRuleAction,
  updateTikTokTrackingRuleAction,
} from "@/server/admin/tiktok-tracking-actions";

interface SettingsView {
  enabled: boolean;
  pixelId: string;
  hasAccessToken: boolean;
  testEventCode: string;
  autoPageView: boolean;
  enableEventsApi: boolean;
  trackCheckoutSubmit: boolean;
  trackPaidOrder: boolean;
}

type TabKey = "config" | "rules" | "guide";

export function TikTokTrackingManager({
  initialSettings,
  initialRules,
}: {
  initialSettings: SettingsView;
  initialRules: TikTokTrackingRulePublic[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("config");
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  // Settings form state
  const [enabled, setEnabled] = useState(initialSettings.enabled);
  const [pixelId, setPixelId] = useState(initialSettings.pixelId);
  const [accessToken, setAccessToken] = useState("");
  const [clearAccessToken, setClearAccessToken] = useState(false);
  const [testEventCode, setTestEventCode] = useState(initialSettings.testEventCode);
  const [autoPageView, setAutoPageView] = useState(initialSettings.autoPageView);
  const [enableEventsApi, setEnableEventsApi] = useState(initialSettings.enableEventsApi);
  const [trackCheckoutSubmit, setTrackCheckoutSubmit] = useState(
    initialSettings.trackCheckoutSubmit,
  );
  const [trackPaidOrder, setTrackPaidOrder] = useState(initialSettings.trackPaidOrder);

  // Rule form state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [ruleName, setRuleName] = useState("");
  const [pathPattern, setPathPattern] = useState("");
  const [matchType, setMatchType] = useState<MetaMatchType>("wildcard");
  const [eventName, setEventName] = useState("ViewContent");
  const [customEventMode, setCustomEventMode] = useState(false);
  const [sendPixel, setSendPixel] = useState(true);
  const [sendEventsApi, setSendEventsApi] = useState(true);
  const [customDataJson, setCustomDataJson] = useState("");
  const [ruleEnabled, setRuleEnabled] = useState(true);
  const [sortOrder, setSortOrder] = useState("10");

  function resetRuleForm() {
    setEditingId(null);
    setRuleName("");
    setPathPattern("");
    setMatchType("wildcard");
    setEventName("ViewContent");
    setCustomEventMode(false);
    setSendPixel(true);
    setSendEventsApi(true);
    setCustomDataJson("");
    setRuleEnabled(true);
    setSortOrder("10");
  }

  function startEditRule(rule: TikTokTrackingRulePublic) {
    const isStandard = TIKTOK_STANDARD_EVENTS.some((e) => e.value === rule.eventName);
    setEditingId(rule.id);
    setRuleName(rule.name);
    setPathPattern(rule.pathPattern);
    setMatchType(rule.matchType);
    setEventName(rule.eventName);
    setCustomEventMode(!isStandard);
    setSendPixel(rule.sendPixel);
    setSendEventsApi(rule.sendEventsApi);
    setCustomDataJson(rule.customDataJson ?? "");
    setRuleEnabled(rule.enabled);
    setSortOrder(String(rule.sortOrder));
    setTab("rules");
  }

  function applyPreset(preset: (typeof TIKTOK_PAGE_PRESETS)[number]) {
    setRuleName(preset.label);
    setPathPattern(preset.pathPattern);
    setMatchType(preset.matchType);
    setEventName(preset.suggestedEvent);
    setCustomEventMode(false);
  }

  function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const fd = new FormData();
    fd.set("enabled", String(enabled));
    fd.set("pixelId", pixelId);
    fd.set("accessToken", accessToken);
    fd.set("clearAccessToken", String(clearAccessToken));
    fd.set("testEventCode", testEventCode);
    fd.set("autoPageView", String(autoPageView));
    fd.set("enableEventsApi", String(enableEventsApi));
    fd.set("trackCheckoutSubmit", String(trackCheckoutSubmit));
    fd.set("trackPaidOrder", String(trackPaidOrder));

    startTransition(async () => {
      const res = await saveTikTokTrackingSettingsAction(fd);
      setFeedback(res);
      if (res.ok) {
        setAccessToken("");
        setClearAccessToken(false);
        router.refresh();
      }
    });
  }

  function handleTestEventsApi() {
    setFeedback(null);
    startTransition(async () => {
      const res = await testTikTokEventsApiAction();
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
    fd.set("sendPixel", String(sendPixel));
    fd.set("sendEventsApi", String(sendEventsApi));
    fd.set("customDataJson", customDataJson);
    fd.set("enabled", String(ruleEnabled));
    fd.set("sortOrder", sortOrder);

    startTransition(async () => {
      const res = editingId
        ? await updateTikTokTrackingRuleAction(editingId, fd)
        : await createTikTokTrackingRuleAction(fd);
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
      const res = await toggleTikTokTrackingRuleAction(id, nextEnabled);
      setFeedback(res);
      router.refresh();
    });
  }

  function handleDeleteRule(id: number, name: string) {
    if (!window.confirm(`Hapus aturan "${name}"?`)) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteTikTokTrackingRuleAction(id);
      setFeedback(res);
      if (editingId === id) resetRuleForm();
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            Status TikTok Tracking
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
            TikTok Events API (Server)
          </p>
          <p className="mt-1 text-base font-bold text-gray-900">
            {initialSettings.enableEventsApi && initialSettings.hasAccessToken
              ? "Siap (Token tersimpan)"
              : initialSettings.hasAccessToken
                ? "Token ada (API nonaktif)"
                : "Belum ada token"}
          </p>
          <p className="mt-0.5 text-xs text-gray-500">Deduplikasi otomatis via event_id</p>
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
          Konfigurasi Pixel &amp; Events API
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
          Panduan Setup TikTok Ads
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

      {tab === "config" && (
        <form
          onSubmit={handleSaveSettings}
          className="space-y-5 rounded-xl border border-gray-200 bg-white p-5"
        >
          <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-gray-900">
                Kredensial TikTok Events Manager
              </h2>
              <p className="text-xs text-gray-500">
                Hubungkan TikTok Pixel (Browser) dan Events API (Server) untuk optimasi TikTok Ads.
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
              <label className="block text-xs font-semibold text-gray-700">TikTok Pixel ID</label>
              <input
                type="text"
                value={pixelId}
                onChange={(e) => setPixelId(e.target.value)}
                placeholder="Contoh: CXXXXXXXXXXXXXXXXXXX"
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
              />
              <p className="mt-1 text-xs text-gray-500">
                Temukan di TikTok Ads Manager → Tools → Events → Web Events → Settings.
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
                Isi saat testing di tab Test Events. Kosongkan kembali saat live.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700">
              TikTok Events API Access Token
            </label>
            <input
              type="password"
              value={accessToken}
              onChange={(e) => {
                setAccessToken(e.target.value);
                if (e.target.value) setClearAccessToken(false);
              }}
              placeholder={
                initialSettings.hasAccessToken
                  ? "Token sudah tersimpan aman (kosongkan jika tidak ingin mengganti)"
                  : "Tempel Access Token dari TikTok Events Manager"
              }
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
            />
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
              <span>Token disimpan hanya di server (tidak pernah dikirim ke browser).</span>
              {initialSettings.hasAccessToken && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-red-600">
                  <input
                    type="checkbox"
                    checked={clearAccessToken}
                    onChange={(e) => setClearAccessToken(e.target.checked)}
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
                  Otomatis kirim <code>ttq.page()</code> di setiap halaman toko publik.
                </span>
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={enableEventsApi}
                onChange={(e) => setEnableEventsApi(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-gray-300"
              />
              <span>
                <strong className="block text-gray-900">Aktifkan Server-Side Events API</strong>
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
                <strong className="block text-gray-900">Trigger saat Checkout Submit</strong>
                <span className="text-xs text-gray-600">
                  Kirim <code>PlaceAnOrder</code> dari server saat pesanan dibuat (nominal &amp;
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
                <strong className="block text-gray-900">Trigger saat Pembayaran PAID</strong>
                <span className="text-xs text-gray-600">
                  Kirim <code>CompletePayment</code> dari server saat webhook Midtrans/Orchestrator
                  lunas (dengan hash email &amp; HP).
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
              disabled={pending || !initialSettings.pixelId || !initialSettings.hasAccessToken}
              onClick={handleTestEventsApi}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              Kirim Test Event TikTok
            </button>
          </div>
        </form>
      )}

      {tab === "rules" && (
        <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
          <div className="rounded-xl border border-gray-200 bg-white">
            <div className="border-b border-gray-100 px-4 py-3">
              <h2 className="text-sm font-bold text-gray-900">
                Daftar Pemetaan Halaman → Event TikTok
              </h2>
              <p className="text-xs text-gray-500">
                Tentukan halaman mana memicu event apa di TikTok Pixel &amp; Events API.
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
                        <span className="rounded-full bg-pink-50 px-2 py-0.5 text-xs font-semibold text-pink-700">
                          {rule.eventName}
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
                        {[rule.sendPixel ? "Pixel" : null, rule.sendEventsApi ? "Events API" : null]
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

            <div>
              <p className="mb-1.5 text-xs font-semibold text-gray-600">
                Isi cepat dari halaman Teladan Kids:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {TIKTOK_PAGE_PRESETS.map((preset) => (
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
                    checked={customEventMode}
                    onChange={(e) => setCustomEventMode(e.target.checked)}
                  />
                  Ketik manual
                </label>
              </div>
              {customEventMode ? (
                <input
                  type="text"
                  required
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  placeholder="Contoh: CustomPromoView"
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              ) : (
                <select
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  {TIKTOK_STANDARD_EVENTS.map((ev) => (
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
                placeholder='{"currency":"IDR","content_type":"product"}'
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
                  checked={sendEventsApi}
                  onChange={(e) => setSendEventsApi(e.target.checked)}
                />
                Kirim via Events API (Server)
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

      {tab === "guide" && (
        <div className="space-y-5 rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-700">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              Panduan Setup TikTok Pixel &amp; Events API
            </h2>
            <p className="mt-1 text-gray-600">
              Gabungkan <strong>TikTok Pixel (Browser)</strong> dan{" "}
              <strong>TikTok Events API (Server)</strong> agar konversi iklan TikTok tetap akurat
              meski pengunjung memakai ad-blocker atau iOS.
            </p>
          </div>

          <ol className="list-decimal space-y-4 pl-5">
            <li>
              <strong className="text-gray-900">Ambil TikTok Pixel ID</strong>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-gray-600">
                <li>
                  Buka <strong>TikTok Ads Manager → Tools → Events → Web Events</strong>.
                </li>
                <li>
                  Pilih Pixel toko Anda (atau buat baru: <em>Manual Setup → TikTok Pixel + Events API</em>).
                </li>
                <li>
                  Buka tab <strong>Settings</strong> lalu salin <strong>Pixel ID</strong> (kode
                  alfanumerik ~20 karakter), tempel di tab <strong>Konfigurasi</strong> di atas.
                </li>
              </ul>
            </li>

            <li>
              <strong className="text-gray-900">Buat Events API Access Token</strong>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-gray-600">
                <li>
                  Di <strong>Events Manager → Settings</strong>, bagian <strong>Events API</strong>,
                  klik <strong>Generate Access Token</strong>.
                </li>
                <li>
                  Salin token dan tempel di kolom <strong>TikTok Events API Access Token</strong>{" "}
                  lalu klik <strong>Simpan Konfigurasi</strong>.
                </li>
              </ul>
            </li>

            <li>
              <strong className="text-gray-900">Trigger Otomatis Checkout &amp; PAID</strong>
              <p className="mt-1 text-xs text-gray-600">
                Jika opsi <strong>Trigger saat Checkout Submit</strong> dan{" "}
                <strong>Trigger saat Pembayaran PAID</strong> aktif, server otomatis mengirim{" "}
                <code>PlaceAnOrder</code> saat pesanan dibuat dan <code>CompletePayment</code> saat
                pembayaran lunas (lengkap dengan nominal rupiah, order ID, dan hash SHA-256
                email/HP).
              </p>
            </li>

            <li>
              <strong className="text-gray-900">Verifikasi &amp; Testing</strong>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-gray-600">
                <li>
                  Buka tab <strong>Test Events</strong> di TikTok Events Manager, salin{" "}
                  <strong>Test Event Code</strong>, masukkan di Admin lalu simpan.
                </li>
                <li>
                  Klik <strong>Kirim Test Event TikTok</strong> untuk menguji koneksi server.
                </li>
                <li>
                  Setelah terverifikasi, <strong>kosongkan kembali Test Event Code</strong> dan
                  simpan agar event masuk ke data produksi.
                </li>
              </ul>
            </li>
          </ol>
        </div>
      )}
    </div>
  );
}
