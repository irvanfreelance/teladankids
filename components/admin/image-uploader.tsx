"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { SafeImg } from "@/components/ui/safe-img";
import type { AdminUploadFolder } from "@/lib/blob-url";

async function uploadFile(file: File, folder: AdminUploadFolder): Promise<string> {
  const body = new FormData();
  body.set("file", file);
  body.set("folder", folder);
  const res = await fetch("/api/admin/upload", { method: "POST", body });
  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !data.url) throw new Error(data.error || "Gagal mengunggah gambar.");
  return data.url;
}

export async function uploadAdminBlob(file: Blob, filename: string, folder: AdminUploadFolder): Promise<string> {
  const fileObj = file instanceof File ? file : new File([file], filename, { type: file.type || "image/png" });
  return uploadFile(fileObj, folder);
}

export function ImageUploader({
  name,
  folder,
  label,
  defaultValue = "",
  hint,
}: {
  name: string;
  folder: AdminUploadFolder;
  label: string;
  defaultValue?: string;
  hint?: string;
}) {
  const [url, setUrl] = useState(defaultValue);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFiles(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const next = await uploadFile(file, folder);
      setUrl(next);
      toast.success("Gambar berhasil diunggah.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengunggah gambar.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="mb-3">
      <p className="text-xs font-semibold text-gray-600">{label}</p>
      {hint ? <p className="mt-0.5 text-[11px] text-gray-400">{hint}</p> : null}
      <input type="hidden" name={name} value={url} />
      <div
        className="mt-1 rounded-theme border border-dashed border-gray-300 bg-gray-50 p-3"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void handleFiles(e.dataTransfer.files);
        }}
      >
        {url ? (
          <div className="flex items-center gap-3">
            <SafeImg src={url} alt={label} className="h-16 w-16 rounded-theme-sm border bg-white object-contain" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-gray-500">{url}</p>
              <div className="mt-2 flex gap-2">
                <button type="button" className="text-xs font-semibold text-primary" onClick={() => inputRef.current?.click()}>
                  Ganti
                </button>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-red-600"
                  onClick={() => setUrl("")}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Hapus
                </button>
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex w-full flex-col items-center gap-1 py-4 text-sm text-gray-500"
          >
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
            <span>{busy ? "Mengunggah..." : "Tarik gambar ke sini atau pilih berkas"}</span>
          </button>
        )}
        {busy && url ? (
          <p className="mt-2 flex items-center gap-1 text-xs text-gray-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Mengunggah...
          </p>
        ) : null}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml,image/x-icon,.ico"
        className="hidden"
        onChange={(e) => void handleFiles(e.target.files)}
      />
    </div>
  );
}

export function MultiImageUploader({
  name,
  folder,
  existing,
}: {
  name: string;
  folder: AdminUploadFolder;
  existing?: { id: number; url: string }[];
}) {
  const [urls, setUrls] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files)) {
        uploaded.push(await uploadFile(file, folder));
      }
      setUrls((prev) => [...prev, ...uploaded]);
      toast.success(uploaded.length > 1 ? `${uploaded.length} gambar berhasil diunggah.` : "Gambar berhasil diunggah.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengunggah gambar.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="mb-3">
      <p className="text-xs font-semibold text-gray-600">Gambar produk</p>
      <p className="mt-0.5 text-[11px] text-gray-400">Bisa unggah beberapa gambar sekaligus. Format JPG, PNG, WEBP, GIF, SVG, atau ICO. Maks. 5 MB.</p>
      {urls.map((url) => (
        <input key={url} type="hidden" name={name} value={url} />
      ))}
      {existing && existing.length > 0 ? (
        <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {existing.map((img) => (
            <li key={img.id} className="overflow-hidden rounded-theme-sm border bg-white">
              <SafeImg src={img.url} alt="" className="h-20 w-full object-cover" />
            </li>
          ))}
        </ul>
      ) : null}
      {urls.length > 0 ? (
        <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {urls.map((url) => (
            <li key={url} className="relative overflow-hidden rounded-theme-sm border bg-white">
              <SafeImg src={url} alt="" className="h-20 w-full object-cover" />
              <button
                type="button"
                className="absolute right-1 top-1 rounded bg-white/90 p-1 text-red-600"
                onClick={() => setUrls((prev) => prev.filter((u) => u !== url))}
                aria-label="Hapus gambar baru"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div
        className="mt-2 rounded-theme border border-dashed border-gray-300 bg-gray-50 p-3"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void handleFiles(e.dataTransfer.files);
        }}
      >
        <button type="button" onClick={() => inputRef.current?.click()} className="flex w-full flex-col items-center gap-1 py-3 text-sm text-gray-500">
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
          <span>{busy ? "Mengunggah..." : "Tambah gambar"}</span>
        </button>
      </div>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml,image/x-icon,.ico"
        className="hidden"
        onChange={(e) => void handleFiles(e.target.files)}
      />
    </div>
  );
}
