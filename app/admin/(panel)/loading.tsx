export default function AdminLoading() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-7 w-44 rounded bg-gray-200" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-20 rounded-theme bg-white p-4 shadow-2xs">
            <div className="h-3 w-16 rounded bg-gray-200" />
            <div className="mt-2 h-5 w-24 rounded bg-gray-200" />
          </div>
        ))}
      </div>
      <div className="h-64 rounded-theme bg-white p-4 shadow-2xs" />
    </div>
  );
}
