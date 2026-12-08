"use client";

import { Ruler } from "lucide-react";
import { Card } from "@/components/ui/card";

export function ProfileMeasurements({
  measurements,
}: {
  measurements: Record<string, string> | null | undefined;
}) {
  const entries = measurements
    ? Object.entries(measurements as Record<string, string>).filter(
        ([, v]) => v,
      )
    : [];

  if (!entries.length) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <Ruler className="h-8 w-8 text-muted/30" />
        <p className="text-sm text-muted">
          Measurements will be recorded by the studio during your consultation.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {entries.map(([key, value]) => (
        <Card
          key={key}
          className="gap-1 rounded-lg p-3"
        >
          <p className="text-[11px] text-muted capitalize leading-none">
            {key.replace(/([A-Z])/g, " $1").trim()}
          </p>
          <p className="text-sm font-semibold font-mono text-foreground">
            {value}"
          </p>
        </Card>
      ))}
    </div>
  );
}
