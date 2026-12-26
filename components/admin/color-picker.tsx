"use client";

import { useMemo, useState } from "react";

const PRESETS = [
  "#3FB8B0",
  "#F57F35",
  "#111827",
  "#2563EB",
  "#16A34A",
  "#DC2626",
  "#7C3AED",
  "#F59E0B",
  "#0F766E",
  "#BE185D",
  "#FFFFFF",
  "#6B7280",
];

function normalizeHex(value: string): string | null {
  const raw = value.trim();
  const withHash = raw.startsWith("#") ? raw : `#${raw}`;
  if (/^#[0-9A-Fa-f]{6}$/.test(withHash)) return withHash.toUpperCase();
  if (/^#[0-9A-Fa-f]{3}$/.test(withHash)) {
    const [, r, g, b] = withHash;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return null;
}

export function ColorPicker({
  name,
  label,
  defaultValue,
}: {
  name: string;
  label: string;
  defaultValue: string;
}) {
  const initial = normalizeHex(defaultValue) ?? "#3FB8B0";
  const [hex, setHex] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const valid = useMemo(() => normalizeHex(draft), [draft]);

  function apply(next: string) {
    const n = normalizeHex(next);
    if (!n) return;
    setHex(n);
    setDraft(n);
  }

  return (
    <div className="mb-3">
      <p className="text-xs font-semibold text-gray-600">{label}</p>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <label className="relative h-10 w-10 shrink-0 overflow-hidden rounded-theme-sm border border-gray-300 shadow-xs">
          <span className="absolute inset-0" style={{ background: hex }} />
          <input
            type="color"
            value={hex}
            onChange={(e) => apply(e.target.value)}
            className="absolute inset-0 cursor-pointer opacity-0"
            aria-label={label}
          />
        </label>
        <input type="hidden" name={name} value={hex} />
        <input
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            const n = normalizeHex(e.target.value);
            if (n) setHex(n);
          }}
          onBlur={() => {
            if (valid) apply(valid);
            else setDraft(hex);
          }}
          className="w-32 rounded-theme-sm border border-gray-300 px-3 py-2 font-mono text-sm uppercase outline-none focus:border-primary"
          aria-label={`Kode hex ${label}`}
        />
        {!valid && draft !== hex ? <span className="text-xs text-red-600">Gunakan format #RRGGBB</span> : null}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {PRESETS.map((c) => (
          <button
            key={c}
            type="button"
            title={c}
            onClick={() => apply(c)}
            className={`h-6 w-6 rounded-full border ${hex === c ? "border-gray-900 ring-2 ring-gray-300" : "border-gray-200"}`}
            style={{ background: c }}
          />
        ))}
      </div>
    </div>
  );
}

export const COLOR_NAME_PRESETS: { name: string; hex: string }[] = [
  { name: "Hitam", hex: "#111827" },
  { name: "Navy", hex: "#1E3A5F" },
  { name: "Putih", hex: "#F9FAFB" },
  { name: "Merah", hex: "#DC2626" },
  { name: "Abu-abu", hex: "#6B7280" },
  { name: "Hijau", hex: "#16A34A" },
  { name: "Cokelat", hex: "#92400E" },
  { name: "Krem", hex: "#F5E6C8" },
];
