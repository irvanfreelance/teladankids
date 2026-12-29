import { SafeImg } from "@/components/ui/safe-img";
import { paymentView } from "@/server/services/payment.service";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/ui/status";
import { rp } from "@/lib/money";
import { fmtDateTime } from "@/lib/format";
import { PayActions } from "@/components/shop/pay-actions";
import { paymentOptions } from "@/server/services/payment-catalog";
import { sanitizeRich } from "@/lib/html";

export const instant = false;

export default async function PayPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  const view = await paymentView(orderNumber);
  if (!view) notFound();
  const { order, payment } = view;
  const methods = await paymentOptions();
  const current = methods.find((m) => m.code === payment?.paymentType);
  return (
    <div className="space-y-4 px-4 pt-4 pb-28">
      {order.status === "unpaid" ? (
        <div className="rounded-theme border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-800">
          <p className="font-bold">Menunggu Pembayaran (Pending)</p>
          <p className="mt-0.5 text-xs text-amber-700">
            Selesaikan pembayaran sesuai instruksi di bawah, lalu klik <b>Saya sudah bayar</b> jika status belum berubah otomatis.
          </p>
        </div>
      ) : order.status === "cancelled" ? (
        <div className="rounded-theme border border-red-200 bg-red-50 p-3.5 text-sm font-semibold text-red-700">
          Pesanan ini telah dibatalkan.
        </div>
      ) : (
        <div className="rounded-theme border border-green-200 bg-green-50 p-3.5 text-sm text-green-800">
          <p className="font-bold">Pembayaran Berhasil</p>
          <p className="mt-0.5 text-xs text-green-700">
            Terima kasih! Pesanan <b>{order.orderNumber}</b> sudah kami terima dan segera diproses.
          </p>
        </div>
      )}

      <div className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-lg font-extrabold text-gray-900">Pesanan {order.orderNumber}</h1>
          <StatusBadge status={order.status} />
        </div>
        <div className="mt-3 space-y-1 text-sm text-gray-600">
          <div className="flex justify-between">
            <span>Total pesanan</span>
            <span>{rp(order.grandTotal)}</span>
          </div>
          {payment && payment.adminFee > 0 && (
            <div className="flex justify-between">
              <span>Biaya admin</span>
              <span>{rp(payment.adminFee)}</span>
            </div>
          )}
          {payment && (
            <div className="flex justify-between border-t border-gray-100 pt-2 text-base font-extrabold text-gray-900">
              <span>Total dibayar</span>
              <span className="text-secondary">{rp(payment.grossAmount)}</span>
            </div>
          )}
        </div>
        {order.expiresAt && order.status === "unpaid" && (
          <p className="mt-2 text-xs text-gray-500">Bayar sebelum <b className="text-gray-700">{fmtDateTime(order.expiresAt)}</b></p>
        )}
        {order.hasPreorder && (
          <p className="mt-1 text-xs text-primary font-semibold">Pre-Order · estimasi kirim {order.poEstShipDate}</p>
        )}
      </div>

      {payment?.vaNumber && (
        <div className="rounded-theme border border-primary/30 bg-primary-soft p-4 text-center">
          <p className="text-xs font-bold uppercase tracking-wide text-primary">Nomor Virtual Account</p>
          <p className="mt-1 select-all text-xl font-extrabold tracking-wider text-gray-900">{payment.vaNumber}</p>
        </div>
      )}
      {payment?.billerCode && (
        <div className="rounded-theme border border-primary/30 bg-primary-soft p-4 text-center">
          <p className="text-xs font-bold uppercase tracking-wide text-primary">Mandiri Bill Payment</p>
          <p className="mt-1 text-sm text-gray-700">Kode Perusahaan: <b className="select-all text-gray-900">{payment.billerCode}</b></p>
          <p className="mt-0.5 text-sm text-gray-700">Kode Bayar: <b className="select-all text-gray-900">{payment.billKey}</b></p>
        </div>
      )}
      {payment?.qrUrl && (
        <div className="flex flex-col items-center rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">Scan QRIS</p>
          <SafeImg src={payment.qrUrl} alt="QRIS" variant="payment" className="w-56 rounded-theme-sm border border-gray-100" />
        </div>
      )}
      {payment?.qrString && !payment.qrUrl && (
        {order.status === "unpaid" ? (
        <div className="rounded-theme border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-800">
          <p className="font-bold">Menunggu Pembayaran (Pending)</p>
          <p className="mt-0.5 text-xs text-amber-700">
            Selesaikan pembayaran sesuai instruksi di bawah, lalu klik <b>Saya sudah bayar</b> jika status belum berubah otomatis.
          </p>
        </div>
      ) : order.status === "cancelled" ? (
        <div className="rounded-theme border border-red-200 bg-red-50 p-3.5 text-sm font-semibold text-red-700">
          Pesanan ini telah dibatalkan.
        </div>
      ) : (
        <div className="rounded-theme border border-green-200 bg-green-50 p-3.5 text-sm text-green-800">
          <p className="font-bold">Pembayaran Berhasil</p>
          <p className="mt-0.5 text-xs text-green-700">
            Terima kasih! Pesanan <b>{order.orderNumber}</b> sudah kami terima dan segera diproses.
          </p>
        </div>
      )}

      <div className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
          <p className="mb-1 text-xs font-bold text-gray-500">Kode QRIS</p>
          <p className="break-all text-xs text-gray-700">{payment.qrString}</p>
        </div>
      )}
      {payment?.deeplinkUrl && (
        <a
          className="block w-full rounded-theme bg-primary px-4 py-3 text-center text-sm font-bold text-on-primary shadow-xs"
          href={payment.deeplinkUrl}
        >
          Buka Aplikasi Pembayaran
        </a>
      )}
      {current && current.instructions.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-400">Cara Pembayaran</p>
          {current.instructions.map((step) => (
            <details key={step.id} className="rounded-theme border border-gray-100 bg-white p-3.5 shadow-xs" open>
              <summary className="cursor-pointer text-sm font-bold text-gray-900">{step.title}</summary>
              <div className="prose-sm mt-2 text-xs leading-relaxed text-gray-600" dangerouslySetInnerHTML={{ __html: sanitizeRich(step.content) }} />
            </details>
          ))}
        </div>
      )}
      {order.status === "unpaid" && (
        <PayActions
          orderNumber={order.orderNumber}
          methods={methods.map((m) => ({ code: m.code, label: m.name }))}
          snapToken={payment?.snapToken ?? null}
          currentCode={payment?.paymentType ?? null}
          clientKey={process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ?? process.env.MIDTRANS_CLIENT_KEY ?? ""}
          isProduction={
            process.env.MIDTRANS_IS_PRODUCTION === "true" ||
            process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true" ||
            (!(process.env.MIDTRANS_IS_PRODUCTION === "false") &&
              !(process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "false") &&
              Boolean(process.env.MIDTRANS_CLIENT_KEY ?? process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY) &&
              !(process.env.MIDTRANS_CLIENT_KEY ?? process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ?? "").startsWith("SB-"))
          }
        />
      )}
      {order.status !== "unpaid" && (
        <div className="rounded-theme border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-700">
          Pembayaran tercatat. Simpan nomor pesanan ini ({order.orderNumber}).
        </div>
      )}
    </div>
  );
}
