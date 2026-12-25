export function FreeShippingBar({
  message,
  progressPct,
}: {
  message: string | null | undefined;
  progressPct: number;
}) {
  if (!message) return null;
  return (
    <div className="rounded-theme bg-primary-soft p-3">
      <p className="text-sm font-semibold text-primary">{message}</p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
        <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, progressPct))}%` }} />
      </div>
    </div>
  );
}
