import "server-only";
import { after } from "next/server";
import { findCustomerEmailById, getTemplate, insertNoticeLog } from "@/server/queries/notifications";
import { sendWhatsAppFonnte } from "@/server/integrations/fonnte";
import { sendEmailResend } from "@/server/integrations/resend";

export interface NoticeRecipients {
  phone?: string | null;
  email?: string | null;
  customerId?: number | null;
}

export function renderTemplateVars(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? "");
}

const INSTANT_PAY_PATTERN = /\b(qris|gopay|shopeepay|dana|ovo|linkaja|ewallet|e-wallet)\b/i;

function isInstantPayMethod(metode: string | undefined): boolean {
  return Boolean(metode && INSTANT_PAY_PATTERN.test(metode));
}

async function sendNoticeNow(
  event: "ORDER_PENDING" | "ORDER_PAID" | "ORDER_SHIPPED",
  orderNumber: string,
  recipients: string | NoticeRecipients,
  vars: Record<string, string>,
  skipChannels: ("WHATSAPP" | "EMAIL")[] = [],
): Promise<void> {
  const target: NoticeRecipients = typeof recipients === "string" ? { phone: recipients } : recipients;
  const phone = (target.phone ?? "").trim();
  let email = (target.email ?? "").trim();

  if (!email && target.customerId) {
    try {
      email = ((await findCustomerEmailById(target.customerId)) ?? "").trim();
    } catch {
      email = "";
    }
  }

  const skipWa =
    skipChannels.includes("WHATSAPP") ||
    (event === "ORDER_PENDING" && isInstantPayMethod(vars.metode));

  // Jalankan WhatsApp dan Email secara paralel agar cepat dan saling terisolasi.
  await Promise.allSettled([
    (async () => {
      if (skipWa) return;
      try {
        const waTemplate = await getTemplate(event, "WHATSAPP");
        if (!waTemplate?.isActive) return;
        const message = renderTemplateVars(waTemplate.message, vars);
        const result = await sendWhatsAppFonnte(phone, message);
        await insertNoticeLog({
          templateId: waTemplate.id,
          orderNumber,
          recipient: phone || "-",
          channel: "WHATSAPP",
          request: result.requestPayload,
          response: result.responsePayload,
          status: result.status,
          errorMessage: result.errorMessage,
        });
      } catch (err) {
        await insertNoticeLog({
          templateId: null,
          orderNumber,
          recipient: phone || "-",
          channel: "WHATSAPP",
          request: JSON.stringify({ event, orderNumber, phone }),
          response: null,
          status: "failed",
          errorMessage: err instanceof Error ? err.message : "Gagal memproses notifikasi WhatsApp",
        }).catch(() => {});
      }
    })(),
    (async () => {
      try {
        const emailTemplate = await getTemplate(event, "EMAIL");
        if (!emailTemplate?.isActive) return;
        const subject = renderTemplateVars(emailTemplate.subject || `Notifikasi Pesanan ${orderNumber}`, vars);
        const html = renderTemplateVars(emailTemplate.message, vars);
        const result = await sendEmailResend(email, subject, html);
        await insertNoticeLog({
          templateId: emailTemplate.id,
          orderNumber,
          recipient: email || "-",
          channel: "EMAIL",
          request: result.requestPayload,
          response: result.responsePayload,
          status: result.status,
          errorMessage: result.errorMessage,
        });
      } catch (err) {
        await insertNoticeLog({
          templateId: null,
          orderNumber,
          recipient: email || "-",
          channel: "EMAIL",
          request: JSON.stringify({ event, orderNumber, email }),
          response: null,
          status: "failed",
          errorMessage: err instanceof Error ? err.message : "Gagal memproses notifikasi Email",
        }).catch(() => {});
      }
    })(),
  ]);
}

/**
 * Mengirim notifikasi secara async (non-blocking) menggunakan Next.js `after()`
 * agar proses utama (checkout, webhook payment, update status admin) tidak terblokir.
 * Jika dipanggil di luar konteks request Next.js, otomatis fallback ke fire-and-forget.
 */
export function recordNotice(
  event: "ORDER_PENDING" | "ORDER_PAID" | "ORDER_SHIPPED",
  orderNumber: string,
  recipients: string | NoticeRecipients,
  vars: Record<string, string>,
  options?: { skipChannels?: ("WHATSAPP" | "EMAIL")[] },
): void {
  const run = () => {
    void sendNoticeNow(event, orderNumber, recipients, vars, options?.skipChannels).catch(() => {});
  };
  try {
    after(run);
  } catch {
    run();
  }
}
