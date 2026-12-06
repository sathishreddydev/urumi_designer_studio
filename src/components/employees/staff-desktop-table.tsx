"use client";

import Link from "next/link";
import { AlertCircle, Pencil, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { Switch } from "@/components/ui/switch";
import type { StaffEmployee } from "./staff-types";

export function StaffDesktopTable({
  employees,
  employeeCount,
  togglePending,
  onToggle,
  isLoading,
  error,
  hasFilters,
  onRetry,
}: {
  employees: StaffEmployee[];
  employeeCount: number;
  togglePending: boolean;
  onToggle: (id: string, active: boolean) => void;
  isLoading: boolean;
  error: Error | null;
  hasFilters: boolean;
  onRetry: () => void;
}) {
  const columns: DataTableColumn<StaffEmployee>[] = [
    {
      id: "employee",
      header: `Employee (${employeeCount})`,
      isRowHeader: true,
      renderCell: (employee) => (
        <div className="min-w-[150px]">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/dashboard/employees/${employee.id}`} className="font-medium hover:underline">
              {employee.name}
            </Link>
          </div>
        </div>
      ),
    },
    {
      id: "role",
      header: "Role",
      cellClassName: "max-w-[180px] truncate text-muted",
      renderCell: (employee) => employee.jobRole || "—",
    },
    {
      id: "phone",
      header: "Phone",
      cellClassName: "whitespace-nowrap text-muted",
      renderCell: (employee) => employee.phone || "—",
    },
    {
      id: "pay-cycle",
      header: "Pay cycle",
      cellClassName: "whitespace-nowrap",
      renderCell: (employee) => (
        <Badge className={employee.payCycle === "WEEKLY" ? "bg-blue-100 text-blue-700" : "bg-green-100 text-green-700"}>
          {employee.payCycle}
        </Badge>
      ),
    },
    {
      id: "salary",
      header: "Salary",
      headerClassName: "text-right",
      cellClassName: "whitespace-nowrap text-right font-semibold tabular-nums",
      renderCell: (employee) => (
        <span>
          ₹{Number(employee.salaryAmount).toLocaleString("en-IN")}
          <span className="ml-1 text-xs font-normal text-muted">
            / {employee.payCycle === "WEEKLY" ? "week" : "month"}
          </span>
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      headerClassName: "text-right",
      cellClassName: "whitespace-nowrap text-right",
      renderCell: (employee) => (
        <div className="flex items-center justify-end gap-1">
          <Link href={`/dashboard/employees/${employee.id}/edit`} aria-label={`Edit ${employee.name}`}>
            <Button variant="ghost" size="icon" title="Edit employee">
              <Pencil className="h-4 w-4" />
            </Button>
          </Link>
          <Switch
            aria-label={employee.active ? `Deactivate ${employee.name}` : `Activate ${employee.name}`}
            checked={employee.active}
            disabled={togglePending}
            onCheckedChange={(active) => onToggle(employee.id, active)}
          />
        </div>
      ),
    },
  ];

  function renderEmptyState() {
    if (isLoading) {
      return (
        <div className="flex flex-col divide-y divide-border">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="flex skeleton-shimmer items-center gap-4 px-4 py-3">
              <div className="h-3 w-32 rounded bg-surface-secondary" />
              <div className="h-3 w-20 rounded bg-surface-secondary" />
              <div className="h-3 w-24 rounded bg-surface-secondary" />
              <div className="h-5 w-20 rounded-full bg-surface-secondary" />
              <div className="ml-auto h-3 w-24 rounded bg-surface-secondary" />
              <div className="h-7 w-16 rounded bg-surface-secondary" />
            </div>
          ))}
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex flex-col items-center gap-2 py-14 text-center" role="alert">
          <AlertCircle className="h-6 w-6 text-danger" />
          <p className="text-sm font-medium text-danger">Failed to load employees</p>
          <p className="text-xs text-muted">{error.message}</p>
          <Button size="sm" variant="outline" onClick={onRetry}>Retry</Button>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center gap-2 py-14 text-center">
        <Users className="h-7 w-7 text-muted" />
        <p className="text-sm font-medium">
          {hasFilters ? "No employees match your filters" : "No employees found"}
        </p>
        {hasFilters && (
          <p className="text-xs text-muted">
            Try adjusting your search or status filter.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="hidden min-w-0 max-w-full overflow-x-auto md:block">
      <DataTable<StaffEmployee>
        ariaLabel="Staff employees"
        rows={employees}
        columns={columns}
        getRowKey={(employee) => employee.id}
        tableClassName="min-w-[680px] text-sm"
        rowClassName={(employee) => employee.active ? undefined : "opacity-60"}
        renderEmptyState={renderEmptyState}
      />
    </div>
  );
}
