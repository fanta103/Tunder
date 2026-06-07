export default function ProductLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-3 sm:px-4 pt-20 pb-12">
        {/* Breadcrumb skeleton */}
        <div className="flex items-center gap-2 mb-6">
          <div className="h-4 w-12 bg-thunder-surface rounded animate-pulse" />
          <span className="text-thunder-dimmed">/</span>
          <div className="h-4 w-20 bg-thunder-surface rounded animate-pulse" />
          <span className="text-thunder-dimmed">/</span>
          <div className="h-4 w-32 bg-thunder-surface rounded animate-pulse" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-10">
          {/* Image skeleton */}
          <div className="space-y-3">
            <div className="aspect-square rounded-xl bg-thunder-surface animate-pulse" />
            <div className="flex gap-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="w-16 h-16 rounded-lg bg-thunder-surface animate-pulse" />
              ))}
            </div>
          </div>

          {/* Details skeleton */}
          <div className="space-y-4">
            <div className="h-4 w-24 bg-thunder-surface rounded animate-pulse" />
            <div className="h-6 w-64 bg-thunder-surface rounded animate-pulse" />
            <div className="h-8 w-32 bg-thunder-surface rounded animate-pulse" />
            <div className="h-px bg-border my-2" />
            <div className="space-y-2">
              <div className="h-4 w-full bg-thunder-surface rounded animate-pulse" />
              <div className="h-4 w-3/4 bg-thunder-surface rounded animate-pulse" />
              <div className="h-4 w-1/2 bg-thunder-surface rounded animate-pulse" />
            </div>
            <div className="flex gap-2 mt-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="w-8 h-8 rounded-full bg-thunder-surface animate-pulse" />
              ))}
            </div>
            <div className="h-12 w-full bg-thunder-accent/20 rounded-lg animate-pulse mt-4" />
          </div>
        </div>
      </div>
    </div>
  );
}
