"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Field, Input } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { AreaPicker } from "@/components/shop/area-picker";

export interface AddressItem {
  id: number;
  label: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  areaLabel: string;
  isDefault: boolean;
}

export function AddressManager({
  addresses,
  onSave,
  onRemove,
}: {
  addresses: AddressItem[];
  onSave: (formData: FormData) => Promise<void>;
  onRemove: (formData: FormData) => Promise<void>;
}) {
  const [showForm, setShowForm] = useState(addresses.length === 0);
  const [isPending, startTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<number | null>(null);

  function handleSave(formData: FormData) {
    startTransition(async () => {
      try {
        await onSave(formData);
        toast.success("Alamat berhasil disimpan");
        setShowForm(false);
      } catch {
        toast.error("Gagal menyimpan alamat");
      }
    });
  }

  function handleRemove(id: number) {
    setDeletingId(id);
    const fd = new FormData();
    fd.set("id", String(id));
    startTransition(async () => {
      try {
        await onRemove(fd);
        toast.success("Alamat berhasil dihapus");
      } catch {
        toast.error("Gagal menghapus alamat");
      } finally {
        setDeletingId(null);
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-extrabold text-gray-900">Buku Alamat</h1>
        {!showForm ? (
          <Button type="button" onClick={() => setShowForm(true)} className="px-3.5 py-1.5 text-xs">
            + Tambah Alamat
          </Button>
        ) : (
          addresses.length > 0 && (
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-bold text-gray-500 hover:text-gray-800"
            >
              ← Kembali ke daftar
            </button>
          )
        )}
      </div>

      {showForm ? (
        <form action={handleSave} className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
          <h2 className="mb-3 text-sm font-extrabold text-gray-900">Tambah Alamat Baru</h2>
          <Field label="Label alamat">
            <Input name="label" defaultValue="Rumah" placeholder="Contoh: Rumah, Kantor" />
          </Field>
          <Field label="Nama penerima">
            <Input name="name" required placeholder="Nama lengkap penerima" />
          </Field>
          <Field label="No. HP WhatsApp">
            <Input name="phone" required inputMode="tel" placeholder="08xxxxxxxxxx" />
          </Field>
          <AreaPicker />
          <Field label="Alamat lengkap">
            <Input name="address" required placeholder="Nama jalan, no. rumah, RT/RW, patokan" />
          </Field>
          <label className="mb-4 flex cursor-pointer items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" name="default" className="accent-primary" />
            <span>Jadikan alamat utama</span>
          </label>
          <div className="flex items-center gap-2">
            <Button type="submit" disabled={isPending} className="flex-1">
              {isPending ? (
                <>
                  <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                "Simpan Alamat"
              )}
            </Button>
            {addresses.length > 0 && (
              <Button type="button" variant="ghost" onClick={() => setShowForm(false)} disabled={isPending}>
                Batal
              </Button>
            )}
          </div>
        </form>
      ) : (
        <div className="space-y-3">
          {addresses.map((a) => (
            <div key={a.id} className="rounded-theme border border-gray-100 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-gray-900">{a.label}</span>
                  {a.isDefault && (
                    <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-bold text-primary">
                      Utama
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={isPending && deletingId === a.id}
                  onClick={() => handleRemove(a.id)}
                  className="text-xs font-bold text-red-600 hover:underline disabled:opacity-50"
                >
                  {isPending && deletingId === a.id ? "Menghapus..." : "Hapus"}
                </button>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-gray-800">
                {a.recipientName} <span className="font-normal text-gray-500">· {a.phone}</span>
              </p>
              <p className="mt-1 text-xs leading-relaxed text-gray-600">
                {a.addressLine}, {a.areaLabel}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
