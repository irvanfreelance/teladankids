import {
  getMetaTrackingSettings,
  listMetaTrackingRules,
} from "@/server/queries/meta-tracking";
import { listAdTrackingEvents } from "@/server/queries/ad-tracking-events";
import { MetaTrackingManager } from "@/components/admin/meta-tracking-manager";
import { AdEventLogsPanel } from "@/components/admin/ad-event-logs-panel";

export default async function MetaTrackingPage() {
  const [settings, rules, events] = await Promise.all([
    getMetaTrackingSettings(),
    listMetaTrackingRules(),
    listAdTrackingEvents("meta", 20),
  ]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold text-gray-900">
          Meta Pixel &amp; Conversions API (CAPI)
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Atur Pixel dan CAPI untuk iklan Facebook &amp; Instagram secara dinamis, termasuk
          pemetaan halaman ke event dan panduan setup.
        </p>
      </div>

      <MetaTrackingManager
        initialSettings={{
          enabled: settings.enabled,
          pixelId: settings.pixelId ?? "",
          hasCapiToken: Boolean(settings.capiAccessToken),
          testEventCode: settings.testEventCode ?? "",
          autoPageView: settings.autoPageView,
          enableCapi: settings.enableCapi,
          trackCheckoutSubmit: settings.trackCheckoutSubmit,
          trackPaidOrder: settings.trackPaidOrder,
        }}
        initialRules={rules}
      />

      <AdEventLogsPanel title="Log Pengiriman Konversi Meta CAPI (Terbaru)" events={events} />
    </div>
  );
}
