export default function Loading() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="h-10 w-10 rounded-lg bg-thunder-accent flex items-center justify-center animate-pulse">
          <span className="text-white font-bold text-lg">⚡</span>
        </div>
        <div className="space-y-2 text-center">
          <div className="h-4 w-48 bg-thunder-surface rounded animate-pulse mx-auto" />
          <div className="h-3 w-32 bg-thunder-surface rounded animate-pulse mx-auto" />
        </div>
      </div>
    </div>
  );
}
