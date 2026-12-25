"use client";

import { useState } from "react";
import { registerAffiliate } from "@/server/affiliate/actions";
import { Field, Input, Select } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";

const BANKS = [
  "BCA",
  "Mandiri",
  "BRI",
  "BNI",
  "BSI",
  "CIMB Niaga",
  "Permata",
  "Danamon",
  "SeaBank",
  "Bank Jago",
  "Blu by BCA",
  "BTN",
];

function formatSlug(value: string) {
  return value
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

export function DaftarAffiliateForm() {
  const [slug, setSlug] = useState("");

  return (
    <form action={registerAffiliate} className="mx-auto max-w-md rounded-theme border border-gray-100 bg-white p-6 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-wider text-secondary">Affiliate</p>
      <h1 className="mb-4 mt-1 text-xl font-extrabold text-gray-900">Lengkapi Data Affiliate</h1>
      <Field label="Nama"><Input name="name" required /></Field>
      <Field label="HP"><Input name="phone" required /></Field>
      <Field label="Slug link">
        <Input
          name="slug"
          placeholder="nama-kamu"
          value={slug}
          onChange={(e) => setSlug(formatSlug(e.target.value))}
          required
        />
      </Field>
      <Field label="Bank">
        <Select name="bank" defaultValue="" required>
          <option value="" disabled>Pilih bank</option>
          {BANKS.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </Select>
      </Field>
      <Field label="Nomor rekening"><Input name="account" required /></Field>
      <Field label="Nama pemilik"><Input name="holder" required /></Field>
      <Button type="submit" className="mt-2 w-full">Kirim pendaftaran</Button>
    </form>
  );
}
