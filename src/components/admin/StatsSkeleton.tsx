export default function StatsSkeleton() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className="bg-white rounded-lg border border-surface-300 p-4 animate-pulse"
        >
          <div className="flex items-start justify-between mb-4">
            <div className="h-2.5 w-20 bg-surface-300 rounded" />
            <div className="w-8 h-8 rounded-lg bg-surface-300" />
          </div>
          <div className="h-7 w-16 bg-surface-300 rounded mb-2" />
          <div className="h-2 w-14 bg-surface-200 rounded" />
        </div>
      ))}
    </div>
  )
}