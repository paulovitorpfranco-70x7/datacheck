import { cn } from '@/lib/utils';

interface SkeletonProps {
    className?: string;
}

/**
 * Premium Skeleton Loader with shimmer effect
 * Usage: <Skeleton className="h-4 w-32" />
 */
export function Skeleton({ className }: SkeletonProps) {
    return (
        <div
            className={cn(
                'animate-shimmer bg-gradient-to-r from-muted via-muted-foreground/10 to-muted rounded-md',
                className
            )}
            style={{
                backgroundSize: '200% 100%',
            }}
        />
    );
}

/**
 * Skeleton Card - Common loading pattern
 */
export function SkeletonCard() {
    return (
        <div className="bg-card p-6 rounded-xl border border-border space-y-4">
            <div className="flex items-start justify-between">
                <div className="space-y-2 flex-1">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                </div>
                <Skeleton className="h-10 w-10 rounded-full" />
            </div>
            <Skeleton className="h-24 w-full" />
            <div className="flex gap-2">
                <Skeleton className="h-8 w-20 rounded-full" />
                <Skeleton className="h-8 w-24 rounded-full" />
            </div>
        </div>
    );
}

/**
 * Skeleton Table Row
 */
export function SkeletonTableRow() {
    return (
        <tr className="border-b border-border">
            <td className="p-4"><Skeleton className="h-4 w-24" /></td>
            <td className="p-4"><Skeleton className="h-4 w-48" /></td>
            <td className="p-4"><Skeleton className="h-4 w-16" /></td>
            <td className="p-4"><Skeleton className="h-4 w-20" /></td>
            <td className="p-4"><Skeleton className="h-4 w-12" /></td>
            <td className="p-4"><Skeleton className="h-8 w-8 rounded-full" /></td>
        </tr>
    );
}

/**
 * Skeleton KPI Card - For dashboard
 */
export function SkeletonKPI() {
    return (
        <div className="bg-card p-6 rounded-xl border border-border space-y-3">
            <div className="flex items-center justify-between">
                <Skeleton className="h-12 w-12 rounded-xl" />
                <Skeleton className="h-6 w-16 rounded-full" />
            </div>
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-4 w-32" />
        </div>
    );
}
