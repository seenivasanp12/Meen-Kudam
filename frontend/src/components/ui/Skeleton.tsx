import React from 'react';

interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '' }) => (
  <div
    className={`animate-pulse bg-zinc-800 rounded-xl ${className}`}
    aria-hidden
  />
);

export const MenuCardSkeleton: React.FC = () => (
  <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
    {/* Image placeholder */}
    <Skeleton className="h-[200px] w-full rounded-none" />

    <div className="p-4 space-y-3">
      {/* Title */}
      <Skeleton className="h-4 w-3/4" />
      {/* Tamil name */}
      <Skeleton className="h-3 w-1/3" />
      {/* Description line 1 */}
      <Skeleton className="h-3 w-full" />
      {/* Description line 2 */}
      <Skeleton className="h-3 w-5/6" />

      {/* Meta row */}
      <div className="flex gap-3 pt-1">
        <Skeleton className="h-3 w-14" />
        <Skeleton className="h-3 w-10" />
        <Skeleton className="h-3 w-12" />
      </div>

      {/* Price + button */}
      <div className="flex items-center justify-between pt-2">
        <Skeleton className="h-6 w-16" />
        <Skeleton className="h-9 w-20 rounded-lg" />
      </div>
    </div>
  </div>
);

interface MenuSkeletonGridProps {
  count?: number;
  columns?: 'two' | 'three' | 'four';
}

export const MenuSkeletonGrid: React.FC<MenuSkeletonGridProps> = ({ count = 8 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
    {Array.from({ length: count }).map((_, i) => (
      <MenuCardSkeleton key={i} />
    ))}
  </div>
);

export const TextSkeleton: React.FC<{ lines?: number }> = ({ lines = 3 }) => (
  <div className="space-y-2">
    {Array.from({ length: lines }).map((_, i) => (
      <Skeleton
        key={i}
        className={`h-3 ${i === lines - 1 ? 'w-3/5' : 'w-full'}`}
      />
    ))}
  </div>
);
