import "server-only";
import { getTemplate, insertNoticeLog } from "@/server/queries/notifications";

export async function recordNotice(
  event: "ORDER_PENDING" | "ORDER_PAID" | "ORDER_SHIPPED",
  orderNumber: string,
  recipient: string,
  vars: Record<string, string>,
) {
  const template = await getTemplate(event);
  if (!template?.isActive) return;
  const message = template.message.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? "");
  await insertNoticeLog({
    templateId: template.id,
    orderNumber,
    recipient,
    channel: template.channel,
    request: JSON.stringify({ target: recipient, message, countryCode: "62" }),
    response: null,
    status: "skipped",
  });
}
