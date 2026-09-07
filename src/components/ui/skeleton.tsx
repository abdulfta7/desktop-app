import { cn } from '@/lib/utils';

interface SkeletonProps { className?: string; }

export function Skeleton({ className }: SkeletonProps) {
  return <div className={cn('skeleton', className)} />;
}

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="animate-pulse">
      {/* header */}
      <div className="flex gap-4 px-5 py-3 bg-slate-50 border-b border-slate-100">
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="skeleton skeleton-text flex-1 h-3" />
        ))}
      </div>
      {/* rows */}
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4 px-5 py-4 border-b border-slate-50">
          {Array.from({ length: cols }).map((_, j) => (
            <div key={j} className={cn('skeleton skeleton-text flex-1', j === 0 ? 'w-1/3' : 'w-full')} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-100 space-y-4 animate-pulse">
      <div className="flex justify-between">
        <div className="space-y-2 flex-1">
          <div className="skeleton skeleton-text w-24" />
          <div className="skeleton skeleton-title w-32" />
        </div>
        <div className="skeleton w-11 h-11 rounded-xl" />
      </div>
      <div className="skeleton skeleton-text w-20" />
    </div>
  );
}

export function FormSkeleton({ fields = 4 }: { fields?: number }) {
  return (
    <div className="space-y-4 animate-pulse">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="space-y-1.5">
          <div className="skeleton skeleton-text w-28" />
          <div className="skeleton h-9 w-full rounded-xl" />
        </div>
      ))}
    </div>
  );
}
