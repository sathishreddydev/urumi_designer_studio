"use client";

import { Tabs } from "@/components/ui/tabs";
import {
  currentWeekMonday,
  currentYearMonth,
  nextPeriod,
  periodLabel,
  prevPeriod,
} from "./utils";

interface PeriodNavigatorProps {
  mode: "weekly" | "monthly";
  weekPeriod: string;
  monthPeriod: string;
  onModeChange: (mode: "weekly" | "monthly") => void;
  onWeekChange: (period: string) => void;
  onMonthChange: (period: string) => void;
}

export function PeriodNavigator({
  mode,
  weekPeriod,
  monthPeriod,
  onModeChange,
  onWeekChange,
  onMonthChange,
}: PeriodNavigatorProps) {
  function handleToday() {
    onWeekChange(currentWeekMonday());
    onMonthChange(currentYearMonth());
  }

  function renderPeriodControls(isWeekly: boolean, value: string) {
    return (
      <div className="flex min-h-10 items-center gap-1 rounded-lg border px-1.5 py-1">
        <button
          type="button"
          aria-label={`Previous ${isWeekly ? "week" : "month"}`}
          onClick={() => isWeekly ? onWeekChange(prevPeriod(value, true)) : onMonthChange(prevPeriod(value, false))}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface-secondary"
        >
          ‹
        </button>
        <span className="min-w-[10rem] px-2 text-center text-sm font-medium">
          {periodLabel(value, isWeekly)}
        </span>
        <button
          type="button"
          aria-label={`Next ${isWeekly ? "week" : "month"}`}
          onClick={() => isWeekly ? onWeekChange(nextPeriod(value, true)) : onMonthChange(nextPeriod(value, false))}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface-secondary"
        >
          ›
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Tabs
        ariaLabel="Attendance period"
        selectedKey={mode}
        onSelectionChange={(key) => onModeChange(key as "weekly" | "monthly")}
        className="w-fit max-w-full"
        panelClassName="mt-0"
        tabs={[
          {
            key: "weekly",
            label: <span className="whitespace-nowrap">Weekly</span>,
            content: renderPeriodControls(true, weekPeriod),
          },
          {
            key: "monthly",
            label: <span className="whitespace-nowrap">Monthly</span>,
            content: renderPeriodControls(false, monthPeriod),
          },
        ]}
      />

      {/* Jump to current */}
      <button
        type="button"
        onClick={handleToday}
        className="shrink-0 rounded-md px-3 py-2 text-sm font-medium text-accent hover:bg-surface-secondary"
      >
        Today
      </button>
    </div>
  );
}
