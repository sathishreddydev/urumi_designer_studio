"use client";

import { DashboardHeader } from "@/app/dashboard/dashboard-header";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { DateRange } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import { DeadlineAlerts } from "@/components/dashboard/deadline-alerts";
import { DashboardReports } from "@/components/dashboard/dashboard-reports";
import { DashboardDateRangePicker } from "@/components/dashboard/dashboard-date-range-picker";
import {
  getDashboardDateRangeKey,
  getDashboardDateRangeParams,
} from "@/lib/dashboard-date-range";
import {
  Users,
  ShoppingBag,
  Shirt,
  Scissors,
  CheckCircle,
  Clock,
  AlertTriangle,
  PackageCheck,
  LayoutGrid,
  Workflow,
} from "lucide-react";
import StatCard from "@/components/dashboard/statCard";

export default function DashboardPage() {
  const [dateRange, setDateRange] = useState<DateRange>({ from: undefined });
  const rangeParams = getDashboardDateRangeParams(dateRange);
  const rangeKey = getDashboardDateRangeKey(dateRange);
  const outfitStatusHref = (status: string) => `/dashboard/outfits?status=${encodeURIComponent(status.toLowerCase())}`;
  const productionStatusHref = (status: string) => `/dashboard/production?status=${encodeURIComponent(status)}`;
  const activeProductionStatuses = [
    "PATTERN_DRAFTING",
    "MAGGAM_WORK",
    "MAGGAM_REVIEW",
    "MAGGAM_REVIEWED",
    "FABRIC_CUTTING",
    "STITCHING",
  ];

  const { data: stats, isLoading } = useQuery({
    queryKey: ["dashboard-stats", ...rangeKey],
    queryFn: async () => {
      if (!rangeParams) return null;
      const params = new URLSearchParams(rangeParams);
      const res = await fetch(`/api/dashboard/stats?${params}`);
      if (!res.ok) throw new Error("Failed to fetch stats");
      return res.json();
    },
    enabled: !!rangeParams,
    refetchInterval: 60_000, // Also poll every 60s as backup
  });

  if (isLoading || !stats) {
    return (
      <div className="space-y-6">
        <DashboardHeader className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="h-8 w-48 skeleton-shimmer rounded bg-surface-secondary" />
            <div className="h-4 w-32 mt-2 skeleton-shimmer rounded bg-surface-secondary" />
          </div>
          <DashboardDateRangePicker range={dateRange} onChange={setDateRange} />
        </DashboardHeader>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="h-4 w-20 skeleton-shimmer rounded bg-surface-secondary mb-2" />
                <div className="h-6 w-12 skeleton-shimmer rounded bg-surface-secondary" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (stats.role === "ADMIN" || stats.role === "STORE_MANAGER" || stats.role === "RECEPTION") {
    return (
      <div className="space-y-6">
        <DashboardOverviewHeader title="Dashboard" name={stats.name} range={dateRange} onRangeChange={setDateRange} />

        <div>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
            <LayoutGrid className="h-3.5 w-3.5" />
            Overview
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            <StatCard title="Total Customers" value={stats.customers} icon={<Users className="h-4 w-4" />} href="/dashboard/customers" />
            <StatCard title="In Progress Orders" value={stats.inProgressOrders} icon={<ShoppingBag className="h-4 w-4" />} href="/dashboard/orders?status=In%20Progress" />
            <StatCard title="Total Outfits" value={stats.totalOutfits} icon={<Shirt className="h-4 w-4" />} href="/dashboard/outfits" />
            <StatCard title="Delivered Outfits" value={stats.delivered} icon={<CheckCircle className="h-4 w-4" />} href={outfitStatusHref("DELIVERED")} />
          </div>
        </div>

        {stats.role === "ADMIN" && <DashboardReports range={dateRange} />}
        <DeadlineAlerts range={dateRange} />
      </div>
    );
  }

  if (stats.role === "DESIGNER") {
    // Items that need the designer's attention right now
    const actionRequired =
      stats.waitingReferences +
      stats.waitingDependencies +
      stats.maggamReview +
      stats.productionCompleted +
      stats.trials +
      stats.alterations +
      stats.qc;

    return (
      <div className="space-y-6">
        <DashboardOverviewHeader title="Designer Dashboard" name={stats.name} range={dateRange} onRangeChange={setDateRange} />

        {/* Needs attention */}
        {actionRequired > 0 && (
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
              <AlertTriangle className="h-3.5 w-3.5" />
              Needs Attention
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {stats.waitingReferences > 0 && (
                <StatCard title="Waiting for References" value={stats.waitingReferences} icon={<Clock className="h-4 w-4" />} href={outfitStatusHref("WAITING_FOR_REFERENCES")} highlight />
              )}
              {stats.waitingDependencies > 0 && (
                <StatCard title="Blocked (Dependencies)" value={stats.waitingDependencies} icon={<AlertTriangle className="h-4 w-4" />} href="/dashboard/blockers" highlight />
              )}
              {stats.maggamReview > 0 && (
                <StatCard title="Maggam Review" value={stats.maggamReview} icon={<Scissors className="h-4 w-4" />} href={productionStatusHref("MAGGAM_REVIEW")} highlight />
              )}
              {stats.productionCompleted > 0 && (
                <StatCard title="Schedule Trial" value={stats.productionCompleted} icon={<CheckCircle className="h-4 w-4" />} href={outfitStatusHref("PRODUCTION_COMPLETED")} highlight />
              )}
              {stats.trials > 0 && (
                <StatCard title="Trials" value={stats.trials} icon={<Users className="h-4 w-4" />} href={outfitStatusHref("TRIAL")} highlight />
              )}
              {stats.alterations > 0 && (
                <StatCard title="Alterations" value={stats.alterations} icon={<Shirt className="h-4 w-4" />} href={outfitStatusHref("ALTERATION")} highlight />
              )}
              {stats.qc > 0 && (
                <StatCard title="QC" value={stats.qc} icon={<CheckCircle className="h-4 w-4" />} href={outfitStatusHref("QC")} highlight />
              )}
            </div>
          </div>
        )}

        {/* Pipeline overview */}
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
            <Workflow className="h-3.5 w-3.5" />
            Pipeline
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatCard title="Unstarted" value={stats.unstarted} icon={<Shirt className="h-4 w-4" />} href={outfitStatusHref("DRAFT")} />
            <StatCard title="In Design" value={stats.inDesign} icon={<Scissors className="h-4 w-4" />} href={outfitStatusHref("DESIGN_IN_PROGRESS")} />
            <StatCard title="In Production" value={stats.productionReleased} icon={<Clock className="h-4 w-4" />} href="/dashboard/production" />
            <StatCard title="Ready for Delivery" value={stats.readyForDelivery} icon={<PackageCheck className="h-4 w-4" />} href={outfitStatusHref("READY_FOR_DELIVERY")} />
          </div>
        </div>

        <DeadlineAlerts range={dateRange} />
      </div>
    );
  }

  if (stats.role === "MASTER") {
    const hasActiveWork =
      stats.patternDrafting + stats.maggamWork + stats.maggamReview +
      stats.fabricCutting + stats.stitching > 0;

    return (
      <div className="space-y-6">
        <DashboardOverviewHeader title="Production Dashboard" name={stats.name} range={dateRange} onRangeChange={setDateRange} />

        {/* Summary row */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatCard
            title="Ready for Me"
            value={stats.productionReady}
            icon={<Scissors className="h-4 w-4" />}
            href="/dashboard/production"
            highlight={stats.productionReady > 0}
          />
          <StatCard
            title="In Progress"
            value={stats.totalActive}
            icon={<Clock className="h-4 w-4" />}
            href={productionStatusHref(activeProductionStatuses.join(","))}
          />
          <StatCard
            title="Done / Awaiting QC"
            value={stats.productionCompleted}
            icon={<CheckCircle className="h-4 w-4" />}
            href="/dashboard/production"
            highlight={stats.productionCompleted > 0}
          />
        </div>

        {/* Stage breakdown — only shown when there's active work */}
        {hasActiveWork && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Stage Breakdown</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {stats.patternDrafting > 0 && (
                <StatCard title="Pattern Drafting" value={stats.patternDrafting} icon={<Scissors className="h-4 w-4" />} href={productionStatusHref("PATTERN_DRAFTING")} />
              )}
              {stats.maggamWork > 0 && (
                <StatCard title="Maggam Work" value={stats.maggamWork} icon={<Shirt className="h-4 w-4" />} href={productionStatusHref("MAGGAM_WORK")} />
              )}
              {stats.maggamReview > 0 && (
                <StatCard title="Maggam Review" value={stats.maggamReview} icon={<Clock className="h-4 w-4" />} href={productionStatusHref("MAGGAM_REVIEW")} highlight />
              )}
              {stats.fabricCutting > 0 && (
                <StatCard title="Fabric Cutting" value={stats.fabricCutting} icon={<Scissors className="h-4 w-4" />} href={productionStatusHref("FABRIC_CUTTING")} />
              )}
              {stats.stitching > 0 && (
                <StatCard title="Stitching" value={stats.stitching} icon={<Shirt className="h-4 w-4" />} href={productionStatusHref("STITCHING")} />
              )}
            </div>
          </div>
        )}

        {/* Completed outfits — full history for this master */}
        {stats.delivered > 0 && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">History</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <StatCard
                title="Delivered"
                value={stats.delivered}
                icon={<CheckCircle className="h-4 w-4" />}
                href={outfitStatusHref("DELIVERED")}
              />
            </div>
          </div>
        )}

        <DeadlineAlerts range={dateRange} />
      </div>
    );
  }

  return null;
}

function DashboardOverviewHeader({
  title,
  name,
  range,
  onRangeChange,
}: {
  title: string;
  name: string;
  range: DateRange;
  onRangeChange: (range: DateRange) => void;
}) {
  return (
    <DashboardHeader className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-xs text-muted">Welcome back, {name}</p>
      </div>
      <DashboardDateRangePicker range={range} onChange={onRangeChange} />
    </DashboardHeader>
  );
}

