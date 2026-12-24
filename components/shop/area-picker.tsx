"use client";

import { useRef, useState } from "react";
import { Input } from "@/components/ui/fields";

interface Area {
  id: number;
  label: string;
}

export function AreaPicker({ name = "areaId", required = true }: { name?: string; required?: boolean }) {
  const [query, setQuery] = useState("");
  const [areas, setAreas] = useState<Area[]>([]);
  const [selected, setSelected] = useState<Area | null>(null);
  const [searching, setSearching] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function handleSearch(q: string) {
    setQuery(q);
    if (timer.current) clearTimeout(timer.current);
    if (q.trim().length < 3) {
      setAreas([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    timer.current = setTimeout(async () => {
      try {
        const res = await fetch("/api/shipping/areas?q=" + encodeURIComponent(q.trim()));
        const data = await res.json();
        if (Array.isArray(data)) setAreas(data);
      } finally {
        setSearching(false);
      }
    }, 350);
  }

  return (
    <div className="mb-3">
      <span className="mb-1 block text-xs font-bold text-gray-700">Kecamatan / Kota Tujuan</span>
      <input type="hidden" name={name} value={selected?.id ?? ""} required={required} />
      {selected ? (
        <div className="flex items-center justify-between gap-2 rounded-theme-sm border border-primary/40 bg-primary-soft px-3 py-2 text-sm">
          <span className="font-semibold text-gray-800">{selected.label}</span>
          <button
            type="button"
            onClick={() => { setSelected(null); setQuery(""); setAreas([]); }}
            className="shrink-0 text-xs font-bold text-primary hover:underline"
          >
            Ubah
          </button>
        </div>
      ) : (
        <div className="relative">
          <Input
            value={query}
            placeholder="Ketik nama kecamatan/kota (min. 3 huruf)"
            onChange={(e) => handleSearch(e.target.value)}
            autoComplete="off"
          />
          {searching && <p className="mt-1 text-xs text-gray-400">Mencari wilayah...</p>}
          {areas.length > 0 && (
            <div className="mt-1 max-h-48 overflow-y-auto rounded-theme-sm border border-gray-200 bg-white shadow-md">
              {areas.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => { setSelected(a); setAreas([]); setQuery(""); }}
                  className="block w-full border-b border-gray-100 px-3 py-2.5 text-left text-sm text-gray-800 last:border-b-0 hover:bg-primary-soft"
                >
                  {a.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
