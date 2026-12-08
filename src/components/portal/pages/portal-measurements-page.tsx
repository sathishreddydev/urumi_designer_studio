"use client";

import { ProfileMeasurements } from "@/components/portal/shared/profile-measurements";
import { Card, CardContent } from "@/components/ui/card";
import { usePortalContext } from "@/components/portal/portal-context";

export function PortalMeasurementsPage() {
  const { data } = usePortalContext();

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
