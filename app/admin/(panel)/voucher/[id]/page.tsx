import { notFound } from "next/navigation";
import { getVoucherById } from "@/server/queries/vouchers";
import { AdminPageHeader } from "@/components/admin/page-header";
import { VoucherForm } from "@/components/admin/voucher-form";

export default async function EditVoucherPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const voucher = await getVoucherById(id);
  if (!voucher) notFound();
  return (
    <div className="space-y-4">
      <AdminPageHeader title={`Ubah voucher ${voucher.code}`} backHref="/admin/voucher" backLabel="Kembali ke daftar voucher" />
      <VoucherForm voucher={voucher} />
    </div>
  );
}
