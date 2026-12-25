"use client";

import { useEffect, useState } from "react";

function remain(endsAt: string, now: number) {
  const ms = new Date(endsAt).getTime() - now;
  if (ms <= 0) return "Promo berakhir";
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h}j ${m}m ${s}d`;
}

export function PromoCountdown({ endsAt, label }: { endsAt: string; label?: string | null }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const raf = window.requestAnimationFrame(tick);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(id);
    };
  }, [endsAt]);
  return (
    <span className="inline-flex items-center gap-1 rounded bg-secondary-soft px-1.5 py-0.5 text-[10px] font-bold text-secondary">
      {label || "Promo"} · {now == null ? "…" : remain(endsAt, now)}
    </span>
  );
}
