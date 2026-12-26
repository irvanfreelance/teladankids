import "server-only";
import { db, type Db, type Row } from "@/server/db/client";
import { iso, n, nn } from "@/server/db/map";

export interface NoticeTemplate {
  id: number;
  event: string;
  channel: string;
  message: string;
  isActive: boolean;
}

export interface NoticeLog {
  id: number;
  orderNumber: string | null;
  recipient: string;
  channel: string;
  status: string | null;
  request: string | null;
  createdAt: string | null;
  event: string | null;
}

const mapTemplate = (r: Row): NoticeTemplate => ({
  id: n(r.id),
  event: String(r.event_trigger),
  channel: String(r.channel),
  message: String(r.message_content),
  isActive: Boolean(r.is_active),
});

export async function getTemplate(event: string, channel = "WHATSAPP", exec: Db = db): Promise<NoticeTemplate | null> {
  const rows = await exec.query(
    `SELECT id, event_trigger, channel, message_content, is_active
     FROM notification_templates WHERE event_trigger = $1 AND channel = $2`,
    [event, channel],
  );
  return rows[0] ? mapTemplate(rows[0]) : null;
}

export async function listTemplates(exec: Db = db): Promise<NoticeTemplate[]> {
  const rows = await exec.query(
    `SELECT id, event_trigger, channel, message_content, is_active
     FROM notification_templates ORDER BY event_trigger`,
  );
  return rows.map(mapTemplate);
}

export async function getTemplateById(id: number, exec: Db = db): Promise<NoticeTemplate | null> {
  const rows = await exec.query(
    `SELECT id, event_trigger, channel, message_content, is_active
     FROM notification_templates WHERE id = $1`,
    [id],
  );
  return rows[0] ? mapTemplate(rows[0]) : null;
}

export async function updateTemplate(id: number, message: string, isActive: boolean, exec: Db = db): Promise<void> {
  await exec.query(`UPDATE notification_templates SET message_content = $2, is_active = $3 WHERE id = $1`, [id, message, isActive]);
}

export async function insertNoticeLog(
  p: { templateId: number | null; orderNumber: string; recipient: string; channel: string; request: string; response: string | null; status: string },
  exec: Db = db,
): Promise<void> {
  await exec.query(
    `INSERT INTO notification_logs (template_id, order_number, recipient, channel, request_payload, response_payload, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [p.templateId, p.orderNumber, p.recipient, p.channel, p.request, p.response, p.status],
  );
}

const mapLog = (r: Row): NoticeLog => ({
  id: n(r.id),
  orderNumber: (r.order_number as string) ?? null,
  recipient: String(r.recipient),
  channel: String(r.channel),
  status: (r.status as string) ?? null,
  request: (r.request_payload as string) ?? null,
  createdAt: iso(r.created_at),
  event: (r.event_trigger as string) ?? null,
});

export async function listNoticeLogs(limit = 200, exec: Db = db): Promise<NoticeLog[]> {
  const rows = await exec.query(
    `SELECT l.id, l.order_number, l.recipient, l.channel, l.status, l.request_payload, l.created_at, t.event_trigger
     FROM notification_logs l
     LEFT JOIN notification_templates t ON t.id = l.template_id
     ORDER BY l.id DESC LIMIT $1`,
    [limit],
  );
  return rows.map(mapLog);
}

export async function getNoticeLog(id: number, exec: Db = db): Promise<NoticeLog | null> {
  const rows = await exec.query(
    `SELECT l.id, l.order_number, l.recipient, l.channel, l.status, l.request_payload, l.created_at, t.event_trigger
     FROM notification_logs l
     LEFT JOIN notification_templates t ON t.id = l.template_id
     WHERE l.id = $1`,
    [id],
  );
  return rows[0] ? mapLog(rows[0]) : null;
}

export const noticeId = nn;
