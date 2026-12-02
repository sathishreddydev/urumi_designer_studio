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
      <div className="flex items-center gap-1 rounded-md border px-1 py-0.5">
        <button
          type="button"
          aria-label={`Previous ${isWeekly ? "week" : "month"}`}
          onClick={() => isWeekly ? onWeekChange(prevPeriod(value, true)) : onMonthChange(prevPeriod(value, false))}
          className="flex h-6 w-6 items-center justify-center rounded text-muted hover:bg-surface-secondary"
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
          className="flex h-6 w-6 items-center justify-center rounded text-muted hover:bg-surface-secondary"
        >
          ›
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <Tabs
        ariaLabel="Attendance period"
        selectedKey={mode}
        onSelectionChange={(key) => onModeChange(key as "weekly" | "monthly")}
        className="flex flex-wrap items-center gap-2"
        panelClassName="mt-0"
        tabs={[
          {
            key: "weekly",
            label: "Weekly",
            content: renderPeriodControls(true, weekPeriod),
          },
          {
            key: "monthly",
            label: "Monthly",
            content: renderPeriodControls(false, monthPeriod),
          },
        ]}
      />

      {/* Jump to current */}
      <button
        type="button"
        onClick={handleToday}
        className="text-xs text-accent hover:underline"
      >
        Today
      </button>
    </div>
  );
}
