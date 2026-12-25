import Link from "next/link";
import { listFreeShippingRules } from "@/server/queries/free-shipping";
import { listCategories } from "@/server/queries/categories";
import { removeFreeShippingRule, toggleFreeShippingRule } from "@/server/admin/actions";
import { FreeShippingForm } from "@/components/admin/free-shipping-form";
import { rp } from "@/lib/money";
import { fmtDateTime } from "@/lib/format";
import { FREE_SHIPPING_STATUS_LABEL, scheduleStatus } from "@/lib/schedule";

export default async function FreeShippingAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const sp = await searchParams;
  const [rules, categories] = await Promise.all([listFreeShippingRules(), listCategories(false)]);
  const editing = sp.edit ? rules.find((r) => r.id === Number(sp.edit)) ?? null : null;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold">Gratis Ongkir</h1>
      <p className="text-sm text-gray-600">
        Aturan di halaman ini menjadi sumber utama subsidi ongkir. Ambang di Pengaturan hanya dipakai jika belum ada aturan aktif.
      </p>
      <ul className="space-y-2">
        {rules.map((rule) => {
          const status = scheduleStatus(rule.isActive, rule.startsAt, rule.endsAt);
          return (
            <li key={rule.id} className="rounded-theme bg-white p-3 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-bold">{rule.name}</p>
                  <p className="text-gray-600">
                    Min. {rp(rule.minPurchase)} · Plafon {rule.maxSubsidy == null ? "gratis penuh" : rp(rule.maxSubsidy)}
                  </p>
                  <p className="text-xs text-gray-500">
                    Wilayah: {rule.targetProvinces?.length ? rule.targetProvinces.join(", ") : "Seluruh Indonesia"}
                    {" · "}Kurir: {rule.applicableCouriers || "semua"}
                    {" · "}Produk: {rule.applicableSaleTypes || "all"}
                    {" · "}Kategori: {rule.applicableCategoryIds?.length ? rule.applicableCategoryIds.join(", ") : "semua"}
                  </p>
                  <p className="text-xs text-gray-500">
                    {fmtDateTime(rule.startsAt)} – {fmtDateTime(rule.endsAt)} · {rule.stackableWithVoucher ? "Boleh digabung voucher" : "Tidak digabung voucher"} · Prioritas {rule.priority}
                  </p>
                </div>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-bold">{FREE_SHIPPING_STATUS_LABEL[status]}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-3">
                <Link href={`/admin/gratis-ongkir?edit=${rule.id}`} className="font-semibold text-primary">Edit</Link>
                <form action={toggleFreeShippingRule}>
                  <input type="hidden" name="id" value={rule.id} />
                  <input type="hidden" name="active" value={rule.isActive ? "0" : "1"} />
                  <button className="font-semibold text-gray-700">{rule.isActive ? "Nonaktifkan" : "Aktifkan"}</button>
                </form>
                <form action={removeFreeShippingRule}>
                  <input type="hidden" name="id" value={rule.id} />
                  <button className="font-semibold text-red-600">Hapus</button>
                </form>
              </div>
            </li>
          );
        })}
      </ul>
      <h2 className="font-bold">{editing ? `Ubah ${editing.name}` : "Aturan baru"}</h2>
      <FreeShippingForm categories={categories} rule={editing} />
    </div>
  );
}
