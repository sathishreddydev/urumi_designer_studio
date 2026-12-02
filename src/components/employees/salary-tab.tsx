"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ListBox, Select } from "@heroui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    AlertCircle,
    CheckCircle2
} from "lucide-react";
import Link from "next/link";
import React, { useState } from "react";
import { PaymentConfirmDialog } from "./advances-tab";
import {
    currentWeekMonday,
    currentYearMonth,
} from "./utils";
import { PeriodNavigator } from "./period-navigator";

export function SalaryTab() {
    const queryClient = useQueryClient();

    // Unified period mode — monthly uses YYYY-MM, weekly uses YYYY-MM-DD (monday)
    const [viewMode, setViewMode] = useState<"monthly" | "weekly">("weekly");
    const [monthPeriod, setMonthPeriod] = useState(currentYearMonth());
    const [weekPeriod, setWeekPeriod] = useState(currentWeekMonday());

    const period = viewMode === "monthly" ? monthPeriod : weekPeriod;
    const isWeek = viewMode === "weekly";

    // Per-card payment method state
    const [methods, setMethods] = useState<Record<string, string>>({});
    const [notes, setNotes] = useState<Record<string, string>>({});
    const [showBreakdown, setShowBreakdown] = useState<Record<string, boolean>>({});

    // Payment confirmation dialog state
    const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
    const [selectedPayroll, setSelectedPayroll] = useState<any>(null);

    function getMethod(id: string) { return methods[id] ?? "CASH"; }
    function getNote(id: string) { return notes[id] ?? ""; }

    const { data: payrollData, isLoading, isError: payrollError, refetch: refetchPayroll } = useQuery({
        queryKey: ["payroll", period],
        queryFn: async () => {
            const res = await fetch(`/api/employees/salary/payroll?period=${period}`);
            if (!res.ok) throw new Error("Could not load payroll");
            return res.json();
        },
    });

    // All employees shown in both views — per-day rate handles the difference:
    // Weekly: weeklyAmount ÷ 6 per day | Monthly: monthlyAmount ÷ workingDays per day
    const payroll: any[] = payrollData?.payroll ?? [];

    // Fetch employee advances for those with outstanding
    const {
        data: allAdvancesData,
        isLoading: advancesLoading,
        isError: advancesError,
    } = useQuery({
        queryKey: ["all-advances-for-salary", period],
        enabled: payroll.length > 0,
        queryFn: async () => {
            const employeesWithAdvances = payroll.filter((p: any) => p.calculation.outstandingAdvances > 0);
            if (employeesWithAdvances.length === 0) return {};
            const employeeIds = employeesWithAdvances.map((p: any) => p.employee.id);
            const params = new URLSearchParams({ employeeIds: employeeIds.join(",") });
            const response = await fetch(`/api/employees/advances?${params}`);
            if (!response.ok) throw new Error("Failed to load advances");
            const advances = await response.json();
            const map: Record<string, any[]> = {};
            for (const employeeId of employeeIds) {
                map[employeeId] = advances
                    .filter((advance: any) => advance.employeeId === employeeId && advance.status !== "RECOVERED")
                    .sort((a: any, b: any) => new Date(a.issuedAt).getTime() - new Date(b.issuedAt).getTime());
            }
            return map;
        },
    });

    const allAdvances = allAdvancesData ?? {};

    const saveMutation = useMutation({
        mutationFn: async ({
            employeeId,
            periodStart,
            periodEnd,
            grossAmount,
            netAmount,
            method,
            note,
            advanceDeduction,
            advancesToRecover,
        }: {
            employeeId: string;
            periodStart: string;
            periodEnd: string;
            grossAmount: number;
            netAmount: number;
            method: string;
            note: string;
            advanceDeduction: number;
            advancesToRecover: { advanceId: string; amount: number }[];
        }) => {
            const res = await fetch(`/api/employees/${employeeId}/salary`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    periodStart,
                    periodEnd,
                    grossAmount,
                    deductions: 0,
                    netAmount,
                    method,
                    notes: note || undefined,
                    advanceDeduction,
                    advancesToRecover: advancesToRecover.length > 0 ? advancesToRecover : undefined,
                }),
            });
            if (!res.ok) {
                const result = await res.json();
                const message = typeof result.error === "string"
                    ? result.error
                    : "Failed to record salary payment";
                throw new Error(message);
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["payroll", period] });
            queryClient.invalidateQueries({ queryKey: ["all-advances-for-salary"] });
            queryClient.invalidateQueries({ queryKey: ["all-advances"] });
            setPaymentDialogOpen(false);
            setSelectedPayroll(null);
        },
    });

    const unpaidCount = payroll.filter((p: any) => !p.paidThisPeriod).length;

    // Salary totals for the selected period
    const totalToPay = payroll.reduce((sum: number, p: any) =>
        sum + (p.paidThisPeriod ? Number(p.paidThisPeriod.netAmount) : p.calculation.netPayable), 0);
    const totalPaid = payroll.reduce((sum: number, p: any) =>
        sum + (p.paidThisPeriod ? Number(p.paidThisPeriod.netAmount) : 0), 0);
    const totalPending = payroll.reduce((sum: number, p: any) =>
        sum + (p.paidThisPeriod ? 0 : p.calculation.netPayable), 0);

    return (
        <div className="space-y-4">

            {/* ── Period selector ── */}
            <PeriodNavigator
                mode={viewMode}
                weekPeriod={weekPeriod}
                monthPeriod={monthPeriod}
                onModeChange={setViewMode}
                onWeekChange={setWeekPeriod}
                onMonthChange={setMonthPeriod}
            />

            {/* ── Salary totals ── */}
            {!isLoading && payroll.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-lg border bg-surface px-3 py-2">
                        <p className="text-[10px] uppercase tracking-wide text-muted">Total Salary</p>
                        <p className="text-base font-bold">₹{totalToPay.toLocaleString("en-IN")}</p>
                    </div>
                    <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-2">
                        <p className="text-[10px] uppercase tracking-wide text-green-700">Paid</p>
                        <p className="text-base font-bold text-green-700">₹{totalPaid.toLocaleString("en-IN")}</p>
                    </div>
                    <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
                        <p className="text-[10px] uppercase tracking-wide text-amber-700">Pending</p>
                        <p className="text-base font-bold text-amber-700">₹{totalPending.toLocaleString("en-IN")}</p>
                    </div>
                </div>
            )}


            {!isLoading && !isWeek && (
                <p className="text-xs text-muted">
                    Monthly view shows only monthly-cycle employees. Weekly employees are paid via the Weekly view.
                </p>
            )}
            {advancesError && (
                <p className="flex items-center gap-1 text-xs text-danger" role="alert">
                    <AlertCircle className="h-3 w-3" />
                    Could not load advance balances. Retry before recording a salary payment.
                    <button className="underline" onClick={() => queryClient.invalidateQueries({ queryKey: ["all-advances-for-salary"] })}>Retry</button>
                </p>
            )}
            {payrollError && (
                <p className="flex items-center gap-1 text-xs text-danger" role="alert">
                    <AlertCircle className="h-3 w-3" />
                    Could not load payroll. <button className="underline" onClick={() => refetchPayroll()}>Retry</button>
                </p>
            )}
            {saveMutation.isError && (
                <p className="text-xs text-danger" role="alert">{saveMutation.error.message}</p>
            )}

            {/* ── Payroll cards ── */}
            {isLoading ? (
                <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                        <Card key={i} className="animate-pulse"><CardContent className="h-20 pt-4" /></Card>
                    ))}
                </div>
            ) : payrollError ? (
                <Card><CardContent className="py-12 text-center text-sm text-danger">Payroll could not be loaded.</CardContent></Card>
            ) : payroll.length === 0 ? (
                <Card><CardContent className="py-12 text-center text-muted">No active employees found.</CardContent></Card>
            ) : (
                <div className="space-y-3">
                    {payroll.map((row: any) => {
                        const { employee: emp, attendance, calculation, paidThisPeriod, period: pd } = row;
                        const isPaid = !!paidThisPeriod;
                        const hasUnmarked = attendance.unmarkedWorkingDays > 0;
                        const isBreakdownOpen = showBreakdown[emp.id];

                        return (
                            <Card key={emp.id} className={isPaid ? "opacity-70" : hasUnmarked ? "border-amber-200" : ""}>
                                <CardContent className="pt-3 pb-3 space-y-2">

                                    {/* ── Top row: name + badges + net pay ── */}
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <Link href={`/dashboard/employees/${emp.id}`}
                                                    className="font-semibold hover:text-accent transition-colors">
                                                    {emp.name}
                                                </Link>
                                                <Badge className={emp.payCycle === "WEEKLY" ? "bg-blue-100 text-blue-700" : "bg-green-100 text-green-700"}>
                                                    {emp.payCycle}
                                                </Badge>
                                                {isPaid && (
                                                    <Badge className="bg-green-100 text-green-700">
                                                        <CheckCircle2 className="h-3 w-3 mr-1" />Paid
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="text-xs text-muted mt-0.5">{emp.jobRole}</p>
                                        </div>

                                        {/* Net pay — prominent */}
                                        <div className="text-right shrink-0">
                                            <p className="text-lg font-bold leading-none">
                                                ₹{isPaid
                                                    ? Number(paidThisPeriod.netAmount).toLocaleString("en-IN")
                                                    : calculation.netPayable.toLocaleString("en-IN")}
                                            </p>
                                            <p className="text-[10px] text-muted mt-0.5">
                                                {isPaid ? "paid" : "net payable"}
                                            </p>
                                        </div>
                                    </div>

                                    {/* ── Hours summary row ── */}
                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                                        <span className="text-green-700 font-medium">{calculation.regularHours} regular h</span>
                                        <span className="text-amber-700 font-medium">{calculation.overtimeHours} OT h</span>
                                        {attendance.absent > 0 && <span className="text-red-500 font-medium">{attendance.absent} absent</span>}
                                        {attendance.publicHoliday > 0 && <span className="text-blue-700 font-medium">{attendance.publicHoliday} paid public holidays</span>}
                                        {calculation.legacyEarnings > 0 && <span className="text-muted">₹{calculation.legacyEarnings} legacy attendance</span>}
                                        {hasUnmarked && !isPaid && (
                                            <span className="text-amber-600 font-medium">⚠ {attendance.unmarkedWorkingDays} unmarked</span>
                                        )}
                                        {calculation.outstandingAdvances > 0 && (
                                            <span className="text-orange-600 font-medium">
                                                advance −₹{calculation.outstandingAdvances.toLocaleString("en-IN")}
                                                {calculation.totalAdvances > calculation.outstandingAdvances && (
                                                    <span className="text-green-600 ml-1">
                                                        (₹{(calculation.totalAdvances - calculation.outstandingAdvances).toLocaleString("en-IN")} recovered)
                                                    </span>
                                                )}
                                            </span>
                                        )}
                                        {/* Breakdown toggle */}
                                        <button
                                            onClick={() => setShowBreakdown((prev: Record<string, boolean>) => ({ ...prev, [emp.id]: !isBreakdownOpen }))}
                                            className="text-accent/70 hover:text-accent text-[10px] underline"
                                        >
                                            {isBreakdownOpen ? "hide" : "how?"}
                                        </button>
                                    </div>

                                    {/* ── Breakdown (collapsible) ── */}
                                    {isBreakdownOpen && (
                                        <div className="rounded-md bg-surface-secondary/50 px-3 py-2 text-xs space-y-0.5 text-muted">
                                            <p>Regular: {calculation.regularHours} h × ₹{calculation.hourlyRate}/h = <span className="font-medium text-foreground">₹{calculation.regularEarnings.toLocaleString("en-IN")}</span></p>
                                            <p>OT: {calculation.overtimeHours} h × ₹{calculation.hourlyRate}/h = <span className="font-medium text-foreground">₹{calculation.overtimeEarnings.toLocaleString("en-IN")}</span></p>
                                            {calculation.publicHolidayEarnings > 0 && <p>{attendance.publicHoliday} paid public holidays = <span className="font-medium text-foreground">₹{calculation.publicHolidayEarnings.toLocaleString("en-IN")}</span></p>}
                                            {calculation.legacyEarnings > 0 && <p>Legacy attendance earnings = <span className="font-medium text-foreground">₹{calculation.legacyEarnings.toLocaleString("en-IN")}</span></p>}
                                            <p>Gross earnings = <span className="font-semibold text-foreground">₹{calculation.grossEarned.toLocaleString("en-IN")}</span></p>
                                            {calculation.outstandingAdvances > 0 && (
                                                <p>− ₹{calculation.outstandingAdvances.toLocaleString()} advance = <span className="font-semibold text-foreground">₹{calculation.netPayable.toLocaleString()}</span></p>
                                            )}
                                        </div>
                                    )}

                                    {/* ── Payment row (only if not paid) ── */}
                                    {!isPaid && (
                                        <div className="flex items-center gap-2 pt-1 border-t">
                                            <Select
                                                selectedKey={getMethod(emp.id)}
                                                onSelectionChange={(key) => key !== null && setMethods((prev: Record<string, string>) => ({ ...prev, [emp.id]: String(key) }))}
                                                className="w-24 shrink-0"
                                            >
                                                <Select.Trigger className="h-7 text-xs w-full">
                                                    <Select.Value />
                                                    <Select.Indicator />
                                                </Select.Trigger>
                                                <Select.Popover placement="bottom start" offset={4}>
                                                    <ListBox>
                                                        <ListBox.Item id="CASH" textValue="Cash">Cash<ListBox.ItemIndicator /></ListBox.Item>
                                                        <ListBox.Item id="UPI" textValue="UPI">UPI<ListBox.ItemIndicator /></ListBox.Item>
                                                        <ListBox.Item id="BANK_TRANSFER" textValue="Bank Transfer">Bank Transfer<ListBox.ItemIndicator /></ListBox.Item>
                                                        <ListBox.Item id="CARD" textValue="Card">Card<ListBox.ItemIndicator /></ListBox.Item>
                                                    </ListBox>
                                                </Select.Popover>
                                            </Select>
                                            <Input
                                                placeholder="Note (optional)"
                                                value={getNote(emp.id)}
                                                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                                    setNotes((prev: Record<string, string>) => ({ ...prev, [emp.id]: e.target.value }))
                                                }
                                                className="h-7 text-xs flex-1"
                                            />
                                            <Button
                                                size="sm"
                                                className="h-7 shrink-0"
                                                disabled={
                                                    saveMutation.isPending ||
                                                    calculation.netPayable <= 0 ||
                                                    (calculation.outstandingAdvances > 0 && (advancesLoading || advancesError))
                                                }
                                                onClick={() => {
                                                    // If employee has outstanding advances, show confirmation dialog
                                                    if (calculation.outstandingAdvances > 0) {
                                                        setSelectedPayroll(row);
                                                        setPaymentDialogOpen(true);
                                                    } else {
                                                        // Direct payment without advances
                                                        saveMutation.mutate({
                                                            employeeId: emp.id,
                                                            periodStart: pd.start,
                                                            periodEnd: pd.end,
                                                            grossAmount: calculation.grossEarned,
                                                            netAmount: calculation.netPayable,
                                                            method: getMethod(emp.id),
                                                            note: getNote(emp.id),
                                                            advanceDeduction: 0,
                                                            advancesToRecover: [],
                                                        });
                                                    }
                                                }}
                                            >
                                                ✓ Pay ₹{calculation.netPayable.toLocaleString("en-IN")}
                                            </Button>
                                        </div>
                                    )}

                                    {/* ── Already paid stamp ── */}
                                    {isPaid && (
                                        <div className="text-xs space-y-1">
                                            <div className="flex items-center justify-between">
                                                <span className="text-green-600 font-medium">
                                                    ✓ Paid ₹{Number(paidThisPeriod.netAmount).toLocaleString("en-IN")} on{" "}
                                                    {new Date(paidThisPeriod.paidAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                                                    {" "}· {paidThisPeriod.method}
                                                </span>
                                            </div>
                                            {/* Payment breakdown if deductions were made */}
                                            {Number(paidThisPeriod.deductions) > 0 && (
                                                <div className="rounded-md bg-surface-secondary/50 px-2 py-1.5 text-[11px] text-muted space-y-0.5">
                                                    <div className="flex justify-between">
                                                        <span>Gross earned:</span>
                                                        <span className="font-medium text-foreground">
                                                            ₹{Number(paidThisPeriod.grossAmount).toLocaleString("en-IN")}
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between text-orange-600">
                                                        <span>Advance recovered:</span>
                                                        <span className="font-medium">
                                                            −₹{Number(paidThisPeriod.deductions).toLocaleString("en-IN")}
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between border-t pt-0.5 mt-0.5">
                                                        <span className="font-medium">Net paid:</span>
                                                        <span className="font-semibold text-foreground">
                                                            ₹{Number(paidThisPeriod.netAmount).toLocaleString("en-IN")}
                                                        </span>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}

            {/* Payment Confirmation Dialog */}
            {selectedPayroll && (
                <PaymentConfirmDialog
                    open={paymentDialogOpen}
                    onOpenChange={setPaymentDialogOpen}
                    employee={selectedPayroll.employee}
                    periodStart={selectedPayroll.period.start}
                    periodEnd={selectedPayroll.period.end}
                    grossAmount={selectedPayroll.calculation.grossEarned}
                    outstandingAdvances={selectedPayroll.calculation.outstandingAdvances}
                    advances={allAdvances[selectedPayroll.employee.id] ?? []}
                    paymentMethod={getMethod(selectedPayroll.employee.id)}
                    paymentNote={getNote(selectedPayroll.employee.id)}
                    onConfirm={(deductionAmount, advancesToRecover) => {
                        saveMutation.mutate({
                            employeeId: selectedPayroll.employee.id,
                            periodStart: selectedPayroll.period.start,
                            periodEnd: selectedPayroll.period.end,
                            grossAmount: selectedPayroll.calculation.grossEarned,
                            netAmount: selectedPayroll.calculation.grossEarned - deductionAmount,
                            method: getMethod(selectedPayroll.employee.id),
                            note: getNote(selectedPayroll.employee.id),
                            advanceDeduction: deductionAmount,
                            advancesToRecover,
                        });
                    }}
                    isPending={saveMutation.isPending}
                />
            )}
        </div>
    );
}