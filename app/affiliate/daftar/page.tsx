import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireCustomer } from "@/server/auth";
import { getAffiliateByCustomer } from "@/server/queries/affiliates";
import { DaftarAffiliateForm } from "@/components/affiliate/daftar-form";

async function DaftarContent() {
  const session = await requireCustomer();
  if (!session?.customerId || session.portal !== "affiliate") {
    redirect("/affiliate/login");
  }

  const existing = await getAffiliateByCustomer(session.customerId);
  if (existing) redirect("/affiliate");

  return <DaftarAffiliateForm />;
}

export default function DaftarAffiliate() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md rounded-theme bg-white p-6 text-center text-sm text-gray-500">Memuat...</div>}>
      <DaftarContent />
    </Suspense>
  );
}
