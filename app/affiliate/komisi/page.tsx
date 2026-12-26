import { Suspense } from "react";
import { requireActiveAffiliate } from "@/server/affiliate/guard";
import { listCommissions } from "@/server/queries/affiliates";
import { promoteDueCommissions } from "@/server/queries/commissions";
import { rp } from "@/lib/money";
import { maskOrder } from "@/lib/format";

async function AffiliateCommissionsContent() {
  const aff = await requireActiveAffiliate();
  await promoteDueCommissions();
  const commissions = await listCommissions(aff.id);

  return (
    <section className="rounded-theme bg-white p-4 shadow-2xs">
      <h1 className="mb-3 text-xl font-extrabold">Komisi</h1>
      {commissions.length === 0 ? (
        <p className="text-xs text-gray-400">Belum ada komisi.</p>
      ) : (
        <ul className="divide-y divide-gray-100 text-sm">
          {commissions.map((c) => (
            <li key={c.id} className="flex items-center justify-between py-2.5">
              <span className="font-mono text-xs text-gray-700">{maskOrder(c.orderNumber)}</span>
              <span className="text-xs font-semibold">
                {rp(c.commissionAmount)} · {c.status}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function AffiliateCommissionsPage() {
  return (
    <Suspense fallback={<div className="rounded-theme bg-white p-6 text-center text-sm text-gray-500">Memuat...</div>}>
      <AffiliateCommissionsContent />
    </Suspense>
  );
}
