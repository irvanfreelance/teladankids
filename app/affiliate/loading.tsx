export default function AffiliateLoading() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-6 w-40 rounded bg-gray-200" />
        <div className="h-4 w-14 rounded bg-gray-200" />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-16 rounded-theme bg-white p-3 shadow-2xs">
            <div className="h-3 w-12 rounded bg-gray-200" />
            <div className="mt-2 h-4 w-20 rounded bg-gray-200" />
          </div>
        ))}
      </div>
      <div className="h-36 rounded-theme bg-white p-4 shadow-2xs" />
    </div>
  );
}
