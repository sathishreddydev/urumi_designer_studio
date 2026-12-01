"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { subDays, startOfDay, endOfDay } from "date-fns";
import type { DateValueType } from "react-tailwindcss-datepicker";
import Datepicker from "react-tailwindcss-datepicker";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import { IndianRupee, TrendingUp, BarChart3, Shirt, Wallet, ReceiptText } from "lucide-react";
import { SummaryStats } from "@/components/dashboard/summary-stats";

// Default: last 30 days
function defaultRange(): DateValueType {
  return { startDate: subDays(new Date(), 29), endDate: new Date() };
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
      const params = new URLSearchParams({ from: fromIso, to: toIso });
      const res = await fetch(`/api/reports?${params}`);
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!fromIso && !!toIso,
  });

  const spanDays = startDate && endDate
    ? Math.round((endDate.getTime() - startDate.getTime()) / 86_400_000) + 1
    : 0;

  if (isLoading) {
    return (
      <div className="grid gap-3 grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
    );
  }

  if (!data) return null;

  const summary = data.summary || {};
  const statusBreakdown = data.statusBreakdown || {};

  return (
    <div className="space-y-4">
      {/* Header + date range picker */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <BarChart3 className="h-3.5 w-3.5 text-muted-foreground" />
          <h3 className="text-sm font-semibold">Business Overview</h3>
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
                  period: { start: subDays(new Date(), 6), end: new Date() },
                },
                last30Days: {
                  text: "Last 30 days",
                  period: { start: subDays(new Date(), 29), end: new Date() },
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
                  period: { start: subDays(new Date(), 89), end: new Date() },
                },
              },
            }}
            inputClassName="h-7 w-full rounded-md border border-input bg-background px-2 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
            containerClassName="relative"
            popoverDirection="down"
          />
        </div>
      </div>

      {/* Revenue cards — 1 col on xs, 4 on md+ */}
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
            label: "Salaries",
            value: `₹${summary.totalSalaries?.toLocaleString() || 0}`,
            icon: Wallet,
            color: "cyan",
          },
          {
            label: "Expenses",
            value: `₹${summary.totalExpenses?.toLocaleString() || 0}`,
            icon: ReceiptText,
            color: "purple",
          },
        ]}
      />

      {/* Status Breakdown */}
      {Object.keys(statusBreakdown).length > 0 && (
        <Card>
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="flex items-center gap-1.5 text-xs font-medium">
              <Shirt className="h-3.5 w-3.5" />
              Outfits by Status
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3">
            <div className="grid gap-1.5 grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Object.entries(statusBreakdown).map(([status, count]: [string, any]) => (
                <Link
                  key={status}
                  href={`/dashboard/outfits?status=${encodeURIComponent(status.toLowerCase())}`}
                  aria-label={`View ${count} outfits with status ${status}`}
                  className="flex items-center justify-between rounded border px-2 py-1.5 min-w-0 gap-2 transition-colors hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <OutfitStatusBadge status={status} className="text-[9px] min-w-0 truncate max-w-[calc(100%-2rem)]" responsive={true} />
                  <span className="text-xs font-bold shrink-0">{count}</span>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
