"use client";

import { useState } from "react";
import { Field, Input } from "@/components/ui/fields";

export function AreaPicker({ name = "areaId", required = true }: { name?: string; required?: boolean }) {
  const [areas, setAreas] = useState<{ id: number; label: string }[]>([]);
  const [id, setId] = useState("");
  return (
    <div>
      <Field label="Cari kecamatan">
        <Input onChange={async (e) => {
          const q = e.target.value;
          if (q.trim().length < 3) return;
          const res = await fetch("/api/shipping/areas?q=" + encodeURIComponent(q));
          const data = await res.json();
          if (Array.isArray(data)) setAreas(data);
        }} />
      </Field>
      <select name={name} required={required} value={id} onChange={(e) => setId(e.target.value)} className="mb-3 w-full rounded-theme-sm border px-3 py-2 text-sm">
        <option value="">Pilih wilayah</option>
        {areas.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
      </select>
    </div>
  );
}
