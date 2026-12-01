
"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { subDays, startOfDay, endOfDay } from "date-fns";
import type { DateValueType } from "react-tailwindcss-datepicker";
import Datepicker from "react-tailwindcss-datepicker";
import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";

import {
  IndianRupee,
  TrendingUp,
  BarChart3,
  Shirt,
  Wallet,
} from "lucide-react";

import { SummaryStats } from "@/components/dashboard/summary-stats";

// Default: last 30 days
function defaultRange(): DateValueType {
  return {
    startDate: subDays(new Date(), 29),
    endDate: new Date(),
  };
}

export function DashboardReports() {
  const [range, setRange] = useState<DateValueType>(defaultRange);

  const startDate = range?.startDate ? new Date(range.startDate) : undefined;
  const endDate   = range?.endDate   ? new Date(range.endDate)   : undefined;

  const fromIso = startDate ? startOfDay(startDate).toISOString() : undefined;
  const toIso   = endDate   ? endOfDay(endDate).toISOString()     : undefined;

  const { data, isLoading } = useQuery({
    queryKey: ["reports", fromIso, toIso],
    queryFn: async () => {
      if (!fromIso || !toIso) return null;

      const params = new URLSearchParams({
        from: fromIso,
        to: toIso,
      });

      const res = await fetch(`/api/reports?${params}`);

      if (!res.ok) return null;

      return res.json();
    },
    enabled: !!fromIso && !!toIso,
  });

  const spanDays =
    startDate && endDate
      ? Math.round((endDate.getTime() - startDate.getTime()) / 86_400_000) + 1
      : 0;

  const summary = data?.summary || {};
  const statusBreakdown = data?.statusBreakdown || {};

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="h-4 w-32 animate-pulse rounded bg-muted" />
          <div className="h-8 w-28 animate-pulse rounded-md bg-muted" />
        </div>

        <div className="h-28 animate-pulse rounded-xl bg-muted sm:h-24" />

        <div className="space-y-3">
          <div className="h-4 w-36 animate-pulse rounded bg-muted" />
          <div className="h-24 animate-pulse rounded-xl bg-muted" />
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="w-full min-w-0 space-y-3">

      {/* Header + Date Range */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-1.5">
          <BarChart3 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Business Overview
          </p>
        </div>

        <div className="w-64">
          <Datepicker
            value={range}
            onChange={(val) => setRange(val)}
            showShortcuts={true}
            showFooter={true}
            maxDate={new Date()}
            displayFormat="DD MMM YYYY"
            separator="–"
            configs={{
              shortcuts: {
                last7Days: {
                  text: "Last 7 days",
                  period: {
                    start: subDays(new Date(), 6),
                    end: new Date(),
                  },
                },
                last30Days: {
                  text: "Last 30 days",
                  period: {
                    start: subDays(new Date(), 29),
                    end: new Date(),
                  },
                },
                thisMonth: {
                  text: "This month",
                  period: {
                    start: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
                    end: new Date(),
                  },
                },
                last3Months: {
                  text: "Last 3 months",
                  period: {
                    start: subDays(new Date(), 89),
                    end: new Date(),
                  },
                },
              },
            }}
            inputClassName="h-8 w-full rounded-md border border-input bg-background px-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
            containerClassName="relative"
            popoverDirection="down"
          />
        </div>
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
            label: `Orders (${spanDays}d)`,
            value: summary.ordersInPeriod || 0,
            icon: TrendingUp,
            color: "amber",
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
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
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
                        transition-colors hover:bg-muted/70
                        focus-visible:outline-none
                        focus-visible:ring-2 focus-visible:ring-ring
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
