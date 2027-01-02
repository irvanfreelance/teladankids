import "server-only";
import { db, type Db, type Row } from "@/server/db/client";
import { n } from "@/server/db/map";
import type {
  MetaMatchType,
  MetaTrackingRulePublic,
  PublicMetaTrackingConfig,
} from "@/lib/meta-tracking";

export interface MetaTrackingSettings {
  id: number;
  enabled: boolean;
  pixelId: string | null;
  capiAccessToken: string | null;
  testEventCode: string | null;
  autoPageView: boolean;
  enableCapi: boolean;
  trackCheckoutSubmit: boolean;
  trackPaidOrder: boolean;
}

export interface MetaTrackingSettingsInput {
  enabled: boolean;
  pixelId: string | null;
  /** undefined = jangan ubah token yang sudah tersimpan; null = hapus token; string = simpan token baru */
  capiAccessToken?: string | null;
  testEventCode: string | null;
  autoPageView: boolean;
  enableCapi: boolean;
  trackCheckoutSubmit: boolean;
  trackPaidOrder: boolean;
}

export interface MetaTrackingRuleInput {
  name: string;
  pathPattern: string;
  matchType: MetaMatchType;
  eventName: string;
  isCustomEvent: boolean;
  sendPixel: boolean;
  sendCapi: boolean;
  customDataJson: string | null;
  enabled: boolean;
  sortOrder: number;
}

const mapSettings = (r: Row): MetaTrackingSettings => ({
  id: n(r.id),
  enabled: Boolean(r.enabled),
  pixelId: (r.pixel_id as string) ?? null,
  capiAccessToken: (r.capi_access_token as string) ?? null,
  testEventCode: (r.test_event_code as string) ?? null,
  autoPageView: Boolean(r.auto_page_view),
  enableCapi: Boolean(r.enable_capi),
  trackCheckoutSubmit: Boolean(r.track_checkout_submit ?? true),
  trackPaidOrder: Boolean(r.track_paid_order ?? true),
});

const mapRule = (r: Row): MetaTrackingRulePublic => ({
  id: n(r.id),
  name: String(r.name),
  pathPattern: String(r.path_pattern),
  matchType: (String(r.match_type) as MetaMatchType) || "wildcard",
  eventName: String(r.event_name),
  isCustomEvent: Boolean(r.is_custom_event),
  sendPixel: Boolean(r.send_pixel),
  sendCapi: Boolean(r.send_capi),
  customDataJson: (r.custom_data_json as string) ?? null,
  enabled: Boolean(r.enabled),
  sortOrder: n(r.sort_order),
});

const DEFAULT_SETTINGS: MetaTrackingSettings = {
  id: 1,
  enabled: false,
  pixelId: null,
  capiAccessToken: null,
  testEventCode: null,
  autoPageView: true,
  enableCapi: true,
  trackCheckoutSubmit: true,
  trackPaidOrder: true,
};

export async function getMetaTrackingSettings(exec: Db = db): Promise<MetaTrackingSettings> {
  const rows = await exec.query(
    `SELECT id, enabled, pixel_id, capi_access_token, test_event_code, auto_page_view, enable_capi, track_checkout_submit, track_paid_order
     FROM meta_tracking_settings
     WHERE id = 1
     LIMIT 1`,
  );
  return rows[0] ? mapSettings(rows[0]) : DEFAULT_SETTINGS;
}

export async function updateMetaTrackingSettings(
  input: MetaTrackingSettingsInput,
  exec: Db = db,
): Promise<void> {
  if (input.capiAccessToken === undefined) {
    await exec.query(
      `INSERT INTO meta_tracking_settings (id, enabled, pixel_id, test_event_code, auto_page_view, enable_capi, track_checkout_submit, track_paid_order, updated_at)
       VALUES (1, $1, $2, $3, $4, $5, $6, $7, NOW())
       ON CONFLICT (id) DO UPDATE SET
         enabled = EXCLUDED.enabled,
         pixel_id = EXCLUDED.pixel_id,
         test_event_code = EXCLUDED.test_event_code,
         auto_page_view = EXCLUDED.auto_page_view,
         enable_capi = EXCLUDED.enable_capi,
         track_checkout_submit = EXCLUDED.track_checkout_submit,
         track_paid_order = EXCLUDED.track_paid_order,
         updated_at = NOW()`,
      [
        input.enabled,
        input.pixelId,
        input.testEventCode,
        input.autoPageView,
        input.enableCapi,
        input.trackCheckoutSubmit,
        input.trackPaidOrder,
      ],
    );
    return;
  }

  await exec.query(
    `INSERT INTO meta_tracking_settings (id, enabled, pixel_id, capi_access_token, test_event_code, auto_page_view, enable_capi, track_checkout_submit, track_paid_order, updated_at)
     VALUES (1, $1, $2, $3, $4, $5, $6, $7, $8, NOW())
     ON CONFLICT (id) DO UPDATE SET
       enabled = EXCLUDED.enabled,
       pixel_id = EXCLUDED.pixel_id,
       capi_access_token = EXCLUDED.capi_access_token,
       test_event_code = EXCLUDED.test_event_code,
       auto_page_view = EXCLUDED.auto_page_view,
       enable_capi = EXCLUDED.enable_capi,
       track_checkout_submit = EXCLUDED.track_checkout_submit,
       track_paid_order = EXCLUDED.track_paid_order,
       updated_at = NOW()`,
    [
      input.enabled,
      input.pixelId,
      input.capiAccessToken,
      input.testEventCode,
      input.autoPageView,
      input.enableCapi,
      input.trackCheckoutSubmit,
      input.trackPaidOrder,
    ],
  );
}

export async function listMetaTrackingRules(exec: Db = db): Promise<MetaTrackingRulePublic[]> {
  const rows = await exec.query(
    `SELECT id, name, path_pattern, match_type, event_name, is_custom_event, send_pixel, send_capi, custom_data_json, enabled, sort_order
     FROM meta_tracking_rules
     ORDER BY sort_order ASC, id ASC`,
  );
  return rows.map(mapRule);
}

export async function getPublicMetaTrackingConfig(
  exec: Db = db,
): Promise<PublicMetaTrackingConfig> {
  const [settings, rules] = await Promise.all([
    getMetaTrackingSettings(exec),
    listMetaTrackingRules(exec),
  ]);
  return {
    enabled: settings.enabled,
    pixelId: settings.pixelId,
    autoPageView: settings.autoPageView,
    enableCapi: settings.enableCapi && Boolean(settings.capiAccessToken),
    rules: rules.filter((r) => r.enabled),
  };
}

export async function createMetaTrackingRule(
  input: MetaTrackingRuleInput,
  exec: Db = db,
): Promise<number> {
  const rows = await exec.query(
    `INSERT INTO meta_tracking_rules (name, path_pattern, match_type, event_name, is_custom_event, send_pixel, send_capi, custom_data_json, enabled, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING id`,
    [
      input.name,
      input.pathPattern,
      input.matchType,
      input.eventName,
      input.isCustomEvent,
      input.sendPixel,
      input.sendCapi,
      input.customDataJson,
      input.enabled,
      input.sortOrder,
    ],
  );
  return n(rows[0].id);
}

export async function updateMetaTrackingRule(
  id: number,
  input: MetaTrackingRuleInput,
  exec: Db = db,
): Promise<void> {
  await exec.query(
    `UPDATE meta_tracking_rules SET
       name = $2,
       path_pattern = $3,
       match_type = $4,
       event_name = $5,
       is_custom_event = $6,
       send_pixel = $7,
       send_capi = $8,
       custom_data_json = $9,
       enabled = $10,
       sort_order = $11,
       updated_at = NOW()
     WHERE id = $1`,
    [
      id,
      input.name,
      input.pathPattern,
      input.matchType,
      input.eventName,
      input.isCustomEvent,
      input.sendPixel,
      input.sendCapi,
      input.customDataJson,
      input.enabled,
      input.sortOrder,
    ],
  );
}

export async function toggleMetaTrackingRule(
  id: number,
  enabled: boolean,
  exec: Db = db,
): Promise<void> {
  await exec.query(
    `UPDATE meta_tracking_rules SET enabled = $2, updated_at = NOW() WHERE id = $1`,
    [id, enabled],
  );
}

export async function deleteMetaTrackingRule(id: number, exec: Db = db): Promise<void> {
  await exec.query(`DELETE FROM meta_tracking_rules WHERE id = $1`, [id]);
}
