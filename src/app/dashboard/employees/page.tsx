"use client";

import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, ShieldAlert } from "lucide-react";
import { StaffTab } from "@/components/employees/staff-tab";
import { AttendanceTab } from "@/components/employees/attendance-tab";
import { WorkScheduleSettingsPanel } from "@/components/employees/work-schedule-settings";
import { SalaryTab } from "@/components/employees/salary-tab";
import { AdvancesTab } from "@/components/employees/advances-tab";
import { Tabs } from "@/components/ui/tabs";

type EmployeeManagementTab = "staff" | "attendance" | "salary" | "advances" | "workHolidays";

export default function EmployeesPage() {
  const router = useRouter();
  const [tab, setTab] = useState<EmployeeManagementTab>("staff");
  const [visitedTabs, setVisitedTabs] = useState<Set<EmployeeManagementTab>>(() => new Set(["staff"]));

  function selectTab(nextTab: EmployeeManagementTab) {
    setTab(nextTab);
    setVisitedTabs((visited) => new Set(visited).add(nextTab));
  }

  // Check authorization
  const {
    data: authData,
    isLoading: authLoading,
    isError: authError,
    refetch: refetchAuth,
  } = useQuery({
    queryKey: ["auth"],
    queryFn: async () => {
      const res = await fetch("/api/auth/me");
      if (!res.ok) throw new Error("Unauthorized");
      return res.json();
    },
  });

  // Redirect store managers
  useEffect(() => {
    if (!authLoading && authData?.role === "STORE_MANAGER") {
      router.replace("/dashboard");
    }
  }, [authData, authLoading, router]);

  // Show access denied for store managers
  if (authLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="text-center">
          <div className="animate-pulse text-muted">Loading...</div>
        </div>
      </div>
    );
  }

  if (authError || !authData) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="space-y-4 pt-6 text-center">
            <h3 className="font-semibold text-lg">Could not verify access</h3>
            <p className="text-sm text-muted">
              Please check your connection and try again.
            </p>
            <Button onClick={() => refetchAuth()}>Try again</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (authData?.role === "STORE_MANAGER") {
    return (
      <div className="flex h-96 items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center space-y-4">
            <div className="flex justify-center">
              <div className="h-12 w-12 rounded-full bg-danger/10 flex items-center justify-center">
                <ShieldAlert className="h-6 w-6 text-danger" />
              </div>
            </div>
            <div>
              <h3 className="font-semibold text-lg">Access Denied</h3>
              <p className="text-sm text-muted mt-2">
                You don't have permission to access this page.
              </p>
            </div>
            <Button onClick={() => router.push("/dashboard")} className="mt-4">
              Return to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const tabs: { key: EmployeeManagementTab; label: string }[] = [
    { key: "staff", label: "Staff" },
    { key: "attendance", label: "Attendance" },
    { key: "salary", label: "Salary" },
    { key: "advances", label: "Advances" },
    ...(authData.role === "ADMIN" ? [{ key: "workHolidays" as const, label: "Shift & holidays" }] : []),
  ];

  return (
    <div className="flex h-[calc(100dvh-5rem)] min-h-0 min-w-0 flex-col gap-4 overflow-hidden sm:h-[calc(100dvh-5.5rem)] lg:h-[calc(100dvh-3rem)] xl:h-[calc(100dvh-4rem)] pt-4 sm:pt-5 lg:pt-6 xl:pt-8">
      <div className="flex shrink-0 min-w-0 items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-xl font-bold sm:text-2xl">Employees</h1>
          <p className="text-xs text-muted">Staff · Attendance · Payroll · Advances</p>
        </div>
        <Link href="/dashboard/employees/new" className="shrink-0">
          <Button
            size="sm"
            aria-label="Add employee"
            className="h-8 gap-1 px-2.5 text-xs whitespace-nowrap sm:px-3 sm:text-sm"
          >
            <Plus className="size-4 shrink-0" />
            <span className="sm:hidden">Add</span>
            <span className="hidden sm:inline">Add Employee</span>
          </Button>
        </Link>
      </div>

      <Tabs
        ariaLabel="Employee management"
        className="flex min-h-0 min-w-0 flex-1 flex-col [&_[data-slot=tabs-tab]]:w-auto [&_[data-slot=tabs-tab]]:shrink-0"
        selectedKey={tab}
        onSelectionChange={(key) => selectTab(key as EmployeeManagementTab)}
        panelClassName="mt-4 min-h-0 flex-1 overflow-y-auto scrollbar-hide"
        tabs={tabs.map(({ key, label }) => ({
          key,
          label,
          content: visitedTabs.has(key) ? (
            <>
              {key === "staff" && <StaffTab />}
              {key === "attendance" && <AttendanceTab isAdmin={authData.role === "ADMIN"} />}
              {key === "salary" && <SalaryTab />}
              {key === "advances" && <AdvancesTab />}
              {key === "workHolidays" && <WorkScheduleSettingsPanel />}
            </>
          ) : null,
        }))}
      />
    </div>
  );
}
