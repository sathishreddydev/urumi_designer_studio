import { endOfDay, format, startOfDay } from "date-fns";
import type { DateRange } from "@/components/ui/calendar";

export function getDashboardDateRangeParams(
  range: DateRange
): Record<string, string> | null {
  if (!range.from && !range.to) return { allTime: "1" };
  if (!range.from || !range.to) return null;

  return {
    from: startOfDay(range.from).toISOString(),
    to: endOfDay(range.to).toISOString(),
    fromDate: format(range.from, "yyyy-MM-dd"),
    toDate: format(range.to, "yyyy-MM-dd"),
  };
}

export function getDashboardDateRangeKey(range: DateRange): string[] {
  return [
    range.from?.toISOString() ?? "all-time",
    range.to?.toISOString() ?? "",
  ];
}
