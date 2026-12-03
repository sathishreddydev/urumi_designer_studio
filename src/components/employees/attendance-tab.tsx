"use client";

import { Card, CardContent } from "@/components/ui/card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock3, LockIcon, Plus, Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import React, { useEffect, useMemo, useState } from "react";
import {
  currentWeekMonday,
  currentYearMonth,
  fetchAllEmployees,
  getMonthDates,
  getWeekDates,
  toYMD,
} from "./utils";
import { PeriodNavigator } from "./period-navigator";
import { isEmployedOnDate } from "@/lib/employee-employment";
import {
  AttendanceEntryMode,
  AttendanceHoursRecord,
  calculateWorkedHours,
  DEFAULT_WORK_SCHEDULE,
  getRegularShiftHours,
  WorkScheduleSettings,
} from "@/lib/employee-hours";

type AttendanceSaveRecord = {
  employeeId: string;
  date: string;
  status: "PRESENT" | "ABSENT" | "HOLIDAY";
  entryMode?: AttendanceEntryMode;
  workedHours?: number;
  checkIn?: string;
  checkOut?: string;
  notes?: string;
};

type PublicHoliday = {
  date: string;
  name: string;
};

function formatHours(hours: number): string {
  return Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
}

function WorkScheduleSettingsPanel({ isAdmin }: { isAdmin: boolean }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [holidayDate, setHolidayDate] = useState("");
  const [holidayName, setHolidayName] = useState("");
  const { data: savedSettings } = useQuery<WorkScheduleSettings>({
    queryKey: ["employee-payroll-settings"],
    queryFn: async () => {
      const response = await fetch("/api/employees/payroll-settings");
      if (!response.ok) throw new Error("Failed to load work schedule");
      return response.json();
    },
  });
  const settings = savedSettings ?? DEFAULT_WORK_SCHEDULE;
  const { data: publicHolidays = [], isError: holidaysError } = useQuery<PublicHoliday[]>({
    queryKey: ["employee-public-holidays"],
    queryFn: async () => {
      const response = await fetch("/api/employees/public-holidays");
      if (!response.ok) throw new Error("Failed to load public holidays");
      return response.json();
    },
  });
  const [shiftStart, setShiftStart] = useState(settings.shiftStart);
  const [shiftEnd, setShiftEnd] = useState(settings.shiftEnd);
  const [breakMinutes, setBreakMinutes] = useState(settings.breakMinutes);

  useEffect(() => {
    setShiftStart(settings.shiftStart);
    setShiftEnd(settings.shiftEnd);
    setBreakMinutes(settings.breakMinutes);
  }, [settings.shiftStart, settings.shiftEnd, settings.breakMinutes]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/employees/payroll-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shiftStart, shiftEnd, breakMinutes }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.formErrors?.[0] ?? "Failed to save work schedule");
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-payroll-settings"] });
      queryClient.invalidateQueries({ queryKey: ["payroll"] });
      setOpen(false);
    },
  });

  const saveHolidayMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/employees/public-holidays", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: holidayDate, name: holidayName }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.formErrors?.[0] ?? "Failed to save public holiday");
      return result;
    },
    onSuccess: () => {
      setHolidayDate("");
      setHolidayName("");
      queryClient.invalidateQueries({ queryKey: ["employee-public-holidays"] });
      queryClient.invalidateQueries({ queryKey: ["attendance-range"] });
      queryClient.invalidateQueries({ queryKey: ["payroll"] });
    },
  });

  const deleteHolidayMutation = useMutation({
    mutationFn: async (date: string) => {
      const response = await fetch("/api/employees/public-holidays", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.formErrors?.[0] ?? "Failed to remove public holiday");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-public-holidays"] });
      queryClient.invalidateQueries({ queryKey: ["attendance-range"] });
      queryClient.invalidateQueries({ queryKey: ["payroll"] });
    },
  });

  if (!isAdmin) return null;

  return (
    <div className="rounded-2xl border border-border bg-background p-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-muted">
          <Clock3 className="size-5 shrink-0 text-accent" />
          <span className="whitespace-nowrap text-sm font-medium">Default Shift:</span>
        </div>
        <span className="rounded-xl bg-surface-secondary px-3 py-2 text-sm font-semibold text-foreground">
          {settings.shiftStart} – {settings.shiftEnd}
        </span>
        <span className="rounded-xl bg-surface-secondary px-3 py-2 text-sm font-medium text-muted">
          {settings.breakMinutes}m unpaid break
        </span>
        <span className="rounded-xl bg-accent/10 px-3 py-2 text-sm font-semibold text-accent">
          {getRegularShiftHours(settings)}h regular / day
        </span>
        <Button
          size="sm"
          variant="outline"
          className="ml-auto h-11 shrink-0 rounded-full px-5"
          onClick={() => setOpen(true)}
        >
          <SlidersHorizontal className="mr-2 size-4" />
          Work schedule
        </Button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-2xl p-0">
          <div className="space-y-6 p-6">
            <DialogHeader className="pb-0">
              <DialogTitle>Work schedule</DialogTitle>
              <DialogDescription>
                Set the default shift and manage public holidays.
              </DialogDescription>
            </DialogHeader>

            <section className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold">Default shift</h3>
                <p className="text-xs text-muted">
                  The unpaid break is excluded from daily worked hours.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_1fr_1.2fr]">
                <div className="space-y-1.5">
                  <Label className="text-xs" htmlFor="work-shift-start">Shift start</Label>
                  <Input
                    id="work-shift-start"
                    type="time"
                    value={shiftStart}
                    onChange={(event) => setShiftStart(event.target.value)}
                    className="h-11 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs" htmlFor="work-shift-end">Shift end</Label>
                  <Input
                    id="work-shift-end"
                    type="time"
                    value={shiftEnd}
                    onChange={(event) => setShiftEnd(event.target.value)}
                    className="h-11 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs" htmlFor="work-break">Unpaid break</Label>
                  <SelectField
                    value={String(breakMinutes)}
                    onChange={(value) => setBreakMinutes(Number(value))}
                    triggerId="work-break"
                    options={[
                      { id: "30", textValue: "30 minutes", content: "30 minutes" },
                      { id: "60", textValue: "1 hour", content: "1 hour" },
                    ]}
                  />
                </div>
              </div>
              {saveMutation.isError && (
                <p className="text-sm text-danger" role="alert">{saveMutation.error.message}</p>
              )}
              <div className="flex justify-end border-b pb-5">
                <Button
                  size="sm"
                  className="h-10 rounded-xl px-4"
                  disabled={saveMutation.isPending || getRegularShiftHours({ shiftStart, shiftEnd, breakMinutes }) <= 0}
                  onClick={() => saveMutation.mutate()}
                >
                  {saveMutation.isPending ? "Saving…" : "Save schedule"}
                </Button>
              </div>
            </section>

            <section className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold">Public holidays</h3>
                <p className="text-xs text-muted">
                  Employees receive normal scheduled-day pay. Public holidays on Sundays are unpaid.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
                <div className="space-y-1.5">
                  <Label className="text-xs" htmlFor="public-holiday-date">Date</Label>
                  <Input
                    id="public-holiday-date"
                    type="date"
                    value={holidayDate}
                    onChange={(event) => setHolidayDate(event.target.value)}
                    className="h-11 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs" htmlFor="public-holiday-name">Holiday name</Label>
                  <Input
                    id="public-holiday-name"
                    value={holidayName}
                    maxLength={100}
                    onChange={(event) => setHolidayName(event.target.value)}
                    placeholder="e.g. Diwali"
                    className="h-11 rounded-xl"
                  />
                </div>
                <Button
                  size="sm"
                  className="h-11 rounded-xl px-4"
                  disabled={!holidayDate || !holidayName.trim() || saveHolidayMutation.isPending}
                  onClick={() => saveHolidayMutation.mutate()}
                >
                  {saveHolidayMutation.isPending ? "Saving…" : "Add holiday"}
                </Button>
              </div>
              {(holidaysError || saveHolidayMutation.isError || deleteHolidayMutation.isError) && (
                <p className="text-sm text-danger" role="alert">
                  {holidaysError ? "Failed to load public holidays." : saveHolidayMutation.error?.message ?? deleteHolidayMutation.error?.message}
                </p>
              )}
              {publicHolidays.length > 0 && (
                <ul className="max-h-48 divide-y overflow-y-auto rounded-xl border border-border">
                  {publicHolidays.map((holiday) => {
                    const sunday = new Date(`${holiday.date}T00:00:00.000Z`).getUTCDay() === 0;
                    return (
                      <li key={holiday.date} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                        <span>
                          <span className="font-medium">{holiday.name}</span>
                          <span className="text-muted"> · {holiday.date}{sunday ? " · Sunday (unpaid)" : ""}</span>
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={deleteHolidayMutation.isPending}
                          onClick={() => deleteHolidayMutation.mutate(holiday.date)}
                        >
                          Remove
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <DialogFooter className="border-t pt-4">
              <Button variant="outline" className="rounded-xl px-5" onClick={() => setOpen(false)}>
                Close
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AttendanceCell({
  record,
  employeeId,
  employeeName,
  date,
  isSunday,
  compact,
  locked,
  inactive,
  publicHoliday,
  editable,
  readOnlyReason,
  editing,
  schedule,
  saving,
  onEdit,
  onCancel,
  onSave,
}: {
  record: any;
  employeeId: string;
  employeeName: string;
  date: string;
  isSunday: boolean;
  compact: boolean;
  locked: boolean;
  inactive: boolean;
  publicHoliday: PublicHoliday | null;
  editable: boolean;
  readOnlyReason: string;
  editing: boolean;
  schedule: WorkScheduleSettings;
  saving: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: (record: AttendanceSaveRecord) => void;
}) {
  if (inactive) return <span className="text-xs text-muted/50">—</span>;
  if (publicHoliday) {
    const sunday = isSunday;
    return (
      <span
        className={`mx-auto flex min-h-8 w-full flex-col items-center justify-center rounded px-1 text-[10px] leading-tight ${sunday ? "text-muted" : "font-medium text-blue-700"}`}
        title={sunday ? `${publicHoliday.name} — Sunday public holidays are unpaid` : `${publicHoliday.name} — paid public holiday`}
      >
        <span>{sunday ? "Sunday · unpaid" : "Public holiday"}</span>
        {!compact && <span className="text-[9px]">{publicHoliday.name}</span>}
      </span>
    );
  }

  const regularHoursPerDay = getRegularShiftHours(schedule);
  const savedHours = record?.entryMode
    ? calculateWorkedHours(record, schedule.breakMinutes)
    : null;

  if (editing && editable && !locked && !compact) {
    return (
      <AttendanceCellEditor
        key={`${employeeId}-${date}-${record?.id ?? "new"}`}
        record={record}
        employeeId={employeeId}
        employeeName={employeeName}
        date={date}
        schedule={schedule}
        saving={saving}
        onCancel={onCancel}
        onSave={onSave}
      />
    );
  }

  let summary = "Enter";
  let hasHoursRecord = false;
  let hasOvertime = false;
  if (record?.entryMode && savedHours !== null) {
    const savedRegularHours = Number(record.regularShiftHours) > 0 ? Number(record.regularShiftHours) : regularHoursPerDay;
    hasHoursRecord = true;
    hasOvertime = savedHours > savedRegularHours;
    summary = `${formatHours(savedHours)}h`;
  } else if (record?.status === "ABSENT") {
    summary = "Absent";
  } else if (record?.status === "HOLIDAY") {
    summary = isSunday ? "Sunday" : "Holiday";
  } else if (record?.status === "HALF_DAY") {
    summary = "½ · legacy";
  } else if (record?.status === "PRESENT") {
    summary = "Present · legacy";
  }

  const readOnly = compact || locked || !editable;
  const isEmpty = !record?.entryMode && !record?.status;
  return (
    <button
      type="button"
      disabled={readOnly}
      onClick={onEdit}
      className="mx-auto flex min-h-10 w-full items-center justify-center rounded-md px-1 transition-colors disabled:cursor-not-allowed"
      title={locked ? "Salary paid — attendance locked" : compact ? "Switch to weekly view to edit attendance" : editable ? isEmpty ? "Log attendance" : "Edit attendance" : readOnlyReason}
    >
      {isEmpty && !readOnly ? (
        <span className="inline-flex min-w-20 items-center justify-center gap-1 rounded-full border border-dashed border-border px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-accent/50 hover:bg-accent/5 hover:text-accent">
          <Plus className="size-3.5" />
          Log
        </span>
      ) : hasHoursRecord ? (
        <span
          className={`inline-flex min-w-16 items-center justify-center rounded-full px-3 py-1.5 text-xs font-semibold ${
            hasOvertime
              ? "bg-amber-100 text-amber-800"
              : "bg-emerald-100 text-emerald-700"
          }`}
        >
          {summary}
        </span>
      ) : (
        <span className={`text-xs ${locked ? "text-muted" : "text-foreground"}`}>
          {locked && <LockIcon className="mr-1 inline size-3" />}
          {summary}
        </span>
      )}
    </button>
  );
}

function AttendanceCellEditor({
  record,
  employeeId,
  employeeName,
  date,
  schedule,
  saving,
  onCancel,
  onSave,
}: {
  record: any;
  employeeId: string;
  employeeName: string;
  date: string;
  schedule: WorkScheduleSettings;
  saving: boolean;
  onCancel: () => void;
  onSave: (record: AttendanceSaveRecord) => void;
}) {
  const [entryMode, setEntryMode] = useState<AttendanceEntryMode>(record?.entryMode ?? "HOURS");
  const [hours, setHours] = useState(record?.entryMode === "HOURS" ? String(record.workedHours ?? "") : "");
  const [checkIn, setCheckIn] = useState(record?.checkIn ?? schedule.shiftStart);
  const [checkOut, setCheckOut] = useState(record?.checkOut ?? schedule.shiftEnd);
  const [notes, setNotes] = useState(record?.notes ?? "");

  const workedHours = calculateWorkedHours({
    status: "PRESENT",
    entryMode,
    workedHours: entryMode === "HOURS" && hours !== "" ? Number(hours) : null,
    regularShiftHours: null,
    checkIn: entryMode === "TIME_RANGE" ? checkIn : null,
    checkOut: entryMode === "TIME_RANGE" ? checkOut : null,
  }, schedule.breakMinutes);
  const regularHours = getRegularShiftHours(schedule);
  const regular = workedHours === null ? 0 : Math.min(workedHours, regularHours);
  const overtime = workedHours === null ? 0 : Math.max(workedHours - regularHours, 0);
  const canSave = workedHours !== null;

  function save() {
    onSave({
      employeeId,
      date,
      status: "PRESENT",
      entryMode,
      ...(entryMode === "HOURS" ? { workedHours: Number(hours) } : { checkIn, checkOut }),
      notes: notes || undefined,
    });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-md p-0">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (canSave && !saving) save();
          }}
        >
          <div className="space-y-5 p-6">
            <DialogHeader className="pb-0">
              <DialogTitle>{record ? "Edit attendance" : "Log attendance"}</DialogTitle>
              <DialogDescription>
                {employeeName} · {new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-2 gap-2 rounded-xl bg-surface-secondary p-1">
              {(["HOURS", "TIME_RANGE"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setEntryMode(value)}
                  className={`h-10 rounded-lg px-3 text-sm font-medium transition-colors ${
                    entryMode === value
                      ? "bg-background text-accent shadow-sm"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  {value === "HOURS" ? "Hours" : "Start–End"}
                </button>
              ))}
            </div>

            {entryMode === "HOURS" ? (
              <label className="block space-y-2 text-sm font-medium">
                Hours worked <span className="font-normal text-muted">(excluding lunch)</span>
                <Input
                  type="number"
                  min="0"
                  max="24"
                  step="0.25"
                  value={hours}
                  onChange={(event) => setHours(event.target.value)}
                  className="h-11 rounded-xl"
                />
              </label>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-2 text-sm font-medium">
                  Start time
                  <Input
                    aria-label="Start time"
                    type="time"
                    value={checkIn}
                    onChange={(event) => setCheckIn(event.target.value)}
                    className="h-11 rounded-xl"
                  />
                </label>
                <label className="space-y-2 text-sm font-medium">
                  End time
                  <Input
                    aria-label="End time"
                    type="time"
                    value={checkOut}
                    onChange={(event) => setCheckOut(event.target.value)}
                    className="h-11 rounded-xl"
                  />
                </label>
              </div>
            )}

            <div className="rounded-xl bg-surface-secondary/70 px-4 py-3 text-sm">
              {workedHours === null
                ? <span className="text-muted">Enter time to calculate.</span>
                : workedHours === 0
                  ? <span className="text-amber-700">0 hours clears this attendance entry.</span>
                  : (
                    <span className="font-medium text-foreground">
                      {regular.toFixed(regular % 1 ? 1 : 0)}h regular
                      {overtime > 0 && ` · ${overtime.toFixed(overtime % 1 ? 1 : 0)}h overtime`}
                    </span>
                  )}
            </div>

            <Input
              aria-label="Attendance note"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Note (optional)"
              className="h-11 rounded-xl"
            />

            <DialogFooter className="flex-row gap-3 border-t pt-4">
              <Button type="button" variant="outline" className="h-10 flex-1 rounded-xl" onClick={onCancel}>
                Cancel
              </Button>
              <Button type="submit" disabled={!canSave || saving} className="h-10 flex-1 rounded-xl">
                {saving ? "Saving…" : "Save"}
              </Button>
            </DialogFooter>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AttendanceTab({ isAdmin = false }: { isAdmin?: boolean }) {
  const queryClient = useQueryClient();
  const todayYMD = toYMD(new Date());

  const [mode, setMode] = useState<"weekly" | "monthly">("weekly");
  const [weekPeriod, setWeekPeriod] = useState(currentWeekMonday());
  const [monthPeriod, setMonthPeriod] = useState(currentYearMonth());
  const [employeeSearch, setEmployeeSearch] = useState("");

  const isWeek = mode === "weekly";
  const period = isWeek ? weekPeriod : monthPeriod;

  const displayDates = useMemo(() => {
    if (isWeek) {
      const anchor = new Date(weekPeriod + "T00:00:00");
      return getWeekDates(anchor);
    } else {
      const [y, m] = monthPeriod.split("-").map(Number);
      return getMonthDates(new Date(y, m - 1, 1));
    }
  }, [isWeek, weekPeriod, monthPeriod]);

  const { data: empData, isLoading: empLoading, isError: employeesError, refetch: refetchEmployees } = useQuery({
    queryKey: ["employees", ""],
    queryFn: fetchAllEmployees,
  });
  const employees: any[] = (empData?.employees ?? []).filter((employee: any) =>
    displayDates.some((date) => isEmployedOnDate(employee.employmentPeriods ?? [], toYMD(date)))
  );
  const filteredEmployees = useMemo(() => {
    const query = employeeSearch.trim().toLowerCase();
    if (!query) return employees;
    return employees.filter((employee: any) =>
      `${employee.name ?? ""} ${employee.jobRole ?? ""}`.toLowerCase().includes(query)
    );
  }, [employees, employeeSearch]);
  const { data: savedSchedule } = useQuery<WorkScheduleSettings>({
    queryKey: ["employee-payroll-settings"],
    queryFn: async () => {
      const response = await fetch("/api/employees/payroll-settings");
      if (!response.ok) throw new Error("Failed to load work schedule");
      return response.json();
    },
  });
  const schedule = savedSchedule ?? DEFAULT_WORK_SCHEDULE;
  const {
    data: publicHolidays = [],
    isLoading: holidaysLoading,
    isError: holidaysLoadError,
    refetch: refetchHolidays,
  } = useQuery<PublicHoliday[]>({
    queryKey: ["employee-public-holidays"],
    queryFn: async () => {
      const response = await fetch("/api/employees/public-holidays");
      if (!response.ok) throw new Error("Failed to load public holidays");
      return response.json();
    },
  });
  const holidayMap = useMemo(
    () => new Map(publicHolidays.map((holiday) => [holiday.date, holiday])),
    [publicHolidays]
  );

  const startDate = toYMD(displayDates[0]);
  const endDate = toYMD(displayDates[displayDates.length - 1]);

  const {
    data: salaryPayments = [],
    isLoading: paymentsLoading,
    isError: paymentsError,
    refetch: refetchPayments,
  } = useQuery({
    queryKey: ["salary-payments", startDate, endDate],
    enabled: employees.length > 0,
    queryFn: async () => {
      const params = new URLSearchParams({ startDate, endDate });
      const response = await fetch(`/api/employees/salary/payments?${params}`);
      if (!response.ok) throw new Error("Could not load salary payments");
      return response.json();
    },
  });

  // Build a set "employeeId|YYYY-MM-DD" for every date inside a paid period
  const paidDateKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const payment of salaryPayments as any[]) {
      const start = payment.periodStart as string;
      const end = payment.periodEnd as string;
      const empId = payment.employeeId as string;
      // iterate each date in the paid range
      const cur = new Date(start + "T00:00:00");
      const last = new Date(end + "T00:00:00");
      while (cur <= last) {
        keys.add(`${empId}|${cur.toISOString().slice(0, 10)}`);
        cur.setDate(cur.getDate() + 1);
      }
    }
    return keys;
  }, [salaryPayments]);

  function isLocked(empId: string, ymd: string): boolean {
    return paidDateKeys.has(`${empId}|${ymd}`);
  }

  const {
    data: attendanceData = [],
    isLoading: attLoading,
    isError: attendanceError,
    refetch: refetchAttendance,
  } = useQuery({
    queryKey: ["attendance-range", startDate, endDate],
    enabled: employees.length > 0,
    queryFn: async () => {
      const params = new URLSearchParams({ startDate, endDate });
      const response = await fetch(`/api/employees/attendance/bulk?${params}`);
      if (!response.ok) throw new Error("Could not load attendance");
      return response.json();
    },
  });

  const recMap = useMemo(() => {
    const m: Record<string, any> = {};
    for (const r of attendanceData) m[`${r.employeeId}|${r.date}`] = r;
    return m;
  }, [attendanceData]);

  const [editingCell, setEditingCell] = useState<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: async (record: AttendanceSaveRecord) => {
      const res = await fetch("/api/employees/attendance/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ records: [record] }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error?.formErrors?.[0] ?? "Failed to save attendance");
    },
    onSuccess: () => {
      setEditingCell(null);
      queryClient.invalidateQueries({ queryKey: ["attendance-range"] });
      queryClient.invalidateQueries({ queryKey: ["payroll"] });
    },
  });

  const isLoading = empLoading || attLoading || paymentsLoading || holidaysLoading;
  const hasTableError = employeesError || attendanceError || paymentsError || holidaysLoadError;
  const tableRows = isLoading || hasTableError ? [] : filteredEmployees;
  const canEditAttendance = isAdmin && !attendanceError && !paymentsError && !paymentsLoading && !holidaysLoadError;
  const editDisabledReason = paymentsLoading
    ? "Checking paid periods"
    : paymentsError
      ? "Cannot edit until salary payments load"
      : holidaysLoadError
        ? "Cannot edit until public holidays load"
        : attendanceError
          ? "Cannot edit until attendance loads"
          : "Only admins can edit attendance";

  return (
    <div className="space-y-4">

      {/* ── Toolbar ── */}
      <PeriodNavigator
        mode={mode}
        weekPeriod={weekPeriod}
        monthPeriod={monthPeriod}
        onModeChange={setMode}
        onWeekChange={setWeekPeriod}
        onMonthChange={setMonthPeriod}
      />

      <div className="relative w-full">
        <Search className="pointer-events-none absolute left-4 top-1/2 z-10 size-5 -translate-y-1/2 text-muted" />
        <Input
          aria-label="Search employee or role"
          placeholder="Search employee or role..."
          value={employeeSearch}
          onChange={(event) => setEmployeeSearch(event.target.value)}
          className="h-14 w-full rounded-2xl border border-border bg-background pl-12 shadow-sm"
        />
      </div>

      <WorkScheduleSettingsPanel isAdmin={isAdmin} />

      {mode === "monthly" && <p className="text-xs text-muted">Month view is a summary. Switch to weekly view to enter or edit hours.</p>}

      {/* ── Grid ── */}
      <DataTable
        ariaLabel="Employee attendance"
        rows={tableRows}
        getRowKey={(employee) => employee.id}
        tableClassName="w-full border-collapse text-sm"
        scrollClassName="overflow-x-auto"
        rowClassName={(_employee, index) =>
          `border-b last:border-b-0 ${index % 2 === 0 ? "bg-background" : "bg-surface-secondary/20"}`
        }
        renderEmptyState={() => {
          if (isLoading) {
            return (
              <div className="py-10 text-center text-muted text-sm animate-pulse">
                Loading attendance…
              </div>
            );
          }

          if (hasTableError) {
            return (
              <div className="flex flex-col items-center gap-3 py-10 text-center" role="alert">
                {employeesError && (
                  <div>
                    <p className="text-sm text-danger">Could not load employees for attendance.</p>
                    <Button size="sm" variant="outline" onClick={() => refetchEmployees()}>Retry</Button>
                  </div>
                )}
                {attendanceError && (
                  <div>
                    <p className="text-sm text-danger">Could not load attendance.</p>
                    <Button size="sm" variant="outline" onClick={() => refetchAttendance()}>Retry</Button>
                  </div>
                )}
                {paymentsError && (
                  <div>
                    <p className="text-sm text-danger">Could not load salary payments, so paid attendance dates cannot be verified.</p>
                    <Button size="sm" variant="outline" onClick={() => refetchPayments()}>Retry</Button>
                  </div>
                )}
                {holidaysLoadError && (
                  <div>
                    <p className="text-sm text-danger">Could not load public holidays. Attendance on a configured holiday will be rejected until this is resolved.</p>
                    <Button size="sm" variant="outline" onClick={() => refetchHolidays()}>Retry</Button>
                  </div>
                )}
              </div>
            );
          }

          return (
            <div className="py-10 text-center text-muted text-sm">
              {employeeSearch.trim()
                ? `No employees found for "${employeeSearch.trim()}".`
                : "No active employees found."}
            </div>
          );
        }}
        columns={[
            {
              id: "employee",
              header: "Employee",
              isRowHeader: true,
              headerClassName: "sticky left-0 z-10 border-r bg-surface-secondary/40 px-3 py-2 text-left",
              headerStyle: { minWidth: mode === "weekly" ? "9rem" : "7rem" },
              cellClassName: "sticky left-0 z-10 border-r px-3 py-2",
              cellStyle: { minWidth: mode === "weekly" ? "9rem" : "7rem" },
              renderCell: (employee: any) => (
                <>
                  <Link
                    href={`/dashboard/employees/${employee.id}`}
                    className="block truncate font-medium transition-colors hover:text-accent"
                    style={{ maxWidth: mode === "weekly" ? "8rem" : "6.5rem" }}
                  >
                    {employee.name}
                  </Link>
                  <p className="max-w-[8rem] truncate text-[10px] text-muted">{employee.jobRole}</p>
                </>
              ),
            },
            ...displayDates.map((date): DataTableColumn<any> => {
              const ymd = toYMD(date);
              const isToday = ymd === todayYMD;
              const isSunday = date.getDay() === 0;
              return {
                id: ymd,
                header: (
                  <>
                    <div className="text-[10px]">{date.toLocaleDateString("en-IN", { weekday: "short" })}</div>
                    <div className={mode === "weekly" ? `text-xs ${isToday ? "font-bold" : "font-normal"}` : `text-[10px] ${isToday ? "font-bold" : "font-normal"}`}>
                      {date.getDate()}
                    </div>
                  </>
                ),
                headerClassName: `border-r py-2 text-center font-medium ${isToday ? "bg-accent/5 text-accent" : isSunday ? "bg-blue-50/50 text-blue-600" : "text-muted"}`,
                headerStyle: {
                  minWidth: mode === "weekly" ? "7rem" : "2.2rem",
                  padding: mode === "weekly" ? "0.5rem 0.25rem" : "0.5rem 0.1rem",
                },
                cellClassName: (employee) => {
                  const locked = isLocked(employee.id, ymd);
                  const employed = isEmployedOnDate(employee.employmentPeriods ?? [], ymd);
                  return `border-r text-center ${!employed ? "bg-surface-secondary/40" : locked ? "bg-surface-secondary/60" : isToday ? "bg-accent/5" : isSunday ? "bg-blue-50/30" : ""}`;
                },
                cellStyle: {
                  padding: mode === "weekly" ? "0.375rem 0.25rem" : "0.25rem 0.1rem",
                  minWidth: mode === "weekly" ? "10rem" : "2.2rem",
                },
                renderCell: (employee: any) => {
                  const locked = isLocked(employee.id, ymd);
                  const employed = isEmployedOnDate(employee.employmentPeriods ?? [], ymd);
                  const cellKey = `${employee.id}|${ymd}`;
                  return (
                    <AttendanceCell
                      record={recMap[cellKey]}
                      employeeId={employee.id}
                      employeeName={employee.name}
                      date={ymd}
                      isSunday={isSunday}
                      compact={mode === "monthly"}
                      locked={locked}
                      inactive={!employed}
                      publicHoliday={holidayMap.get(ymd) ?? null}
                      editable={canEditAttendance}
                      readOnlyReason={editDisabledReason}
                      editing={editingCell === cellKey}
                      schedule={schedule}
                      saving={saveMutation.isPending}
                      onEdit={() => setEditingCell(cellKey)}
                      onCancel={() => setEditingCell(null)}
                      onSave={(entry) => saveMutation.mutate(entry)}
                    />
                  );
                },
              };
            }),
        ]}
      />

      {/* ── Legend ── */}
      {saveMutation.isError && <p className="text-xs text-danger">{saveMutation.error.message}</p>}
      <div className="flex flex-wrap gap-3 text-xs text-muted items-center">
        <span className="font-medium text-foreground">{mode === "weekly" ? "Select a day to enter hours:" : "Recorded hours and day status"}</span>
        <span>Worked hours exclude unpaid break</span>
        <span>OT is paid at the normal hourly rate</span>
        <span className="flex items-center gap-1 border-l pl-3">
          <LockIcon className="h-3 w-3" />
          Salary paid — locked
        </span>
      </div>
    </div>
  );
}