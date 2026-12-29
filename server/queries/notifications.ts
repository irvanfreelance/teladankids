import "server-only";
import { db, type Db, type Row } from "@/server/db/client";
import { iso, n, nn } from "@/server/db/map";

export interface NoticeTemplate {
  id: number;
  event: string;
  channel: string;
  subject: string | null;
  message: string;
  isActive: boolean;
  updatedAt: string | null;
}

export interface NoticeLog {
  id: number;
  orderNumber: string | null;
  recipient: string;
  channel: string;
  status: string | null;
  request: string | null;
  response: string | null;
  errorMessage: string | null;
  createdAt: string | null;
  event: string | null;
}

const mapTemplate = (r: Row): NoticeTemplate => ({
  id: n(r.id),
  event: String(r.event_trigger),
  channel: String(r.channel),
  subject: (r.subject as string) ?? null,
  message: String(r.message_content),
  isActive: Boolean(r.is_active),
  updatedAt: iso(r.updated_at),
});

export async function getTemplate(event: string, channel = "WHATSAPP", exec: Db = db): Promise<NoticeTemplate | null> {
  const rows = await exec.query(
    `SELECT id, event_trigger, channel, subject, message_content, is_active, updated_at
     FROM notification_templates WHERE event_trigger = $1 AND channel = $2`,
    [event, channel],
  );
  return rows[0] ? mapTemplate(rows[0]) : null;
}

export async function listTemplates(exec: Db = db): Promise<NoticeTemplate[]> {
  const rows = await exec.query(
    `SELECT id, event_trigger, channel, subject, message_content, is_active, updated_at
     FROM notification_templates ORDER BY event_trigger, channel`,
  );
  return rows.map(mapTemplate);
}

export async function getTemplateById(id: number, exec: Db = db): Promise<NoticeTemplate | null> {
  const rows = await exec.query(
    `SELECT id, event_trigger, channel, subject, message_content, is_active, updated_at
     FROM notification_templates WHERE id = $1`,
    [id],
  );
  return rows[0] ? mapTemplate(rows[0]) : null;
}

export async function updateTemplate(
  id: number,
  message: string,
  isActive: boolean,
  subject: string | null = null,
  exec: Db = db,
): Promise<void> {
  await exec.query(
    `UPDATE notification_templates
     SET subject = $2, message_content = $3, is_active = $4, updated_at = now()
     WHERE id = $1`,
    [id, subject, message, isActive],
  );
}

export async function insertNoticeLog(
  p: {
    templateId: number | null;
    orderNumber: string;
    recipient: string;
    channel: string;
    request: string;
    response: string | null;
    status: string;
    errorMessage?: string | null;
  },
  exec: Db = db,
): Promise<void> {
  await exec.query(
    `INSERT INTO notification_logs (template_id, order_number, recipient, channel, request_payload, response_payload, status, error_message)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [p.templateId, p.orderNumber, p.recipient, p.channel, p.request, p.response, p.status, p.errorMessage ?? null],
  );
}

export async function listNoticeLogs(limit = 40, exec: Db = db): Promise<NoticeLog[]> {
  const rows = await exec.query(
    `SELECT l.id, l.order_number, l.recipient, l.channel, l.status, l.request_payload, l.response_payload, l.error_message, l.created_at, t.event_trigger
     FROM notification_logs l
     LEFT JOIN notification_templates t ON t.id = l.template_id
     ORDER BY l.id DESC LIMIT $1`,
    [limit],
  );
  return rows.map((r) => ({
    id: n(r.id),
    orderNumber: (r.order_number as string) ?? null,
    recipient: String(r.recipient),
    channel: String(r.channel),
    status: (r.status as string) ?? null,
    request: (r.request_payload as string) ?? null,
    response: (r.response_payload as string) ?? null,
    errorMessage: (r.error_message as string) ?? null,
    createdAt: iso(r.created_at),
    event: (r.event_trigger as string) ?? null,
  }));
}

export async function findCustomerEmailById(customerId: number, exec: Db = db): Promise<string | null> {
  const rows = await exec.query(`SELECT email FROM customers WHERE id = $1`, [customerId]);
  return rows[0]?.email ? String(rows[0].email) : null;
}

export const noticeId = nn;
