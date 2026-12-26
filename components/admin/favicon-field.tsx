"use client";

import { ImageUploader } from "@/components/admin/image-uploader";

export function LogoFaviconFields({
  defaultLogo,
  defaultFavicon,
}: {
  defaultLogo: string;
  defaultFavicon: string;
}) {
  return (
    <>
      <ImageUploader name="logo" folder="store" label="Logo toko" defaultValue={defaultLogo} />
      <ImageUploader name="favicon" folder="store" label="Favicon" defaultValue={defaultFavicon} />
    </>
  );
}
