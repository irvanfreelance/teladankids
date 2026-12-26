"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Ya, lanjutkan",
  cancelLabel = "Batal",
  danger = false,
  pending = false,
  onConfirm,
  onCancel,
  children,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/40" aria-label="Tutup dialog" onClick={onCancel} />
      <div role="dialog" aria-modal="true" className="relative z-10 w-full max-w-md rounded-theme border border-gray-100 bg-white p-5 shadow-xl">
        <h2 className="text-base font-extrabold text-gray-900">{title}</h2>
        <p className="mt-2 text-sm text-gray-600">{description}</p>
        {children}
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onCancel} disabled={pending}>
            {cancelLabel}
          </Button>
          <Button type="button" variant={danger ? "danger" : "primary"} onClick={onConfirm} disabled={pending}>
            {pending ? "Memproses..." : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ConfirmFormButton({
  action,
  fields,
  label,
  title,
  description,
  confirmLabel,
  successMessage,
  danger = false,
  className = "",
  extra,
}: {
  action: (formData: FormData) => Promise<void>;
  fields: Record<string, string | number>;
  label: string;
  title: string;
  description: string;
  confirmLabel?: string;
  successMessage: string;
  danger?: boolean;
  className?: string;
  extra?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [extraValues, setExtraValues] = useState<Record<string, string>>({});

  async function run() {
    setPending(true);
    try {
      const fd = new FormData();
      for (const [k, v] of Object.entries(fields)) fd.set(k, String(v));
      for (const [k, v] of Object.entries(extraValues)) fd.set(k, v);
      await action(fd);
      toast.success(successMessage);
      setOpen(false);
    } catch (err) {
      const digest = typeof err === "object" && err && "digest" in err ? String((err as { digest?: string }).digest) : "";
      if (digest.startsWith("NEXT_REDIRECT")) throw err;
      toast.error(err instanceof Error ? err.message : "Aksi gagal diproses.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={className || `text-xs font-semibold ${danger ? "text-red-600 hover:text-red-700" : "text-gray-700 hover:text-gray-900"}`}
      >
        {label}
      </button>
      <ConfirmDialog
        open={open}
        title={title}
        description={description}
        confirmLabel={confirmLabel ?? label}
        danger={danger}
        pending={pending}
        onCancel={() => setOpen(false)}
        onConfirm={run}
      >
        {extra ? (
          <div
            className="mt-3"
            onChange={(e) => {
              const t = e.target as HTMLInputElement;
              if (t.name) setExtraValues((prev) => ({ ...prev, [t.name]: t.value }));
            }}
          >
            {extra}
          </div>
        ) : null}
      </ConfirmDialog>
    </>
  );
}
