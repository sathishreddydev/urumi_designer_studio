"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format, subDays, startOfDay, endOfDay } from "date-fns";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import { Button } from "@/components/ui/button";
import { Calendar, type DateRange } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { IndianRupee, TrendingUp, CalendarRange, BarChart3, Shirt, Wallet, ReceiptText } from "lucide-react";
import { SummaryStats } from "@/components/dashboard/summary-stats";
// Default: last 30 days
function defaultRange(): DateRange {
  return { from: subDays(new Date(), 29), to: new Date() };
}

function formatRangeLabel(range: DateRange): string {
  if (!range.from) return "Select range";
  if (!range.to) return format(range.from, "dd MMM yyyy");
  return `${format(range.from, "dd MMM yyyy")} – ${format(range.to, "dd MMM yyyy")}`;
}

export function DashboardReports() {
  const [range, setRange] = useState<DateRange>(defaultRange);
  const [open, setOpen] = useState(false);

  const fromIso = range.from ? startOfDay(range.from).toISOString() : undefined;
  const toIso = range.to ? endOfDay(range.to).toISOString() : undefined;

  const resetRange = () => {
    setRange(defaultRange());
    setOpen(false);
  };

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

  // Days span for the label in the Orders card
  const spanDays = range.from && range.to
    ? Math.round((range.to.getTime() - range.from.getTime()) / 86_400_000) + 1
    : 0;

  if (isLoading) {
    return (
      <div className="grid gap-3 grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 skeleton-shimmer rounded-lg bg-surface-secondary" />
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
          <BarChart3 className="h-3.5 w-3.5 text-muted" />
          <h3 className="text-sm font-semibold">Business Overview</h3>
        </div>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-7 px-2 text-xs gap-1.5">
              <span>
                <CalendarRange className="h-3.5 w-3.5 shrink-0" />
                {formatRangeLabel(range)}
              </span>

            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto overflow-hidden rounded-xl p-0" align="end">
            <div className="space-y-2 p-2">
              <Calendar
                mode="range"
                selected={range}
                onSelect={(r) => {
                  if (r) setRange(r);
                  if (r?.from && r?.to) setOpen(false);
                }}
                toDate={new Date()}
                fromYear={2020}
                toYear={new Date().getFullYear()}
                initialFocus
              />

              <div className="flex justify-end">
                <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={resetRange}>
                  Reset to 30 days
                </Button>
              </div>
            </div>
          </PopoverContent>
        </Popover>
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
                  className="flex items-center justify-between rounded border px-2 py-1.5 min-w-0 gap-2 transition-colors hover:bg-surface-secondary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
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
