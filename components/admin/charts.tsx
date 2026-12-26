"use client";

import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { rp } from "@/lib/money";

const PIE_COLORS = ["#3FB8B0", "#F57F35", "#2563EB", "#7C3AED", "#16A34A", "#6B7280"];

function ChartFrame({ children, empty }: { children: ReactNode; empty: boolean }) {
  if (empty) {
    return <p className="flex h-64 items-center justify-center text-sm text-gray-500">Belum ada data untuk ditampilkan.</p>;
  }
  return <div className="h-64 w-full">{children}</div>;
}

function RupiahTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-theme-sm border border-gray-100 bg-white px-3 py-2 text-xs shadow-md">
      {label ? <p className="mb-1 font-semibold text-gray-700">{label}</p> : null}
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: {typeof p.value === "number" && p.name.toLowerCase().includes("pesan") ? p.value : rp(p.value)}
        </p>
      ))}
    </div>
  );
}

export function RevenueTrendChart({ data }: { data: { day: string; omzet: number; pesanan?: number }[] }) {
  const empty = data.length === 0 || data.every((d) => d.omzet === 0 && !d.pesanan);
  return (
    <ChartFrame empty={empty}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="day" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => rp(Number(v))} width={80} />
          <Tooltip content={<RupiahTooltip />} />
          <Area type="monotone" dataKey="omzet" name="Omzet" stroke="#3FB8B0" fill="#3FB8B033" />
        </AreaChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function SubsidyCompareChart({ data }: { data: { label: string; omzet: number; subsidi: number }[] }) {
  const empty = data.length === 0 || data.every((d) => d.omzet === 0 && d.subsidi === 0);
  return (
    <ChartFrame empty={empty}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => rp(Number(v))} width={80} />
          <Tooltip content={<RupiahTooltip />} />
          <Legend />
          <Bar dataKey="omzet" name="Omzet" fill="#3FB8B0" radius={[4, 4, 0, 0]} />
          <Bar dataKey="subsidi" name="Subsidi ongkir" fill="#F57F35" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function StatusPieChart({ data }: { data: { name: string; value: number }[] }) {
  const empty = data.length === 0 || data.every((d) => d.value === 0);
  return (
    <ChartFrame empty={empty}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
            {data.map((entry, i) => (
              <Cell key={entry.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function TopProductsChart({ data }: { data: { name: string; omzet: number }[] }) {
  const empty = data.length === 0;
  return (
    <ChartFrame empty={empty}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => rp(Number(v))} />
          <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} />
          <Tooltip content={<RupiahTooltip />} />
          <Bar dataKey="omzet" name="Omzet" fill="#3FB8B0" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
