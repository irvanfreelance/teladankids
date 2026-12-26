export default function TokoLoading() {
  return (
    <div className="space-y-4 px-4 py-4 animate-pulse">
      <div className="h-40 w-full rounded-theme bg-gray-200" />
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-2 rounded-theme bg-white p-2.5 shadow-2xs">
            <div className="aspect-square w-full rounded-theme-sm bg-gray-200" />
            <div className="h-3.5 w-3/4 rounded bg-gray-200" />
            <div className="h-3.5 w-1/2 rounded bg-gray-200" />
          </div>
        ))}
      </div>
    </div>
  );
}
