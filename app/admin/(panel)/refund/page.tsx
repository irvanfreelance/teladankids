import { listRefunds } from "@/server/queries/refunds";
import { transferRefund } from "@/server/admin/actions";
import { rp } from "@/lib/money";
import { bankLabel, REFUND_LABEL } from "@/lib/status";

export default async function RefundPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const status = (await searchParams).status ?? null;
  const rows = await listRefunds(status);
  return (
    <div>
      <h1 className="mb-3 text-xl font-extrabold">Refund</h1>
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.id} className="rounded-theme bg-white p-3 text-sm">
            <p className="font-bold">{r.refundNumber} · {r.orderNumber} · {rp(r.amount)}</p>
            <p>{REFUND_LABEL[r.status] ?? r.status}</p>
            <p>{r.reason}</p>
            <p>{bankLabel(r.bankCode)} · {r.accountNumber} · {r.accountHolderName}</p>
            {r.status === "requested" && (
              <form action={transferRefund} className="mt-2 flex gap-2">
                <input type="hidden" name="id" value={r.id} />
                <input name="ref" placeholder="Referensi transfer" className="rounded-theme-sm border px-2 py-1" />
                <button className="font-bold">Tandai ditransfer</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
