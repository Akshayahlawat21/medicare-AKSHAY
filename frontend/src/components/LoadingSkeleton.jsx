export function LoadingSkeleton({ rows = 4 }) {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-24 rounded-2xl bg-slate-200/70" />
        ))}
      </div>
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-10 rounded-lg bg-slate-200/60" />
        ))}
      </div>
    </div>
  );
}
