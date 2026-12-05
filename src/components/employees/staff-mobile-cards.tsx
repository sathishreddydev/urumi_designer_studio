"use client";

import Link from "next/link";
import { Pencil, Phone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import type { StaffEmployee } from "./staff-types";

export function StaffMobileCards({
  employees,
  togglePending,
  onToggle,
}: {
  employees: StaffEmployee[];
  togglePending: boolean;
  onToggle: (id: string, active: boolean) => void;
}) {
  if (employees.length === 0) {
    return (
      <Card className="md:hidden">
        <CardContent className="text-center text-muted">No employees found.</CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3 md:hidden">
      {employees.map((employee) => (
        <Card
          key={employee.id}
          className={`transition-colors ${!employee.active ? "opacity-60" : ""}`}
        >
          <CardContent>
            <div className="flex min-w-0 items-start gap-3">
              <div className="min-w-0 flex-1">
                <Link href={`/dashboard/employees/${employee.id}`} className="font-medium hover:underline">
                  {employee.name}
                </Link>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <Badge className={employee.payCycle === "WEEKLY" ? "bg-blue-100 text-blue-700" : "bg-green-100 text-green-700"}>
                    {employee.payCycle}
                  </Badge>
                  {employee.jobRole && <span className="truncate text-xs text-muted">{employee.jobRole}</span>}
                </div>
                {employee.phone && (
                  <span className="mt-2 flex min-w-0 items-center gap-1 text-xs text-muted">
                    <Phone className="h-3 w-3 shrink-0" />
                    <span className="truncate">{employee.phone}</span>
                  </span>
                )}
              </div>

              <div className="flex shrink-0 flex-col items-end gap-2">
                <div className="flex items-center gap-1">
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
                <div className="space-y-1 text-right">
                  <p className="text-sm font-semibold">₹{Number(employee.salaryAmount).toLocaleString()}</p>
                  <p className="text-xs text-muted">per {employee.payCycle === "WEEKLY" ? "week" : "month"}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
