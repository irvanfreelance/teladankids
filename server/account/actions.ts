"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireCustomer } from "@/server/auth";
import { updateCustomerProfile, saveBankAccount } from "@/server/queries/customers";
import { getArea } from "@/server/queries/shipping";
import { insertAddress, softDeleteAddress, updateAddress } from "@/server/queries/addresses";
import { tx } from "@/server/db/client";
import { cancelUnpaid, confirmReceived, requestRefund } from "@/server/services/order.service";
import { createReview, refreshProductRating } from "@/server/queries/reviews";
import { invalidateStorefront } from "@/server/services/cache-invalidation.service";
import { bankCodeSchema } from "@/lib/status";
import { normalizePhone } from "@/lib/format";

async function customerId() {
  const session = await requireCustomer();
  if (!session?.customerId) redirect("/masuk");
  return session.customerId;
}

export async function saveProfile(form: FormData) {
  const id = await customerId();
  const data = z.object({
    name: z.string().min(2).max(120),
    phone: z.string().max(20).optional(),
    gender: z.enum(["L", "P", ""]).optional(),
    birthDate: z.string().optional(),
  }).parse({
    name: form.get("name"),
    phone: form.get("phone") || undefined,
    gender: form.get("gender") || "",
    birthDate: form.get("birth") || undefined,
  });
  await updateCustomerProfile(id, {
    name: data.name,
    phone: data.phone ? normalizePhone(data.phone) : null,
    gender: data.gender || null,
    birthDate: data.birthDate || null,
  });
  revalidatePath("/akun");
}

export async function saveBank(form: FormData) {
  const id = await customerId();
  const data = z.object({
    bankCode: bankCodeSchema,
    accountNumber: z.string().regex(/^\d{6,20}$/),
    accountHolderName: z.string().min(2).max(120),
  }).parse({
    bankCode: form.get("bank"),
    accountNumber: String(form.get("number") ?? "").replace(/\D/g, ""),
    accountHolderName: form.get("holder"),
  });
  await saveBankAccount(id, data);
  revalidatePath("/akun/rekening");
}

export async function saveAddress(form: FormData) {
  const id = await customerId();
  const areaId = Number(form.get("areaId"));
  const area = await getArea(areaId);
  if (!area) throw new Error("Wilayah tidak ditemukan");
  const payload = {
    label: String(form.get("label") || "Rumah"),
    recipientName: String(form.get("name")),
    phone: normalizePhone(String(form.get("phone"))),
    addressLine: String(form.get("address")),
    areaId,
    isDefault: form.get("default") === "on",
  };
  const existing = Number(form.get("id") || 0);
  await tx(async (t) => {
    if (existing) await updateAddress(existing, id, payload, t);
    else await insertAddress(id, payload, t);
  });
  revalidatePath("/akun/alamat");
}

export async function removeAddress(form: FormData) {
  const id = await customerId();
  await softDeleteAddress(Number(form.get("id")), id);
  revalidatePath("/akun/alamat");
}

export async function cancelOrder(form: FormData) {
  const id = await customerId();
  await cancelUnpaid(String(form.get("order")), id, String(form.get("reason") || "Dibatalkan pembeli"));
  revalidatePath("/akun/pesanan");
}

export async function receiveOrder(form: FormData) {
  const id = await customerId();
  await confirmReceived(String(form.get("order")), id);
  revalidatePath("/akun/pesanan");
}

export async function refundOrder(form: FormData) {
  const id = await customerId();
  await requestRefund(String(form.get("order")), id, String(form.get("reason") || "Pengembalian dana"));
  revalidatePath("/akun/pesanan");
}

export async function submitReview(form: FormData) {
  const customer = await customerId();
  const sessionName = String(form.get("name") || "Pembeli");
  await tx(async (t) => {
    const created = await createReview({
      productId: Number(form.get("productId")),
      orderItemId: Number(form.get("itemId")),
      customerId: customer,
      reviewerName: sessionName,
      rating: Number(form.get("rating")),
      comment: String(form.get("comment") || "") || null,
      photoUrls: [],
    }, t);
    if (created) await refreshProductRating(Number(form.get("productId")), t);
  });
  await invalidateStorefront();
  revalidatePath("/akun/pesanan");
}
