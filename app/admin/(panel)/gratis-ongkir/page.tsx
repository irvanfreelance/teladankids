import { listFreeShippingRules } from "@/server/queries/free-shipping";
import { FreeShippingTable } from "@/components/admin/free-shipping-table";
import { FREE_SHIPPING_STATUS_LABEL, scheduleStatus } from "@/lib/schedule";

export default async function FreeShippingAdminPage() {
  const rules = await listFreeShippingRules();
  const rows = rules.map((rule) => {
    const status = scheduleStatus(rule.isActive, rule.startsAt, rule.endsAt);
    const tone = status === "aktif" ? "green" : status === "terjadwal" ? "blue" : status === "berakhir" ? "amber" : "gray";
    return {
      id: rule.id,
      name: rule.name,
      minPurchase: rule.minPurchase,
      maxSubsidy: rule.maxSubsidy,
      isActive: rule.isActive,
      statusLabel: FREE_SHIPPING_STATUS_LABEL[status],
      statusTone: tone as "green" | "amber" | "gray" | "blue",
    };
  });
  return <FreeShippingTable rows={rows} />;
}
