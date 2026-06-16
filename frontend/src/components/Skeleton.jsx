export function CardSkeleton() {
  return (
    <div className="card space-y-3">
      <div className="skeleton h-5 w-2/3" />
      <div className="skeleton h-4 w-1/3" />
      <div className="pt-2 space-y-2">
        <div className="skeleton h-3 w-full" />
        <div className="skeleton h-3 w-4/5" />
      </div>
      <div className="pt-2 flex gap-2">
        <div className="skeleton h-9 flex-1" />
        <div className="skeleton h-9 flex-1" />
      </div>
    </div>
  );
}

export function LineSkeleton({ width = '100%' }) {
  return <div className="skeleton h-4" style={{ width }} />;
}

export function StatSkeleton() {
  return (
    <div className="card space-y-2">
      <div className="skeleton h-4 w-20" />
      <div className="skeleton h-8 w-16" />
    </div>
  );
}
