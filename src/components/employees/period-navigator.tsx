"use client";

import { Tabs } from "@heroui/react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  currentWeekMonday,
  currentYearMonth,
  nextPeriod,
  periodLabel,
  prevPeriod,
  toYMD,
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
  const [calendarOpen, setCalendarOpen] = useState(false);

  function handleToday() {
    onWeekChange(currentWeekMonday());
    onMonthChange(currentYearMonth());
  }

  const isWeekly = mode === "weekly";
  const period = isWeekly ? weekPeriod : monthPeriod;
  const selectedDate = isWeekly
    ? new Date(`${weekPeriod}T00:00:00`)
    : new Date(`${monthPeriod}-01T00:00:00`);
  const changePeriod = (direction: "previous" | "next") => {
    const change = direction === "previous" ? prevPeriod : nextPeriod;
    if (isWeekly) {
      onWeekChange(change(period, true));
    } else {
      onMonthChange(change(period, false));
    }
  };
  const handleDateSelect = (date: Date | undefined) => {
    if (!date) return;

    if (isWeekly) {
      const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
      onWeekChange(toYMD(monday));
    } else {
      onMonthChange(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`);
    }

    setCalendarOpen(false);
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <Tabs
        selectedKey={mode}
        onSelectionChange={(key) => onModeChange(String(key) as "weekly" | "monthly")}
        variant="primary"
        className="w-fit shrink-0"
      >
        <Tabs.ListContainer className="w-fit rounded-xl bg-surface-secondary p-1">
          <Tabs.List
            aria-label="Attendance period"
            className="w-fit min-w-0 p-0"
          >
            <Tabs.Tab
              id="weekly"
              className="h-10 w-auto min-w-[6.25rem] whitespace-nowrap rounded-lg px-4 text-sm font-medium text-muted data-[selected=true]:text-white"
            >
              Weekly
              <Tabs.Indicator className="rounded-lg bg-accent shadow-none" />
            </Tabs.Tab>
            <Tabs.Tab
              id="monthly"
              className="h-10 w-auto min-w-[6.25rem] whitespace-nowrap rounded-lg px-4 text-sm font-medium text-muted data-[selected=true]:text-white"
            >
              Monthly
              <Tabs.Indicator className="rounded-lg bg-accent shadow-none" />
            </Tabs.Tab>
          </Tabs.List>
        </Tabs.ListContainer>
      </Tabs>

      <div className="flex h-14 w-full items-center gap-2 rounded-2xl border border-border bg-background px-3 shadow-sm sm:w-[340px]">
        <button
          type="button"
          aria-label={`Previous ${isWeekly ? "week" : "month"}`}
          onClick={() => changePeriod("previous")}
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-secondary"
        >
          <ChevronLeft className="size-5" />
        </button>
        <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={`Choose ${isWeekly ? "week" : "month"}`}
              className="flex min-w-0 flex-1 items-center justify-center gap-2 rounded-lg px-2 py-2 text-base font-semibold text-foreground transition-colors hover:bg-surface-secondary"
            >
              <CalendarDays className="size-5 shrink-0 text-muted" />
              <span className="whitespace-nowrap">{periodLabel(period, isWeekly)}</span>
            </button>
          </PopoverTrigger>
          <PopoverContent align="center" className="border border-border bg-background p-2 shadow-lg">
            <Calendar
              mode="single"
              selected={selectedDate}
              defaultMonth={selectedDate}
              onSelect={handleDateSelect}
            />
          </PopoverContent>
        </Popover>
        <button
          type="button"
          aria-label={`Next ${isWeekly ? "week" : "month"}`}
          onClick={() => changePeriod("next")}
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-secondary"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>

      <button
        type="button"
        onClick={handleToday}
        className="h-14 shrink-0 rounded-2xl bg-accent/10 px-5 text-sm font-semibold text-accent transition-colors hover:bg-accent/15"
      >
        Today
      </button>
    </div>
  );
}
