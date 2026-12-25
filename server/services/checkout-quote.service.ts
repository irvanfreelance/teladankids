import "server-only";
import { readCart, voucherDiscount } from "@/server/services/cart.service";
import { quoteRates } from "@/server/services/shipping.service";
import { getArea } from "@/server/queries/shipping";
import { getVoucherById } from "@/server/queries/vouchers";
import { evaluateCartFreeShipping, pickShippingDiscount } from "@/server/services/free-shipping.service";
import { AppError } from "@/lib/errors";
import { freeShippingProgressCopy } from "@/lib/free-shipping";
import { rp } from "@/lib/money";

export async function quoteCheckoutShipping(areaId: number, noOngkir = false) {
  const cart = await readCart();
  const area = await getArea(areaId);
  if (!area) throw new AppError(404, "NOT_FOUND", "Wilayah tidak ditemukan");
  const rates = noOngkir
    ? [{ courier: "jne", courierName: "JNE", service: "REG", description: "Layanan Reguler", cost: 0, etd: "2-3 hari" }]
    : await quoteRates(areaId, cart.weight || 200);

  const voucher = cart.voucherId ? await getVoucherById(cart.voucherId) : null;
  const productVoucherApplied = Boolean(voucher?.isActive && voucher.discountType !== "free_shipping");

  const quoted = [];
  for (const rate of rates) {
    const originalCost = noOngkir ? 0 : rate.cost;
    const cut = voucher?.isActive
      ? voucherDiscount(voucher.discountType, voucher.discountValue, voucher.maxDiscount, cart.subtotal, originalCost)
      : { discount: 0, shippingDiscount: 0 };
    const evalResult = noOngkir
      ? { match: null, subsidy: 0, progress: null }
      : await evaluateCartFreeShipping({
          subtotal: cart.subtotal,
          items: cart.lines.map((l) => ({ saleType: l.saleType, categoryId: l.categoryId })),
          province: area.province,
          courierCode: rate.courier,
          courierService: rate.service,
          productVoucherApplied,
          shippingCost: originalCost,
        });
    const shippingDiscount = noOngkir ? 0 : pickShippingDiscount(evalResult.subsidy, cut.shippingDiscount, originalCost);
    quoted.push({
      ...rate,
      originalCost,
      cost: Math.max(0, originalCost - shippingDiscount),
      shippingDiscount,
      ruleName: evalResult.match?.rule.name ?? null,
    });
  }

  const preview = quoted[0];
  const progressEval = await evaluateCartFreeShipping({
    subtotal: cart.subtotal,
    items: cart.lines.map((l) => ({ saleType: l.saleType, categoryId: l.categoryId })),
    province: area.province,
    courierCode: preview?.courier ?? null,
    courierService: preview?.service ?? null,
    productVoucherApplied,
    shippingCost: preview?.originalCost ?? 0,
  });

  return {
    area: { id: area.id, province: area.province, label: area.label },
    rates: quoted,
    discount: voucher?.isActive
      ? voucherDiscount(voucher.discountType, voucher.discountValue, voucher.maxDiscount, cart.subtotal, preview?.originalCost ?? 0).discount
      : 0,
    voucherCode: voucher?.code ?? null,
    freeShipping: {
      eligible: Boolean(progressEval.match),
      progressPct: progressEval.match ? 100 : (progressEval.progress?.progressPct ?? 0),
      remaining: progressEval.progress?.remaining ?? 0,
      maxSubsidy: progressEval.match?.rule.maxSubsidy ?? progressEval.progress?.maxSubsidy ?? null,
      message: freeShippingProgressCopy(progressEval, rp),
    },
  };
}
