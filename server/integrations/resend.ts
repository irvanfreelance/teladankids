import "server-only";
import type { SendResult } from "@/server/integrations/fonnte";

function wrapEmailHtml(bodyHtml: string): string {
  if (/<html[\s>]/i.test(bodyHtml)) return bodyHtml;
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
</head>
<body style="margin:0;padding:24px;background-color:#f6f7f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f2937;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb;">
    <tr>
      <td style="padding:24px 28px;line-height:1.6;font-size:15px;">
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td style="padding:16px 28px;background:#f9fafb;border-top:1px solid #e5e7eb;font-size:12px;color:#6b7280;text-align:center;">
        Email ini dikirim otomatis oleh Teladan Kids. Mohon tidak membalas langsung email ini.
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendEmailResend(to: string, subject: string, html: string): Promise<SendResult> {
  const domain = (process.env.RESEND_EMAIL_DOMAIN ?? "").trim() || "teladankids.id";
  const from = `Teladan Kids <no-reply@${domain}>`;
  const wrappedHtml = wrapEmailHtml(html);
  const payload = { from, to: [to], subject, html: wrappedHtml };
  const requestPayload = JSON.stringify(payload);

  const apiKey = (process.env.RESEND_API_KEY ?? "").trim();
  if (!apiKey) {
    return {
      status: "skipped",
      requestPayload,
      responsePayload: null,
      errorMessage: "RESEND_API_KEY belum dikonfigurasi",
    };
  }
  if (!to.trim()) {
    return {
      status: "skipped",
      requestPayload,
      responsePayload: null,
      errorMessage: "Alamat email penerima kosong",
    };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: requestPayload,
    });
    const text = await res.text();
    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try {
        const parsed = JSON.parse(text) as { message?: string; name?: string };
        msg = parsed.message ?? parsed.name ?? msg;
      } catch {
        // biarkan msg default
      }
      return {
        status: "failed",
        requestPayload,
        responsePayload: text,
        errorMessage: msg,
      };
    }

    return {
      status: "sent",
      requestPayload,
      responsePayload: text,
      errorMessage: null,
    };
  } catch (err) {
    return {
      status: "failed",
      requestPayload,
      responsePayload: null,
      errorMessage: err instanceof Error ? err.message : "Gagal menghubungi Resend",
    };
  }
}
