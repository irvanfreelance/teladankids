import "server-only";
import { db, type Db, type Row } from "@/server/db/client";
import { n } from "@/server/db/map";
import type { MetaMatchType } from "@/lib/meta-tracking";
import type {
  PublicTikTokTrackingConfig,
  TikTokTrackingRulePublic,
} from "@/lib/tiktok-tracking";

export interface TikTokTrackingSettings {
  id: number;
  enabled: boolean;
  pixelId: string | null;
  accessToken: string | null;
  testEventCode: string | null;
  autoPageView: boolean;
  enableEventsApi: boolean;
  trackCheckoutSubmit: boolean;
  trackPaidOrder: boolean;
}

export interface TikTokTrackingSettingsInput {
  enabled: boolean;
  pixelId: string | null;
  accessToken?: string | null;
  testEventCode: string | null;
  autoPageView: boolean;
  enableEventsApi: boolean;
  trackCheckoutSubmit: boolean;
  trackPaidOrder: boolean;
}

export interface TikTokTrackingRuleInput {
  name: string;
  pathPattern: string;
  matchType: MetaMatchType;
  eventName: string;
  sendPixel: boolean;
  sendEventsApi: boolean;
  customDataJson: string | null;
  enabled: boolean;
  sortOrder: number;
}

const mapSettings = (r: Row): TikTokTrackingSettings => ({
  id: n(r.id),
  enabled: Boolean(r.enabled),
  pixelId: (r.pixel_id as string) ?? null,
  accessToken: (r.access_token as string) ?? null,
  testEventCode: (r.test_event_code as string) ?? null,
  autoPageView: Boolean(r.auto_page_view),
  enableEventsApi: Boolean(r.enable_events_api),
  trackCheckoutSubmit: Boolean(r.track_checkout_submit ?? true),
  trackPaidOrder: Boolean(r.track_paid_order ?? true),
});

const mapRule = (r: Row): TikTokTrackingRulePublic => ({
  id: n(r.id),
  name: String(r.name),
  pathPattern: String(r.path_pattern),
  matchType: (String(r.match_type) as MetaMatchType) || "wildcard",
  eventName: String(r.event_name),
  sendPixel: Boolean(r.send_pixel),
  sendEventsApi: Boolean(r.send_events_api),
  customDataJson: (r.custom_data_json as string) ?? null,
  enabled: Boolean(r.enabled),
  sortOrder: n(r.sort_order),
});

const DEFAULT_SETTINGS: TikTokTrackingSettings = {
  id: 1,
  enabled: false,
  pixelId: null,
  accessToken: null,
  testEventCode: null,
  autoPageView: true,
  enableEventsApi: true,
  trackCheckoutSubmit: true,
  trackPaidOrder: true,
};

export async function getTikTokTrackingSettings(
  exec: Db = db,
): Promise<TikTokTrackingSettings> {
  const rows = await exec.query(
    `SELECT id, enabled, pixel_id, access_token, test_event_code, auto_page_view, enable_events_api, track_checkout_submit, track_paid_order
     FROM tiktok_tracking_settings
     WHERE id = 1
     LIMIT 1`,
  );
  return rows[0] ? mapSettings(rows[0]) : DEFAULT_SETTINGS;
}

export async function updateTikTokTrackingSettings(
  input: TikTokTrackingSettingsInput,
  exec: Db = db,
): Promise<void> {
  if (input.accessToken === undefined) {
    await exec.query(
      `INSERT INTO tiktok_tracking_settings (id, enabled, pixel_id, test_event_code, auto_page_view, enable_events_api, track_checkout_submit, track_paid_order, updated_at)
       VALUES (1, $1, $2, $3, $4, $5, $6, $7, NOW())
       ON CONFLICT (id) DO UPDATE SET
         enabled = EXCLUDED.enabled,
         pixel_id = EXCLUDED.pixel_id,
         test_event_code = EXCLUDED.test_event_code,
         auto_page_view = EXCLUDED.auto_page_view,
         enable_events_api = EXCLUDED.enable_events_api,
         track_checkout_submit = EXCLUDED.track_checkout_submit,
         track_paid_order = EXCLUDED.track_paid_order,
         updated_at = NOW()`,
      [
        input.enabled,
        input.pixelId,
        input.testEventCode,
        input.autoPageView,
        input.enableEventsApi,
        input.trackCheckoutSubmit,
        input.trackPaidOrder,
      ],
    );
    return;
  }

  await exec.query(
    `INSERT INTO tiktok_tracking_settings (id, enabled, pixel_id, access_token, test_event_code, auto_page_view, enable_events_api, track_checkout_submit, track_paid_order, updated_at)
     VALUES (1, $1, $2, $3, $4, $5, $6, $7, $8, NOW())
     ON CONFLICT (id) DO UPDATE SET
       enabled = EXCLUDED.enabled,
       pixel_id = EXCLUDED.pixel_id,
       access_token = EXCLUDED.access_token,
       test_event_code = EXCLUDED.test_event_code,
       auto_page_view = EXCLUDED.auto_page_view,
       enable_events_api = EXCLUDED.enable_events_api,
       track_checkout_submit = EXCLUDED.track_checkout_submit,
       track_paid_order = EXCLUDED.track_paid_order,
       updated_at = NOW()`,
    [
      input.enabled,
      input.pixelId,
      input.accessToken,
      input.testEventCode,
      input.autoPageView,
      input.enableEventsApi,
      input.trackCheckoutSubmit,
      input.trackPaidOrder,
    ],
  );
}

export async function listTikTokTrackingRules(
  exec: Db = db,
): Promise<TikTokTrackingRulePublic[]> {
  const rows = await exec.query(
    `SELECT id, name, path_pattern, match_type, event_name, send_pixel, send_events_api, custom_data_json, enabled, sort_order
     FROM tiktok_tracking_rules
     ORDER BY sort_order ASC, id ASC`,
  );
  return rows.map(mapRule);
}

export async function getPublicTikTokTrackingConfig(
  exec: Db = db,
): Promise<PublicTikTokTrackingConfig> {
  const [settings, rules] = await Promise.all([
    getTikTokTrackingSettings(exec),
    listTikTokTrackingRules(exec),
  ]);
  return {
    enabled: settings.enabled,
    pixelId: settings.pixelId,
    autoPageView: settings.autoPageView,
    enableEventsApi: settings.enableEventsApi && Boolean(settings.accessToken),
    rules: rules.filter((r) => r.enabled),
  };
}

export async function createTikTokTrackingRule(
  input: TikTokTrackingRuleInput,
  exec: Db = db,
): Promise<number> {
  const rows = await exec.query(
    `INSERT INTO tiktok_tracking_rules (name, path_pattern, match_type, event_name, send_pixel, send_events_api, custom_data_json, enabled, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id`,
    [
      input.name,
      input.pathPattern,
      input.matchType,
      input.eventName,
      input.sendPixel,
      input.sendEventsApi,
      input.customDataJson,
      input.enabled,
      input.sortOrder,
    ],
  );
  return n(rows[0].id);
}

export async function updateTikTokTrackingRule(
  id: number,
  input: TikTokTrackingRuleInput,
  exec: Db = db,
): Promise<void> {
  await exec.query(
    `UPDATE tiktok_tracking_rules SET
       name = $2,
       path_pattern = $3,
       match_type = $4,
       event_name = $5,
       send_pixel = $6,
       send_events_api = $7,
       custom_data_json = $8,
       enabled = $9,
       sort_order = $10,
       updated_at = NOW()
     WHERE id = $1`,
    [
      id,
      input.name,
      input.pathPattern,
      input.matchType,
      input.eventName,
      input.sendPixel,
      input.sendEventsApi,
      input.customDataJson,
      input.enabled,
      input.sortOrder,
    ],
  );
}

export async function toggleTikTokTrackingRule(
  id: number,
  enabled: boolean,
  exec: Db = db,
): Promise<void> {
  await exec.query(
    `UPDATE tiktok_tracking_rules SET enabled = $2, updated_at = NOW() WHERE id = $1`,
    [id, enabled],
  );
}

export async function deleteTikTokTrackingRule(id: number, exec: Db = db): Promise<void> {
  await exec.query(`DELETE FROM tiktok_tracking_rules WHERE id = $1`, [id]);
}
