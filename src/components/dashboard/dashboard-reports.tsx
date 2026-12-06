
"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import type { DateRange } from "@/components/ui/calendar";
import {
  getDashboardDateRangeKey,
  getDashboardDateRangeParams,
} from "@/lib/dashboard-date-range";

import {
  IndianRupee,
  TrendingUp,
  BarChart3,
  Shirt,
  Wallet,
} from "lucide-react";

import { SummaryStats } from "@/components/dashboard/summary-stats";

export function DashboardReports({ range }: { range: DateRange }) {
  const rangeParams = getDashboardDateRangeParams(range);
  const rangeKey = getDashboardDateRangeKey(range);
  const isAllTime = !range.from && !range.to;

  const { data, isLoading } = useQuery({
    queryKey: ["reports", ...rangeKey],
    queryFn: async () => {
      if (!rangeParams) return null;
      const params = new URLSearchParams(rangeParams);

      const res = await fetch(`/api/reports?${params}`);

      if (!res.ok) return null;

      return res.json();
    },
    enabled: !!rangeParams,
  });

  const spanDays =
    range.from && range.to
      ? Math.round(
        (range.to.getTime() - range.from.getTime()) / 86_400_000
      ) + 1
      : 0;

  const summary = data?.summary || {};
  const statusBreakdown = data?.statusBreakdown || {};

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="h-4 w-32 skeleton-shimmer rounded bg-surface-secondary" />
        </div>

        <div className="h-28 skeleton-shimmer rounded-xl bg-surface-secondary sm:h-24" />

        <div className="space-y-3">
          <div className="h-4 w-36 skeleton-shimmer rounded bg-surface-secondary" />
          <div className="h-24 skeleton-shimmer rounded-xl bg-surface-secondary" />
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="w-full min-w-0 space-y-3">

      <div className="flex min-w-0 items-center gap-1.5">
        <BarChart3 className="h-3.5 w-3.5 shrink-0 text-muted" />
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          Business Overview
        </p>
      </div>

      {/* Summary Stats */}
      <SummaryStats
        stats={[
          {
            label: "Revenue",
            value: `₹${summary.totalRevenue?.toLocaleString() || 0}`,
            icon: IndianRupee,
            color: "green",
          },
          {
            label: isAllTime ? "Orders (all time)" : `Orders (${spanDays}d)`,
            value: summary.ordersInPeriod || 0,
            icon: TrendingUp,
            color: "amber",
            subtitle: summary.pendingBalance > 0
              ? `₹${summary.pendingBalance.toLocaleString()} pending`
              : undefined,
            subtitleColor: "red",
          },
          {
            label: "Salaries Paid",
            value: `₹${summary.totalSalaries?.toLocaleString() || 0}`,
            icon: IndianRupee,
            color: "purple",
          },
          {
            label: "Expenses",
            value: `₹${summary.totalExpenses?.toLocaleString() || 0}`,
            icon: Wallet,
            color: "red",
          },
        ]}
      />

      {/* Status Breakdown */}
      {Object.keys(statusBreakdown).length > 0 && (
        <section className="space-y-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
            <Shirt className="h-3.5 w-3.5 shrink-0" />
            Outfit Status
          </p>

          <Card>
            <CardContent className="p-3 sm:p-4">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {Object.entries(statusBreakdown).map(
                  ([status, count]: [string, any]) => (
                    <Link
                      key={status}
                      href={`/dashboard/outfits?status=${encodeURIComponent(
                        status.toLowerCase()
                      )}`}
                      aria-label={`View ${count} outfits with status ${status}`}
                      className="
                        flex min-w-0 items-center justify-between gap-2
                        rounded-md border px-2.5 py-2
                        transition-colors hover:bg-surface-secondary/70
                        focus-visible:outline-none
                        focus-visible:ring-2 focus-visible:ring-focus
                      "
                    >
                      <OutfitStatusBadge
                        status={status}
                        className="min-w-0 max-w-[calc(100%-1.5rem)] truncate text-[10px]"
                        responsive={true}
                      />

                      <span className="shrink-0 text-xs font-bold tabular-nums">
                        {count}
                      </span>
                    </Link>
                  )
                )}
              </div>
            </CardContent>
          </Card>
        </section>
      )}
    </div>
  );
}
