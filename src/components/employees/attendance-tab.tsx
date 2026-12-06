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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LockIcon, Plus, Search } from "lucide-react";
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
import type { PublicHoliday } from "./work-schedule-settings";
import { isEmployedOnDate } from "@/lib/employee-employment";
import {
  AttendanceEntryMode,
  AttendanceHoursRecord,
  calculateWorkedHours,
  DEFAULT_WORK_SCHEDULE,
  getRegularShiftHours,
  WorkScheduleSettings,
} from "@/lib/employee-hours";
import { SearchInput } from "../ui/searchInput";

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

function formatHours(hours: number): string {
  return Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
}

function endTimeForWorkedHours(startTime: string, hours: number, breakMinutes: number): string | null {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) || !Number.isFinite(hours) || hours < 0) return null;

  const [startHour, startMinute] = startTime.split(":").map(Number);
  const endMinutes = startHour * 60 + startMinute + Math.round(hours * 60) + breakMinutes;
  if (!Number.isFinite(endMinutes) || endMinutes >= 24 * 60) return null;

  return `${String(Math.floor(endMinutes / 60)).padStart(2, "0")}:${String(endMinutes % 60).padStart(2, "0")}`;
}

function workedHoursForTimeRange(startTime: string, endTime: string, breakMinutes: number): number | null {
  return calculateWorkedHours({
    status: "PRESENT",
    entryMode: "TIME_RANGE",
    workedHours: null,
    regularShiftHours: null,
    checkIn: startTime,
    checkOut: endTime,
  }, breakMinutes);
}

function formatHoursInput(hours: number): string {
  return String(Math.round(hours * 100) / 100);
}

function AttendanceCell({
  record,
  employeeName,
  employeeId,
  date,
  isSunday,
  compact,
  locked,
  inactive,
  publicHoliday,
  editable,
  readOnlyReason,
  schedule,
  editing,
  onEditingChange,
  saving,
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
  schedule: WorkScheduleSettings;
  editing: boolean;
  onEditingChange: (open: boolean) => void;
  saving: boolean;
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
    <Popover open={editing} onOpenChange={onEditingChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={readOnly}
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
              className={`inline-flex min-w-16 items-center justify-center rounded-full px-3 py-1.5 text-xs font-semibold ${hasOvertime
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
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={4}
        className="max-h-[85vh] w-56 min-w-0 max-w-[calc(100vw-0.5rem)] overflow-y-auto border border-border bg-background p-0 shadow-lg"
      >
        {editing && (
          <AttendanceCellEditor
            key={record?.id ?? "new"}
            record={record}
            employeeId={employeeId}
            employeeName={employeeName}
            date={date}
            schedule={schedule}
            saving={saving}
            onCancel={() => onEditingChange(false)}
            onSave={onSave}
          />
        )}
      </PopoverContent>
    </Popover>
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
  const initialCheckIn = record?.checkIn ?? schedule.shiftStart;
  const initialCheckOut = record?.checkOut ?? (
    record?.entryMode === "HOURS" && record.workedHours !== null && record.workedHours !== undefined
      ? endTimeForWorkedHours(initialCheckIn, Number(record.workedHours), schedule.breakMinutes) ?? schedule.shiftEnd
      : schedule.shiftEnd
  );
  const initialHours = record?.entryMode === "HOURS" && record.workedHours !== null && record.workedHours !== undefined
    ? Number(record.workedHours)
    : record?.entryMode === "TIME_RANGE" && record.workedHours !== null && record.workedHours !== undefined
      ? Number(record.workedHours)
      : workedHoursForTimeRange(initialCheckIn, initialCheckOut, schedule.breakMinutes);
  const [hours, setHours] = useState(initialHours === null ? "" : formatHoursInput(initialHours));
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [notes, setNotes] = useState(record?.notes ?? "");

  const timeOptions = useMemo(() => {
    const times = new Set<string>();
    for (let minutes = 0; minutes < 24 * 60; minutes += 15) {
      times.add(`${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`);
    }
    if (checkIn) times.add(checkIn);
    if (checkOut) times.add(checkOut);

    return Array.from(times).sort().map((time) => {
      const [hour, minute] = time.split(":").map(Number);
      const displayTime = new Date(2000, 0, 1, hour, minute).toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit",
      });
      return { id: time, textValue: displayTime, content: displayTime };
    });
  }, [checkIn, checkOut]);

  const workedHours = workedHoursForTimeRange(checkIn, checkOut, schedule.breakMinutes);
  const regularHours = getRegularShiftHours(schedule);
  const regular = workedHours === null ? 0 : Math.min(workedHours, regularHours);
  const overtime = workedHours === null ? 0 : Math.max(workedHours - regularHours, 0);
  const canSave = workedHours !== null && checkIn !== "" && checkOut > checkIn;

  function handleHoursChange(value: string) {
    setHours(value);
    if (value === "") {
      setCheckOut("");
      return;
    }

    const nextEndTime = endTimeForWorkedHours(checkIn, Number(value), schedule.breakMinutes);
    setCheckOut(nextEndTime ?? "");
  }

  function handleStartTimeChange(value: string) {
    setCheckIn(value);
    if (hours !== "") {
      const nextEndTime = endTimeForWorkedHours(value, Number(hours), schedule.breakMinutes);
      setCheckOut(nextEndTime ?? "");
    }
  }

  function handleEndTimeChange(value: string) {
    setCheckOut(value);
    const nextHours = workedHoursForTimeRange(checkIn, value, schedule.breakMinutes);
    setHours(nextHours === null ? "" : formatHoursInput(nextHours));
  }

  function save() {
    const isZeroHours = workedHours === 0;
    onSave({
      employeeId,
      date,
      status: "PRESENT",
      entryMode: isZeroHours ? "HOURS" : "TIME_RANGE",
      ...(isZeroHours ? { workedHours: 0 } : { checkIn, checkOut }),
      notes: notes || undefined,
    });
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (canSave && !saving) save();
      }}
    >
      <div className="space-y-1.5 p-1.5">
        <header>
          <h2 className="text-sm font-semibold leading-5">{record ? "Edit attendance" : "Log attendance"}</h2>
          <p className="truncate text-[11px] text-muted">
            {employeeName} · {new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
              weekday: "short",
              day: "numeric",
              month: "short",
            })}
          </p>
        </header>

        <label className="block space-y-1 text-xs font-medium leading-4" htmlFor="attendance-hours-worked">
          Hours worked <span className="font-normal text-muted">(excluding lunch)</span>
          <Input
            id="attendance-hours-worked"
            type="number"
            min="0"
            max="24"
            step="0.25"
            value={hours}
            onChange={(event) => handleHoursChange(event.target.value)}
            className="h-8 rounded-md px-2 py-1 text-sm"
          />
        </label>

        <div className="grid grid-cols-2 gap-1">
          <SelectField
            size="compact"
            label="Start time"
            labelClassName="text-xs"
            triggerId="attendance-start-time"
            value={checkIn}
            onChange={handleStartTimeChange}
            options={timeOptions}
          />
          <SelectField
            size="compact"
            label="End time"
            labelClassName="text-xs"
            triggerId="attendance-end-time"
            value={checkOut}
            onChange={handleEndTimeChange}
            options={timeOptions.filter((option) => option.id > checkIn)}
          />
        </div>

        <div className="text-[11px] leading-4 text-muted">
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
          className="h-8 rounded-md px-2 py-1 text-sm"
        />

        <div className="flex flex-row gap-2 border-t pt-2">
          <Button type="button" size="sm" variant="outline" className="h-8 flex-1 rounded-md" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={!canSave || saving} className="h-8 flex-1 rounded-md">
            {saving ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>
    </form>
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

  const [editingCell, setEditingCell] = useState<{
    employeeId: string;
    employeeName: string;
    date: string;
  } | null>(null);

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
    <div className="min-w-0 space-y-4">

      {/* ── Toolbar ── */}
      <PeriodNavigator
        mode={mode}
        weekPeriod={weekPeriod}
        monthPeriod={monthPeriod}
        onModeChange={setMode}
        onWeekChange={setWeekPeriod}
        onMonthChange={setMonthPeriod}
      />


      <SearchInput
        value={employeeSearch}
        onChange={(value) => setEmployeeSearch(value)}
        placeholder="Search employee or role..."
      />

      {mode === "monthly" && <p className="text-xs text-muted">Month view is a summary. Switch to weekly view to enter or edit hours.</p>}

      {/* ── Grid ── */}
      <DataTable
        ariaLabel="Employee attendance"
        rows={tableRows}
        getRowKey={(employee) => employee.id}
        tableClassName="w-full border-collapse text-sm"
        scrollClassName="w-full min-w-0 max-w-full overflow-x-auto"
        rowClassName={(_employee, index) =>
          `border-b last:border-b-0 ${index % 2 === 0 ? "bg-background" : "bg-surface-secondary/20"}`
        }
        renderEmptyState={() => {
          if (isLoading) {
            return (
              <div
                className="space-y-2 py-4"
                role="status"
                aria-label="Loading attendance"
              >
                <span className="sr-only">Loading attendance…</span>
                {[1, 2, 3, 4].map((row) => (
                  <div
                    key={row}
                    aria-hidden="true"
                    className="h-10 skeleton-shimmer rounded-lg bg-surface-secondary"
                  />
                ))}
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
                    schedule={schedule}
                    editing={editingCell?.employeeId === employee.id && editingCell?.date === ymd}
                    onEditingChange={(open) => {
                      if (open) {
                        setEditingCell({
                          employeeId: employee.id,
                          employeeName: employee.name,
                          date: ymd,
                        });
                      } else {
                        setEditingCell((current) =>
                          current?.employeeId === employee.id && current?.date === ymd ? null : current
                        );
                      }
                    }}
                    saving={saveMutation.isPending}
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