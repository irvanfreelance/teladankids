import {
  getTikTokTrackingSettings,
  listTikTokTrackingRules,
} from "@/server/queries/tiktok-tracking";
import { listAdTrackingEvents } from "@/server/queries/ad-tracking-events";
import { TikTokTrackingManager } from "@/components/admin/tiktok-tracking-manager";
import { AdEventLogsPanel } from "@/components/admin/ad-event-logs-panel";

export default async function TikTokTrackingPage() {
  const [settings, rules, events] = await Promise.all([
    getTikTokTrackingSettings(),
    listTikTokTrackingRules(),
    listAdTrackingEvents("tiktok", 20),
  ]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold text-gray-900">
          TikTok Pixel &amp; Events API
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Atur TikTok Pixel (Browser) dan TikTok Events API (Server) secara dinamis, termasuk
          pemetaan halaman ke event, trigger checkout/PAID, dan panduan setup.
        </p>
      </div>

      <TikTokTrackingManager
        initialSettings={{
          enabled: settings.enabled,
          pixelId: settings.pixelId ?? "",
          hasAccessToken: Boolean(settings.accessToken),
          testEventCode: settings.testEventCode ?? "",
          autoPageView: settings.autoPageView,
          enableEventsApi: settings.enableEventsApi,
          trackCheckoutSubmit: settings.trackCheckoutSubmit,
          trackPaidOrder: settings.trackPaidOrder,
        }}
        initialRules={rules}
      />

      <AdEventLogsPanel title="Log Pengiriman Konversi TikTok Events API (Terbaru)" events={events} />
    </div>
  );
}
