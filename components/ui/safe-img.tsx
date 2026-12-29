"use client";

import { useEffect, useRef, useState } from "react";

const PRODUCT_PLACEHOLDER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400'><rect width='400' height='400' fill='#f3f4f6'/><g transform='translate(140 140) scale(5)' fill='none' stroke='#9ca3af' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'><rect x='3' y='3' width='18' height='18' rx='2'/><circle cx='9' cy='9' r='2'/><path d='m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21'/></g></svg>`,
  );

const LOGO_PLACEHOLDER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'><rect width='120' height='120' rx='60' fill='#0d9488'/><text x='50%' y='54%' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='44' font-weight='800' fill='#ffffff'>TK</text></svg>`,
  );

const PAYMENT_PLACEHOLDER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='120' height='72' viewBox='0 0 120 72'><rect width='120' height='72' rx='8' fill='#f3f4f6'/><rect x='28' y='20' width='64' height='32' rx='4' fill='none' stroke='#9ca3af' stroke-width='3'/><line x1='28' y1='31' x2='92' y2='31' stroke='#9ca3af' stroke-width='3'/></svg>`,
  );

const FALLBACKS = {
  product: PRODUCT_PLACEHOLDER,
  logo: LOGO_PLACEHOLDER,
  payment: PAYMENT_PLACEHOLDER,
} as const;

export type SafeImgVariant = keyof typeof FALLBACKS;

/** Gambar Blob/remote dengan cadangan relevan bila URL kosong atau gagal dimuat (termasuk saat SSR). */
export function SafeImg({
  src,
  alt = "",
  className,
  priority,
  variant = "product",
}: {
  src?: string | null;
  alt?: string;
  className?: string;
  priority?: boolean;
  variant?: SafeImgVariant;
}) {
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setFailed(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth === 0) {
      setFailed(true);
    }
  }, [src]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={imgRef}
      src={failed || !src ? FALLBACKS[variant] : src}
      alt={alt}
      className={className}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
