"use client";

import { ProfileMeasurements } from "@/components/portal/shared/profile-measurements";
import { Card, CardContent } from "@/components/ui/card";
import { usePortalContext } from "@/components/portal/portal-context";

function MeasurementsPageSkeleton() {
  const bone = "skeleton-shimmer rounded bg-surface-secondary";
  return (
    <>
      {/* Desktop */}
      <div
        className="hidden rounded-2xl border bg-surface p-6 shadow-sm lg:block"
        role="status"
        aria-label="Loading measurements"
      >
        <div className="grid grid-cols-3 gap-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="rounded-lg border bg-surface p-3 space-y-2">
              <div aria-hidden="true" className={`${bone} h-2.5 w-16`} />
              <div aria-hidden="true" className={`${bone} h-4 w-12`} />
            </div>
          ))}
        </div>
        <span className="sr-only">Loading measurements…</span>
      </div>

      {/* Mobile */}
      <div
        className="px-4 py-5 lg:hidden"
        role="status"
        aria-label="Loading measurements"
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-lg border bg-surface p-3 space-y-2">
              <div aria-hidden="true" className={`${bone} h-2.5 w-16`} />
              <div aria-hidden="true" className={`${bone} h-4 w-12`} />
            </div>
          ))}
        </div>
        <span className="sr-only">Loading measurements…</span>
      </div>
    </>
  );
}

export function PortalMeasurementsPage() {
  const { data } = usePortalContext();

  if (!data) {
    return <MeasurementsPageSkeleton />;
  }

  return (
    <>
      <Card className="hidden rounded-2xl p-6 shadow-sm lg:block">
        <CardContent className="p-0">
          <ProfileMeasurements measurements={data.measurements} />
        </CardContent>
      </Card>
      <div className="px-4 py-5 lg:hidden">
        <ProfileMeasurements measurements={data.measurements} />
      </div>
    </>
  );
}
