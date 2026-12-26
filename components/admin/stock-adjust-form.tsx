"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { adjustVariantStock } from "@/server/admin/actions";

export function StockAdjustForm({
  variantId,
  label,
  available,
}: {
  variantId: number;
  label: string;
  available: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [stock, setStock] = useState(String(available));
  const [note, setNote] = useState("");

  async function run() {
    setPending(true);
    try {
      const form = new FormData();
      form.set("variantId", String(variantId));
      form.set("stock", stock);
      form.set("note", note || "Penyesuaian admin");
      await adjustVariantStock(form);
      toast.success("Stok berhasil disesuaikan");
      setOpen(false);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyesuaikan stok");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-theme-sm border border-gray-100 p-3 text-sm">
      <span className="min-w-28 font-medium">{label}</span>
      <Input value={stock} onChange={(e) => setStock(e.target.value)} type="number" className="w-24" />
      <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Alasan" className="w-40" />
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>Ubah stok</Button>
      <ConfirmDialog
        open={open}
        title="Sesuaikan stok?"
        description={`Stok ${label} akan diubah menjadi ${stock}.`}
        confirmLabel="Ubah stok"
        pending={pending}
        onCancel={() => {
          if (!pending) setOpen(false);
        }}
        onConfirm={run}
      />
    </div>
  );
}
