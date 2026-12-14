import { paymentView } from "@/server/services/payment.service";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/ui/status";
import { rp } from "@/lib/money";
import { fmtDateTime } from "@/lib/format";
import { PayActions } from "@/components/shop/pay-actions";
import { paymentOptions } from "@/server/services/payment-catalog";
import { sanitizeRich } from "@/lib/html";

export default async function PayPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  const view = await paymentView(orderNumber);
  if (!view) notFound();
  const { order, payment } = view;
  const methods = await paymentOptions();
  const current = methods.find((m) => m.code === payment?.paymentType);
  return (
    <div className="space-y-4 pb-28">
      <h1 className="text-xl font-extrabold">Pesanan {order.orderNumber}</h1>
      <StatusBadge status={order.status} />
      <p>Total pesanan {rp(order.grandTotal)}</p>
      {payment && payment.adminFee > 0 && <p className="text-sm">Biaya admin {rp(payment.adminFee)}</p>}
      {payment && <p className="font-extrabold">Dibayar {rp(payment.grossAmount)}</p>}
      {order.expiresAt && order.status === "unpaid" && <p className="text-sm">Bayar sebelum {fmtDateTime(order.expiresAt)}</p>}
      {order.hasPreorder && <p className="text-sm">Pre-Order · estimasi kirim {order.poEstShipDate}</p>}
      {payment?.vaNumber && <p className="rounded-theme bg-white p-4 text-lg font-extrabold">VA {payment.vaNumber}</p>}
      {payment?.billerCode && <p className="rounded-theme bg-white p-4">Kode perusahaan {payment.billerCode}<br />Kode bayar {payment.billKey}</p>}
      {payment?.qrUrl && <img src={payment.qrUrl} alt="QRIS" className="w-56" />}
      {payment?.qrString && !payment.qrUrl && <p className="break-all text-xs">{payment.qrString}</p>}
      {payment?.deeplinkUrl && <a className="font-bold text-primary" href={payment.deeplinkUrl}>Buka aplikasi pembayaran</a>}
      {payment?.snapToken && <p className="text-sm">Token Snap siap. Muat ulang jika popup tidak muncul.</p>}
      {current && current.instructions.length > 0 && (
        <div className="space-y-2">
          {current.instructions.map((step) => (
            <details key={step.id} className="rounded-theme bg-white p-3" open>
              <summary className="cursor-pointer font-bold">{step.title}</summary>
              <div className="prose-sm mt-2 text-sm" dangerouslySetInnerHTML={{ __html: sanitizeRich(step.content) }} />
            </details>
          ))}
        </div>
      )}
      {order.status === "unpaid" && <PayActions orderNumber={order.orderNumber} methods={methods.map((m) => ({ code: m.code, label: m.name }))} snapToken={payment?.snapToken ?? null} />}
      {order.status !== "unpaid" && <p className="text-sm text-green-700">Pembayaran tercatat. Simpan nomor pesanan ini.</p>}
    </div>
  );
}
