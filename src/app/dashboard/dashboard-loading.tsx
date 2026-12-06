import { DashboardHeader } from "@/app/dashboard/dashboard-header";

const skeletonClass = "skeleton-shimmer rounded bg-surface-secondary";

export function DashboardLoading() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading dashboard page">
      <DashboardHeader>
        <div aria-hidden="true" className="space-y-2">
          <div className={`${skeletonClass} h-7 w-48 sm:h-8`} />
          <div className={`${skeletonClass} h-3.5 w-64`} />
        </div>
      </DashboardHeader>

      <div aria-hidden="true" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className={`${skeletonClass} h-20 rounded-xl`} />
        <div className={`${skeletonClass} h-20 rounded-xl`} />
        <div className={`${skeletonClass} h-20 rounded-xl`} />
      </div>

      <div aria-hidden="true" className="space-y-3">
        <div className={`${skeletonClass} h-16 rounded-xl`} />
        <div className={`${skeletonClass} h-16 rounded-xl`} />
        <div className={`${skeletonClass} h-16 rounded-xl`} />
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
