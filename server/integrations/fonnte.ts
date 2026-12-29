import "server-only";

export interface SendResult {
  status: "sent" | "failed" | "skipped";
  requestPayload: string;
  responsePayload: string | null;
  errorMessage: string | null;
}

export function normalizeWaPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  return digits;
}

export async function sendWhatsAppFonnte(target: string, message: string): Promise<SendResult> {
  const phone = normalizeWaPhone(target);
  const body = { target: phone, message, countryCode: "62" };
  const requestPayload = JSON.stringify(body);

  const token = (process.env.FONNTE_TOKEN ?? "").trim();
  if (!token) {
    return {
      status: "skipped",
      requestPayload,
      responsePayload: null,
      errorMessage: "FONNTE_TOKEN belum dikonfigurasi",
    };
  }
  if (!phone) {
    return {
      status: "skipped",
      requestPayload,
      responsePayload: null,
      errorMessage: "Nomor WhatsApp penerima kosong",
    };
  }

  try {
    const form = new URLSearchParams();
    form.set("target", phone);
    form.set("message", message);
    form.set("countryCode", "62");

    const res = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: { Authorization: token },
      body: form,
    });
    const text = await res.text();
    let ok = res.ok;
    try {
      const parsed = JSON.parse(text) as { status?: boolean; reason?: string };
      if (typeof parsed.status === "boolean") ok = ok && parsed.status;
      if (!ok) {
        return {
          status: "failed",
          requestPayload,
          responsePayload: text,
          errorMessage: parsed.reason ?? `HTTP ${res.status}`,
        };
      }
    } catch {
      if (!res.ok) {
        return {
          status: "failed",
          requestPayload,
          responsePayload: text,
          errorMessage: `HTTP ${res.status}`,
        };
      }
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
      errorMessage: err instanceof Error ? err.message : "Gagal menghubungi Fonnte",
    };
  }
}
