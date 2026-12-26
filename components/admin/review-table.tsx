"use client";

import { useState, useTransition } from "react";
import { AdminDataTable, StatusPill, type AdminRow } from "@/components/admin/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/fields";
import { saveReviewReply, toggleReviewStatus } from "@/server/admin/actions";

export interface AdminReviewItem {
  id: number;
  productId: number;
  productName: string;
  reviewerName: string;
  rating: number;
  comment: string | null;
  verified: boolean;
  adminReply: string | null;
  status: string;
  createdAt: string;
}

export function ReviewTable({ reviews }: { reviews: AdminReviewItem[] }) {
  const [filter, setFilter] = useState<"all" | "published" | "hidden">("all");

  const filtered = reviews.filter((r) => {
    if (filter === "all") return true;
    return r.status === filter;
  });

  const rows: AdminRow[] = filtered.map((r) => ({
    id: r.id,
    searchText: `${r.reviewerName} ${r.productName} ${r.comment ?? ""} ${r.status}`,
    cells: {
      pelanggan: (
        <div>
          <p className="font-semibold text-gray-900">{r.reviewerName}</p>
          <p className="text-xs text-gray-500">
            {r.productName}
            {r.verified ? " · Terverifikasi" : ""}
          </p>
        </div>
      ),
      rating: (
        <span className="font-semibold text-amber-500">
          {"★".repeat(Math.max(1, Math.min(5, r.rating)))}
          <span className="ml-1 text-xs text-gray-500">({r.rating})</span>
        </span>
      ),
      ulasan: (
        <div className="max-w-md space-y-2">
          <p className="text-sm text-gray-700">{r.comment || "—"}</p>
          <InlineReplyEditor id={r.id} initialReply={r.adminReply ?? ""} />
        </div>
      ),
      status: (
        <StatusPill tone={r.status === "published" ? "green" : "gray"}>
          {r.status === "published" ? "Tayang" : "Disembunyikan"}
        </StatusPill>
      ),
      aksi: <InlineStatusButton id={r.id} status={r.status} />,
    },
  }));

  return (
    <AdminDataTable
      title="Testimoni & Ulasan"
      description="Kelola ulasan pelanggan, balas langsung dari tabel, dan pilih yang ditampilkan di toko."
      searchPlaceholder="Cari nama, produk, atau isi ulasan..."
      emptyMessage="Belum ada ulasan pelanggan."
      toolbar={
        <div className="flex gap-1">
          {(
            [
              ["all", "Semua"],
              ["published", "Tayang"],
              ["hidden", "Disembunyikan"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`rounded-theme-sm border px-2.5 py-1.5 text-xs font-semibold ${
                filter === value
                  ? "border-gray-900 bg-gray-900 text-white"
                  : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      }
      columns={[
        { key: "pelanggan", header: "Pelanggan & Produk" },
        { key: "rating", header: "Rating" },
        { key: "ulasan", header: "Ulasan & Balasan" },
        { key: "status", header: "Status" },
        { key: "aksi", header: "Aksi", align: "right" },
      ]}
      rows={rows}
    />
  );
}

function InlineReplyEditor({ id, initialReply }: { id: number; initialReply: string }) {
  const [reply, setReply] = useState(initialReply);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function onSave() {
    setSaved(false);
    const fd = new FormData();
    fd.set("id", String(id));
    fd.set("reply", reply);
    startTransition(async () => {
      await saveReviewReply(fd);
      setSaved(true);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Input
        value={reply}
        onChange={(e) => {
          setReply(e.target.value);
          setSaved(false);
        }}
        placeholder="Tulis balasan admin..."
        className="min-w-[180px] flex-1 py-1 text-xs"
      />
      <Button type="button" variant="outline" onClick={onSave} disabled={pending} className="px-2.5 py-1 text-xs">
        {pending ? "Menyimpan..." : "Balas"}
      </Button>
      {saved ? <span className="text-[11px] font-semibold text-emerald-700">Tersimpan</span> : null}
    </div>
  );
}

function InlineStatusButton({ id, status }: { id: number; status: string }) {
  const [pending, startTransition] = useTransition();
  const nextStatus = status === "published" ? "hidden" : "published";

  function onToggle() {
    const fd = new FormData();
    fd.set("id", String(id));
    fd.set("status", nextStatus);
    startTransition(async () => {
      await toggleReviewStatus(fd);
    });
  }

  return (
    <Button type="button" variant="outline" onClick={onToggle} disabled={pending} className="px-2.5 py-1 text-xs">
      {pending ? "..." : status === "published" ? "Sembunyikan" : "Tampilkan"}
    </Button>
  );
}
