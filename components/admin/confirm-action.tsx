"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";

export function ConfirmAction({
  action,
  fields,
  label,
  title,
  description,
  confirmLabel,
  successMessage,
  errorMessage = "Aksi gagal diproses",
  danger = false,
  extra,
  className = "",
}: {
  action: (formData: FormData) => Promise<void>;
  fields: Record<string, string>;
  label: ReactNode;
  title: string;
  description: string;
  confirmLabel?: string;
  successMessage: string;
  errorMessage?: string;
  danger?: boolean;
  extra?: ReactNode;
  className?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [extraValues, setExtraValues] = useState<Record<string, string>>({});

  async function run() {
    setPending(true);
    try {
      const form = new FormData();
      for (const [key, value] of Object.entries(fields)) form.set(key, value);
      for (const [key, value] of Object.entries(extraValues)) form.set(key, value);
      await action(form);
      toast.success(successMessage);
      setOpen(false);
      router.refresh();
    } catch (error) {
      const message = error instanceof Error && error.message ? error.message : errorMessage;
      toast.error(message);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {label}
      </button>
      <ConfirmDialog
        open={open}
        title={title}
        description={description}
        confirmLabel={confirmLabel}
        danger={danger}
        pending={pending}
        extra={
          extra ? (
            <div
              onChange={(e) => {
                const target = e.target as HTMLInputElement;
                if (target.name) setExtraValues((prev) => ({ ...prev, [target.name]: target.value }));
              }}
            >
              {extra}
            </div>
          ) : undefined
        }
        onCancel={() => {
          if (!pending) setOpen(false);
        }}
        onConfirm={run}
      />
    </>
  );
}

export function ActionGroup({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-end gap-1.5">{children}</div>;
}

export const actionBtn =
  "rounded-theme-sm border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50";
export const actionBtnPrimary =
  "rounded-theme-sm bg-primary px-2.5 py-1 text-xs font-semibold text-on-primary hover:opacity-90";
export const actionBtnDanger =
  "rounded-theme-sm border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50";
