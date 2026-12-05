"use client";

import * as React from "react";
import { Calendar as HeroCalendar, RangeCalendar as HeroRangeCalendar } from "@heroui/react";
import { CalendarDate } from "@internationalized/date";

export type DateRange = {
  from: Date | undefined;
  to?: Date | undefined;
};

type DisabledDate = { before?: Date; after?: Date } | ((date: Date) => boolean);

interface CalendarCommonProps {
  className?: string;
  defaultMonth?: Date;
  disabled?: DisabledDate;
  fromYear?: number;
  toDate?: Date;
  toYear?: number;
  initialFocus?: boolean;
}

interface SingleCalendarProps extends CalendarCommonProps {
  mode?: "single";
  selected?: Date;
  onSelect?: (date: Date | undefined) => void;
}

interface RangeCalendarProps extends CalendarCommonProps {
  mode: "range";
  selected?: DateRange;
  onSelect?: (range: DateRange | undefined) => void;
  onRangeDragSelect?: (range: DateRange) => void;
}

type CalendarProps = SingleCalendarProps | RangeCalendarProps;

function toCalendarDate(date: Date | undefined) {
  return date ? new CalendarDate(date.getFullYear(), date.getMonth() + 1, date.getDate()) : undefined;
}

function fromCalendarDate(date: CalendarDate | null) {
  return date ? new Date(date.year, date.month - 1, date.day) : undefined;
}

function calendarChrome(
  CalendarComponent: typeof HeroCalendar | typeof HeroRangeCalendar
) {
  return (
    <>
      <CalendarComponent.Header className="flex items-center justify-between gap-2 px-2 py-2">
        <CalendarComponent.NavButton
          slot="previous"
          aria-label="Previous month"
          className="size-8"
        />
        <CalendarComponent.Heading className="text-sm font-medium" />
        <CalendarComponent.NavButton
          slot="next"
          aria-label="Next month"
          className="size-8"
        />
      </CalendarComponent.Header>
      <CalendarComponent.Grid className="w-full border-separate border-spacing-1 px-2 pb-2">
        <CalendarComponent.GridHeader>
          {(day) => (
            <CalendarComponent.HeaderCell className="size-8 text-center text-xs font-semibold text-foreground/70">
              {day}
            </CalendarComponent.HeaderCell>
          )}
        </CalendarComponent.GridHeader>
        <CalendarComponent.GridBody>
          {(date) => (
            <CalendarComponent.Cell
              date={date}
              className="size-8 rounded-md text-center text-sm"
            />
          )}
        </CalendarComponent.GridBody>
      </CalendarComponent.Grid>
    </>
  );
}

function Calendar(props: CalendarProps) {
  const isDisabledDate = (date: { year: number; month: number; day: number }) => {
    const disabled = props.disabled;
    const current = new Date(date.year, date.month - 1, date.day);
    if (typeof disabled === "function") return disabled(current);
    if (disabled?.before && current < new Date(
      disabled.before.getFullYear(),
      disabled.before.getMonth(),
      disabled.before.getDate()
    )) {
      return true;
    }
    if (disabled?.after && current > new Date(
      disabled.after.getFullYear(),
      disabled.after.getMonth(),
      disabled.after.getDate()
    )) {
      return true;
    }
    return false;
  };

  const minDate =
    props.fromYear !== undefined
      ? new CalendarDate(props.fromYear, 1, 1)
      : undefined;
  const maxDate = toCalendarDate(props.toDate);
  const focusedDate = toCalendarDate(props.defaultMonth);

  if (props.mode === "range") {
    const value =
      props.selected?.from && props.selected.to
        ? {
            start: toCalendarDate(props.selected.from)!,
            end: toCalendarDate(props.selected.to)!,
          }
        : undefined;

    return (
      <HeroRangeCalendar
        aria-label="Date range"
        className={props.className}
        value={value ?? null}
        defaultFocusedValue={focusedDate}
        minValue={minDate}
        maxValue={maxDate}
        isDateUnavailable={isDisabledDate}
        onChange={(selection) => {
          const range = {
            from: fromCalendarDate(selection.start),
            to: fromCalendarDate(selection.end),
          };
          props.onSelect?.(range);
          props.onRangeDragSelect?.(range);
        }}
      >
        {calendarChrome(HeroRangeCalendar)}
      </HeroRangeCalendar>
    );
  }

  return (
    <HeroCalendar
      aria-label="Choose a date"
      className={props.className}
      value={toCalendarDate(props.selected)}
      defaultFocusedValue={focusedDate}
      minValue={minDate}
      maxValue={maxDate}
      isDateUnavailable={isDisabledDate}
      onChange={(date) => props.onSelect?.(fromCalendarDate(date))}
    >
      {calendarChrome(HeroCalendar)}
    </HeroCalendar>
  );
}

export { Calendar };
