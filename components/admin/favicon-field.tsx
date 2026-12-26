"use client";

import { useRef, useState } from "react";
import { Crop, X } from "lucide-react";
import { Field, Input } from "@/components/ui/fields";
import { Button } from "@/components/ui/button";

export function LogoFaviconFields({
  defaultLogo,
  defaultFavicon,
}: {
  defaultLogo: string;
  defaultFavicon: string;
}) {
  const [logo, setLogo] = useState(defaultLogo);
  const [favicon, setFavicon] = useState(defaultFavicon);
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  function applyCrop() {
    const img = imgRef.current;
    if (!img || !img.naturalWidth || !img.naturalHeight) {
      setError("Gambar logo belum termuat.");
      return;
    }
    try {
      const size = 128;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const minSide = Math.min(img.naturalWidth, img.naturalHeight);
      const cropSize = minSide / zoom;
      const maxShiftX = (img.naturalWidth - cropSize) / 2;
      const maxShiftY = (img.naturalHeight - cropSize) / 2;
      const sx = (img.naturalWidth - cropSize) / 2 - (offsetX / 100) * maxShiftX;
      const sy = (img.naturalHeight - cropSize) / 2 - (offsetY / 100) * maxShiftY;

      ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, size, size);
      const dataUrl = canvas.toDataURL("image/png");
      setFavicon(dataUrl);
      setError(null);
      setOpen(false);
    } catch {
      setError("Gagal memproses gambar (pastikan URL logo mengizinkan CORS).");
    }
  }

  return (
    <>
      <Field label="Logo URL">
        <Input
          name="logo"
          value={logo}
          onChange={(e) => setLogo(e.target.value)}
          placeholder="https://..."
        />
      </Field>

      <Field label="Favicon URL (opsional)">
        <div className="space-y-2">
          <div className="flex gap-2">
            <Input
              name="favicon"
              value={favicon}
              onChange={(e) => setFavicon(e.target.value)}
              placeholder="Kosongkan atau buat dari logo"
            />
            {favicon && (
              <img
                src={favicon}
                alt="Preview favicon"
                className="h-9 w-9 shrink-0 rounded-theme-sm border bg-white object-contain p-0.5"
              />
            )}
          </div>
          {logo && (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setOpen((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
            >
              <Crop className="h-3.5 w-3.5" />
              <span>{open ? "Tutup cropper" : "Buat favicon persegi dari logo"}</span>
            </button>
          )}
        </div>
      </Field>

      {open && logo && (
        <div className="mb-4 rounded-theme border border-gray-200 bg-gray-50 p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-bold text-gray-700">Crop Favicon Persegi (1:1)</p>
            <button type="button" onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="relative h-40 w-40 shrink-0 overflow-hidden rounded-theme-sm border-2 border-dashed border-primary bg-white">
              <img
                ref={imgRef}
                src={logo}
                alt="Crop source"
                crossOrigin="anonymous"
                className="h-full w-full object-cover"
                style={{
                  transform: `scale(${zoom}) translate(${offsetX / 2}%, ${offsetY / 2}%)`,
                  transformOrigin: "center",
                }}
              />
            </div>

            <div className="w-full flex-1 space-y-2.5 text-xs">
              <label className="block">
                <span className="font-medium text-gray-600">Zoom ({zoom.toFixed(1)}x)</span>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.1}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="mt-1 w-full"
                />
              </label>
              <label className="block">
                <span className="font-medium text-gray-600">Geser Horizontal</span>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  step={5}
                  value={offsetX}
                  onChange={(e) => setOffsetX(Number(e.target.value))}
                  className="mt-1 w-full"
                />
              </label>
              <label className="block">
                <span className="font-medium text-gray-600">Geser Vertikal</span>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  step={5}
                  value={offsetY}
                  onChange={(e) => setOffsetY(Number(e.target.value))}
                  className="mt-1 w-full"
                />
              </label>
              {error && <p className="text-xs text-red-600">{error}</p>}
              <Button type="button" onClick={applyCrop} className="w-full">
                Terapkan ke Favicon
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
