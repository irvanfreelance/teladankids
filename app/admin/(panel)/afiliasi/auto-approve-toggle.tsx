"use client";

import { ConfirmAction, actionBtn, actionBtnPrimary } from "@/components/admin/confirm-action";
import { toggleAffiliateAutoApprove } from "@/server/admin/actions";

export function AutoApproveToggle({ enabled }: { enabled: boolean }) {
  return (
    <ConfirmAction
      action={toggleAffiliateAutoApprove}
      fields={{ enabled: enabled ? "false" : "true" }}
      label={enabled ? "Persetujuan otomatis: aktif" : "Persetujuan otomatis: nonaktif"}
      title={enabled ? "Matikan auto-approve?" : "Aktifkan auto-approve?"}
      description={
        enabled
          ? "Pendaftar baru akan berstatus menunggu sampai diverifikasi manual."
          : "Pendaftar baru akan langsung berstatus aktif."
      }
      confirmLabel={enabled ? "Matikan" : "Aktifkan"}
      successMessage={enabled ? "Auto-approve dimatikan" : "Auto-approve diaktifkan"}
      className={enabled ? actionBtnPrimary : actionBtn}
    />
  );
}
