"use client";

import { useState } from "react";
import { SafeImg } from "@/components/ui/safe-img";

type ImgItem = {
  id: number;
  url: string;
  altText: string | null;
};

export function ProductGallery({ images, name }: { images: ImgItem[]; name: string }) {
  const [ix, setIx] = useState(0);
  const list = images.length ? images : [{ id: 0, url: "", altText: name }];
  const current = list[ix] ?? list[0];

  return (
    <div className="bg-white">
      <div className="relative aspect-square w-full overflow-hidden bg-gray-100">
        <SafeImg
          src={current?.url}
          alt={current?.altText || name}
          className="h-full w-full object-cover"
          priority
        />
        {list.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Sebelumnya"
              onClick={() => setIx((i) => Math.max(0, i - 1))}
              disabled={ix === 0}
              className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white disabled:opacity-0"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Berikutnya"
              onClick={() => setIx((i) => Math.min(list.length - 1, i + 1))}
              disabled={ix === list.length - 1}
              className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white disabled:opacity-0"
            >
              ›
            </button>
            <span className="absolute bottom-3 right-3 rounded-full bg-black/50 px-2.5 py-0.5 text-xs text-white">
              {ix + 1}/{list.length}
            </span>
          </>
        )}
      </div>

      {list.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-3 py-2">
          {list.map((im, i) => (
            <button
              key={im.id}
              type="button"
              aria-label={`Gambar ${i + 1}`}
              onClick={() => setIx(i)}
              className={`h-14 w-14 shrink-0 overflow-hidden rounded-theme-sm border-2 transition ${
                i === ix ? "border-primary opacity-100" : "border-transparent opacity-60"
              }`}
            >
              <SafeImg src={im.url} alt={im.altText || name} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
