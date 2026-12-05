"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Time } from "@internationalized/date";
import { Description, Label, TimeField } from "@heroui/react";
import { CalendarDays } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/ui/select-field";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "@/hooks/use-toast";
import {
  DEFAULT_WORK_SCHEDULE,
  getRegularShiftHours,
  type WorkScheduleSettings,
} from "@/lib/employee-hours";

export type PublicHoliday = {
  date: string;
  name: string;
};

function parseShiftTime(value: string): Time | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return null;
  return new Time(Number(match[1]), Number(match[2]));
}

function formatShiftTime(value: Time | null): string {
  if (!value) return "";
  return `${String(value.hour).padStart(2, "0")}:${String(value.minute).padStart(2, "0")}`;
}

export function WorkScheduleSettingsPanel() {
  const queryClient = useQueryClient();
  const [holidayDate, setHolidayDate] = useState("");
  const [holidayDateOpen, setHolidayDateOpen] = useState(false);
  const [holidayName, setHolidayName] = useState("");
  const {
    data: savedSettings,
    isError: settingsError,
    error: settingsLoadError,
  } = useQuery<WorkScheduleSettings>({
    queryKey: ["employee-payroll-settings"],
    queryFn: async () => {
      const response = await fetch("/api/employees/payroll-settings");
      if (!response.ok) throw new Error("Failed to load work schedule");
      return response.json();
    },
  });
  const settings = savedSettings ?? DEFAULT_WORK_SCHEDULE;
  const {
    data: publicHolidays = [],
    isError: holidaysError,
    error: holidaysLoadError,
  } = useQuery<PublicHoliday[]>({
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
    if (settingsError) {
      toast({
        variant: "destructive",
        title: "Failed to load work schedule",
        description: settingsLoadError.message,
      });
    }
  }, [settingsError, settingsLoadError]);

  useEffect(() => {
    if (holidaysError) {
      toast({
        variant: "destructive",
        title: "Failed to load public holidays",
        description: holidaysLoadError.message,
      });
    }
  }, [holidaysError, holidaysLoadError]);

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
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Failed to save work schedule",
        description: error.message,
      });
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
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Failed to save public holiday",
        description: error.message,
      });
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
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Failed to remove public holiday",
        description: error.message,
      });
    },
  });

  const selectedHolidayDate = holidayDate
    ? new Date(`${holidayDate}T00:00:00`)
    : undefined;

  return (
    <Card className="bg-surface">
      <CardContent className="space-y-8 p-5 sm:p-6">
        <section className="space-y-4">
          <div>
            <h2 className="text-base font-semibold">Default shift</h2>
            <p className="text-sm text-muted">
              The unpaid break is excluded from daily worked hours.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_1.2fr]">
            <TimeField
              className="w-full"
              name="work-shift-start"
              hourCycle={24}
              granularity="minute"
              value={parseShiftTime(shiftStart)}
              onChange={(value) => setShiftStart(formatShiftTime(value))}
            >
              <Label>Shift start</Label>
              <TimeField.Group variant="secondary" fullWidth>
                <TimeField.Input>
                  {(segment) => <TimeField.Segment segment={segment} />}
                </TimeField.Input>
              </TimeField.Group>
              <Description className="text-xs text-muted">Enter the shift start time</Description>
            </TimeField>
            <TimeField
              className="w-full"
              name="work-shift-end"
              hourCycle={24}
              granularity="minute"
              value={parseShiftTime(shiftEnd)}
              onChange={(value) => setShiftEnd(formatShiftTime(value))}
            >
              <Label>Shift end</Label>
              <TimeField.Group variant="secondary" fullWidth>
                <TimeField.Input>
                  {(segment) => <TimeField.Segment segment={segment} />}
                </TimeField.Input>
              </TimeField.Group>
              <Description className="text-xs text-muted">Enter the shift end time</Description>
            </TimeField>
            <div className="space-y-1.5">
              <Label className="text-xs" htmlFor="work-break">Unpaid break</Label>
              <SelectField
                variant="secondary"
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
            <h2 className="text-base font-semibold">Public holidays</h2>
            <p className="text-sm text-muted">
              Employees receive normal scheduled-day pay. Public holidays on Sundays are unpaid.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
            <div className="space-y-1.5">
              <Label className="text-xs" htmlFor="public-holiday-date">Date</Label>
              <Popover open={holidayDateOpen} onOpenChange={setHolidayDateOpen}>
                <PopoverTrigger asChild>
                  <Button
                    id="public-holiday-date"
                    type="button"
                    variant="outline"
                    aria-label="Choose public holiday date"
                    className="w-full flex justify-start gap-2 text-left font-normal"
                  >
                    <CalendarDays className="size-4 text-muted" />
                    {selectedHolidayDate
                      ? selectedHolidayDate.toLocaleDateString()
                      : "Choose a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-auto border border-border bg-background p-2 shadow-lg">
                  <Calendar
                    mode="single"
                    selected={selectedHolidayDate}
                    defaultMonth={selectedHolidayDate}
                    onSelect={(date) => {
                      if (!date) return;
                      setHolidayDate(
                        `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
                      );
                      setHolidayDateOpen(false);
                    }}
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs" htmlFor="public-holiday-name">Holiday name</Label>
              <Input
                variant="secondary"
                id="public-holiday-name"
                value={holidayName}
                maxLength={100}
                onChange={(event) => setHolidayName(event.target.value)}
                placeholder="e.g. Diwali"
              />
            </div>
            <div className="flex justify-end">
              <Button
                size="sm"
                className="h-11 rounded-xl px-4"
                disabled={!holidayDate || !holidayName.trim() || saveHolidayMutation.isPending}
                onClick={() => saveHolidayMutation.mutate()}
              >
                {saveHolidayMutation.isPending ? "Saving…" : "Add holiday"}
              </Button></div>
          </div>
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
      </CardContent>
    </Card>
  );
}
