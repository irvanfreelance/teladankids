import { connection } from "next/server";
import { put } from "@vercel/blob";
import { requireAdmin } from "@/server/auth";
import {
  ADMIN_IMAGE_MAX_BYTES,
  ADMIN_IMAGE_TYPES,
  ADMIN_UPLOAD_FOLDERS,
  type AdminUploadFolder,
} from "@/lib/blob-url";

export async function POST(req: Request) {
  await connection();
  const session = await requireAdmin();
  if (!session?.adminId) {
    return Response.json({ error: "Silakan masuk sebagai admin." }, { status: 401 });
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return Response.json({ error: "Penyimpanan gambar belum dikonfigurasi (BLOB_READ_WRITE_TOKEN)." }, { status: 500 });
  }

  const form = await req.formData();
  const file = form.get("file");
  const folderRaw = String(form.get("folder") || "store");
  if (!(file instanceof File)) {
    return Response.json({ error: "Berkas gambar wajib diunggah." }, { status: 400 });
  }
  if (!ADMIN_UPLOAD_FOLDERS.includes(folderRaw as AdminUploadFolder)) {
    return Response.json({ error: "Folder unggahan tidak dikenali." }, { status: 400 });
  }
  if (!ADMIN_IMAGE_TYPES.includes(file.type as (typeof ADMIN_IMAGE_TYPES)[number])) {
    return Response.json({ error: "Jenis berkas harus gambar (JPG, PNG, WEBP, GIF, SVG, atau ICO)." }, { status: 400 });
  }
  if (file.size > ADMIN_IMAGE_MAX_BYTES) {
    return Response.json({ error: "Ukuran gambar maksimal 5 MB." }, { status: 400 });
  }

  try {
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const blob = await put(`${folderRaw}/${Date.now()}.${ext}`, file, {
      access: "public",
      addRandomSuffix: true,
    });
    return Response.json({ url: blob.url });
  } catch {
    return Response.json({ error: "Gagal mengunggah gambar ke penyimpanan." }, { status: 500 });
  }
}
