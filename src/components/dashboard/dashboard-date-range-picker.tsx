"use client";

import { useState } from "react";
import { format } from "date-fns";
import { CalendarRange, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar, type DateRange } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

function formatRangeLabel(range: DateRange): string {
  if (!range.from && !range.to) return "All time";
  if (!range.from) return "Select range";
  if (!range.to) return format(range.from, "dd MMM yyyy");

  return `${format(range.from, "dd MMM yyyy")} – ${format(range.to, "dd MMM yyyy")}`;
}

export function DashboardDateRangePicker({
  range,
  onChange,
}: {
  range: DateRange;
  onChange: (range: DateRange) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="inline-flex h-8 items-center overflow-hidden rounded-full border border-border bg-background">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Select report date range: ${formatRangeLabel(range)}`}
            className="inline-flex h-full shrink-0 flex-row items-center justify-center gap-1.5 rounded-none px-2.5 text-xs"
          >
            <CalendarRange className="h-3.5 w-3.5 shrink-0" />
            <span className="inline-flex items-center whitespace-nowrap">
              {formatRangeLabel(range)}
            </span>
          </Button>
        </PopoverTrigger>

        <PopoverContent
          className="w-auto max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl p-0"
          align="end"
        >
          <div className="p-2">
            <Calendar
              mode="range"
              selected={range}
              defaultMonth={range.from ?? new Date()}
              onRangeDragSelect={(selectedRange) => {
                onChange(selectedRange);
                if (selectedRange.from && selectedRange.to) setOpen(false);
              }}
              onSelect={(selectedRange) => {
                if (selectedRange) onChange(selectedRange);
                if (selectedRange?.from && selectedRange.to) setOpen(false);
              }}
              fromYear={2020}
              toYear={new Date().getFullYear()}
              initialFocus
            />
            <div className="flex justify-end border-t pt-2">
              <Button
                variant="ghost"
                className="h-8 rounded-md px-2 py-1 text-xs text-accent"
                onClick={() => {
                  onChange({ from: undefined });
                  setOpen(false);
                }}
              >
                Reset to all time
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
      {(range.from || range.to) && (
        <Button
          variant="ghost"
          size="icon"
          aria-label="Clear date range and show all time"
          className="h-full w-8 shrink-0 rounded-none border-l border-border"
          onClick={() => {
            onChange({ from: undefined });
            setOpen(false);
          }}
        >
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
