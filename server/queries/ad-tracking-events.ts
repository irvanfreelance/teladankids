import "server-only";
import { db, type Db, type Row } from "@/server/db/client";
import { n, nn } from "@/server/db/map";

export type AdPlatform = "meta" | "tiktok";
export type AdEventStatus = "pending" | "sent" | "failed";

export interface AdTrackingEventRow {
  id: number;
  platform: AdPlatform;
  eventId: string;
  eventName: string;
  orderNumber: string | null;
  payloadJson: string;
  status: AdEventStatus;
  attempts: number;
  httpStatus: number | null;
  traceId: string | null;
  lastError: string | null;
  sentAt: string | null;
  createdAt: string;
}

const mapRow = (r: Row): AdTrackingEventRow => ({
  id: n(r.id),
  platform: String(r.platform) as AdPlatform,
  eventId: String(r.event_id),
  eventName: String(r.event_name),
  orderNumber: (r.order_number as string) ?? null,
  payloadJson: String(r.payload_json),
  status: String(r.status) as AdEventStatus,
  attempts: n(r.attempts),
  httpStatus: nn(r.http_status),
  traceId: (r.trace_id as string) ?? null,
  lastError: (r.last_error as string) ?? null,
  sentAt: r.sent_at ? String(r.sent_at) : null,
  createdAt: String(r.created_at),
});

/**
 * Klaim idempotency untuk event (platform, event_id).
 * Mengembalikan row id jika baru dibuat (boleh dikirim), atau null jika sudah pernah tercatat.
 */
export async function claimAdTrackingEvent(
  input: {
    platform: AdPlatform;
    eventId: string;
    eventName: string;
    orderNumber?: string | null;
    payloadJson: string;
  },
  exec: Db = db,
): Promise<number | null> {
  const rows = await exec.query(
    `INSERT INTO ad_tracking_events (platform, event_id, event_name, order_number, payload_json, status, attempts)
     VALUES ($1, $2, $3, $4, $5, 'pending', 0)
     ON CONFLICT (platform, event_id) DO NOTHING
     RETURNING id`,
    [
      input.platform,
      input.eventId,
      input.eventName,
      input.orderNumber ?? null,
      input.payloadJson,
    ],
  );
  return rows[0] ? n(rows[0].id) : null;
}

export async function recordAdTrackingResult(
  id: number,
  result: {
    ok: boolean;
    httpStatus: number;
    traceId?: string | null;
    error?: string | null;
  },
  exec: Db = db,
): Promise<void> {
  if (result.ok) {
    await exec.query(
      `UPDATE ad_tracking_events
       SET status = 'sent',
           attempts = attempts + 1,
           http_status = $2,
           trace_id = $3,
           last_error = NULL,
           sent_at = NOW(),
           updated_at = NOW()
       WHERE id = $1`,
      [id, result.httpStatus, result.traceId ?? null],
    );
    return;
  }

  await exec.query(
    `UPDATE ad_tracking_events
     SET status = 'failed',
         attempts = attempts + 1,
         http_status = $2,
         trace_id = $3,
         last_error = $4,
         updated_at = NOW()
     WHERE id = $1`,
    [id, result.httpStatus, result.traceId ?? null, result.error ?? "Unknown error"],
  );
}

export async function listAdTrackingEvents(
  platform: AdPlatform,
  limit = 25,
  exec: Db = db,
): Promise<AdTrackingEventRow[]> {
  const rows = await exec.query(
    `SELECT id, platform, event_id, event_name, order_number, payload_json, status, attempts, http_status, trace_id, last_error, sent_at, created_at
     FROM ad_tracking_events
     WHERE platform = $1
     ORDER BY created_at DESC
     LIMIT $2`,
    [platform, limit],
  );
  return rows.map(mapRow);
}

export async function getAdTrackingEventById(
  id: number,
  exec: Db = db,
): Promise<AdTrackingEventRow | null> {
  const rows = await exec.query(
    `SELECT id, platform, event_id, event_name, order_number, payload_json, status, attempts, http_status, trace_id, last_error, sent_at, created_at
     FROM ad_tracking_events
     WHERE id = $1
     LIMIT 1`,
    [id],
  );
  return rows[0] ? mapRow(rows[0]) : null;
}
