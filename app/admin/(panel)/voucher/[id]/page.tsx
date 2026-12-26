import { notFound } from "next/navigation";
import { getVoucherById } from "@/server/queries/vouchers";
import { FormPage } from "@/components/admin/form-page";
import { VoucherForm } from "@/components/admin/voucher-form";

export default async function EditVoucherPage({ params }: { params: Promise<{ id: string }> }) {
  const voucher = await getVoucherById(Number((await params).id));
  if (!voucher) notFound();
  return (
    <FormPage title={`Ubah ${voucher.code}`} backHref="/admin/voucher">
      <VoucherForm voucher={voucher} />
    </FormPage>
  );
}
