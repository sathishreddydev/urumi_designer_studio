"use client";

import { ProfileMeasurements } from "@/components/portal/shared/profile-measurements";
import { usePortalContext } from "@/components/portal/portal-context";

export function PortalMeasurementsPage() {
  const { data } = usePortalContext();

  return (
    <>
      <div className="hidden rounded-2xl border bg-surface p-6 shadow-sm lg:block">
        <ProfileMeasurements measurements={data.measurements} />
      </div>
      <div className="px-4 py-5 lg:hidden">
        <ProfileMeasurements measurements={data.measurements} />
      </div>
    </>
  );
}
