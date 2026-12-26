"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireCustomer } from "@/server/auth";
import { createAffiliate, getAffiliateByCustomer, slugTaken, updateAffiliateBank, updateAffiliateSlug } from "@/server/queries/affiliates";
import { getCustomer } from "@/server/queries/customers";
import { getSettings } from "@/server/queries/settings";
import { insertPayout, lockReadyToPayout, setPayoutAmount } from "@/server/queries/commissions";
import { tx } from "@/server/db/client";
import { normalizeRefSlug, REF_SLUG_RE } from "@/lib/slug";
import { conflict } from "@/lib/errors";
import { bumpDownload } from "@/server/queries/materials";

async function customer() {
  const session = await requireCustomer();
  if (!session?.customerId || session.portal !== "affiliate") redirect("/affiliate/login");
  return session.customerId;
}

export async function registerAffiliate(form: FormData) {
  const id = await customer();
  const me = await getCustomer(id);
  if (!me) redirect("/affiliate/login");
  const existing = await getAffiliateByCustomer(id);
  if (existing) redirect("/affiliate");
  let slug = normalizeRefSlug(String(form.get("slug") || me.name));
  if (!REF_SLUG_RE.test(slug)) slug = `aff-${id}`;
  if (await slugTaken(slug)) slug = `${slug}-${id}`.slice(0, 30);
  const settings = await getSettings();
  await createAffiliate({
    customerId: id,
    refSlug: slug,
    name: String(form.get("name") || me.name),
    email: me.email,
    phone: String(form.get("phone")),
    bankName: String(form.get("bank")),
    bankAccountNumber: String(form.get("account")),
    bankAccountName: String(form.get("holder")),
    status: settings?.affiliateAutoApprove ? "active" : "pending",
  });
  redirect("/affiliate");
}

export async function changeSlug(form: FormData) {
  const id = await customer();
  const aff = await getAffiliateByCustomer(id);
  if (!aff || aff.status !== "active") throw conflict("AFFILIATE", "Akun affiliate belum disetujui");
  const slug = normalizeRefSlug(String(form.get("slug")));
  if (!REF_SLUG_RE.test(slug)) throw conflict("SLUG", "Slug 3–30 karakter, huruf kecil, angka, dan tanda minus");
  if (await slugTaken(slug, aff.id)) throw conflict("SLUG", "Slug sudah dipakai");
  await updateAffiliateSlug(aff.id, slug);
  revalidatePath("/affiliate");
}

export async function savePayoutAccount(form: FormData) {
  const id = await customer();
  const aff = await getAffiliateByCustomer(id);
  if (!aff) redirect("/affiliate/daftar");
  await updateAffiliateBank(aff.id, {
    bankName: String(form.get("bank")),
    bankAccountNumber: String(form.get("account")),
    bankAccountName: String(form.get("holder")),
    phone: String(form.get("phone") || aff.phone || ""),
  });
  revalidatePath("/affiliate");
}

export async function requestPayout() {
  const id = await customer();
  const aff = await getAffiliateByCustomer(id);
  if (!aff || aff.status !== "active") throw conflict("AFFILIATE", "Akun belum aktif");
  if (!aff.bankName || !aff.bankAccountNumber || !aff.bankAccountName) throw conflict("BANK", "Lengkapi rekening dulu");
  const settings = await getSettings();
  const min = settings?.affiliateMinPayout ?? 20000;
  await tx(async (t) => {
    const payoutId = await insertPayout({
      affiliateId: aff.id,
      amount: 0,
      bankName: aff.bankName!,
      accountNumber: aff.bankAccountNumber!,
      accountName: aff.bankAccountName!,
    }, t);
    const amount = await lockReadyToPayout(aff.id, payoutId, t);
    if (amount < min) throw conflict("PAYOUT", `Saldo siap cair minimal Rp${min.toLocaleString("id-ID")}`);
    await setPayoutAmount(payoutId, amount, t);
  });
  revalidatePath("/affiliate");
}

export async function countDownload(form: FormData) {
  await customer();
  await bumpDownload(Number(form.get("id")));
}
