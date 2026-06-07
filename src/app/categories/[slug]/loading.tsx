export default function CategoryLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-3 sm:px-4 pt-20 pb-12">
        {/* Header skeleton */}
        <div className="mb-8">
          <div className="h-8 w-64 bg-thunder-surface rounded animate-pulse mb-3" />
          <div className="h-4 w-96 bg-thunder-surface rounded animate-pulse mb-2" />
          <div className="h-4 w-80 bg-thunder-surface rounded animate-pulse" />
        </div>

        {/* Product grid skeleton */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
            <div key={i} className="rounded-xl border border-border overflow-hidden">
              <div className="aspect-[4/5] bg-thunder-surface animate-pulse" />
              <div className="p-3 space-y-2">
                <div className="h-4 w-3/4 bg-thunder-surface rounded animate-pulse" />
                <div className="h-5 w-1/3 bg-thunder-surface rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
