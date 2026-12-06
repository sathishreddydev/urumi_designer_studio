"use client";

import { DashboardHeader } from "@/app/dashboard/dashboard-header";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SelectField } from "@/components/ui/select-field";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { toast } from "@/hooks/use-toast";
import { PhoneInput } from "@/components/phone-input";
import { validatePhoneNumber } from "@/lib/phone-utils";

interface EmployeeForm {
  name: string;
  phone: string;
  jobRole: string;
  payCycle: "WEEKLY" | "MONTHLY";
  salaryAmount: string;
  notes: string;
}

const JOB_ROLES = ["Stitching", "Embroidery", "Helper", "Designer", "Master", "Finisher", "Other"];

export default function NewEmployeePage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { register, handleSubmit, setValue, control, formState: { errors } } = useForm<EmployeeForm>({
    defaultValues: { payCycle: "MONTHLY" },
  });

  const createMutation = useMutation({
    mutationFn: async (data: EmployeeForm) => {
      const res = await fetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          salaryAmount: parseFloat(data.salaryAmount),
          notes: data.notes || undefined,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create employee");
      }
      return res.json();
    },
    onSuccess: (data: { deactivatedPrevious?: { id: string; name: string } | null }) => {
      if (data.deactivatedPrevious) {
        toast({
          title: "Previous employee deactivated",
          description: `${data.deactivatedPrevious.name} had the same phone number and has been marked inactive.`,
        });
      }
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      router.push("/dashboard/employees");
    },
  });

  return (
    <div className="space-y-4">
      <DashboardHeader className="flex items-center gap-3">
        <Link href="/dashboard/employees">
          <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <h1 className="text-2xl font-bold">New Employee</h1>
      </DashboardHeader>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Employee Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSubmit((d) => createMutation.mutate(d))}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              {/* Name */}
              <div className="space-y-2">
                <Label>Name *</Label>
                <Input variant="secondary" {...register("name", { required: "Name is required" })} placeholder="Full name" />
                {errors.name && <p className="text-xs text-danger">{errors.name.message}</p>}
              </div>

              {/* Phone */}
              <div className="space-y-2">
                <Label>Phone *</Label>
                <Controller
                  name="phone"
                  control={control}
                  rules={{
                    validate: (value) =>
                      validatePhoneNumber(value) || "Enter a valid phone number",
                  }}
                  render={({ field }) => (
                    <PhoneInput
                      variant="secondary"
                      value={field.value ?? ""}
                      onChange={(value) => field.onChange(value ?? "")}
                      placeholder="Mobile number"
                      defaultCountry="IN"
                    />
                  )}
                />
                {errors.phone && <p className="text-xs text-danger">{errors.phone.message}</p>}
              </div>

              {/* Job Role */}
              <div className="space-y-2">
                <Label>Job Role *</Label>
                <SelectField
                  variant="secondary"
                  onChange={(key) => setValue("jobRole", key)}
                  placeholder="Select role"
                  options={JOB_ROLES.map((role) => ({
                    id: role,
                    textValue: role,
                    content: role,
                  }))}
                />
                <Input
                  variant="secondary"

                  {...register("jobRole", { required: "Job role is required" })}
                  placeholder="Or type a custom role"
                  className="mt-1"
                />
                {errors.jobRole && <p className="text-xs text-danger">{errors.jobRole.message}</p>}
              </div>

              {/* Pay Cycle */}
              <div className="space-y-2">
                <Label>Pay Cycle *</Label>
                <SelectField
                  variant="secondary"
                  defaultValue="MONTHLY"
                  onChange={(key) => setValue("payCycle", key as EmployeeForm["payCycle"])}
                  options={[
                    { id: "WEEKLY", textValue: "Weekly", content: "Weekly" },
                    { id: "MONTHLY", textValue: "Monthly", content: "Monthly" },
                  ]}
                />
              </div>

              {/* Salary */}
              <div className="space-y-2">
                <Label>Salary Amount (₹) *</Label>
                <Input
                  variant="secondary"
                  type="number"
                  min={0}
                  step={0.01}
                  {...register("salaryAmount", { required: "Salary is required" })}
                  placeholder="e.g. 15000"
                />
                {errors.salaryAmount && <p className="text-xs text-danger">{errors.salaryAmount.message}</p>}
              </div>

            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label>Notes</Label>
              <Input variant="secondary" {...register("notes")} placeholder="Any additional notes…" />
            </div>

            {createMutation.error && (
              <p className="text-sm text-danger">{createMutation.error.message}</p>
            )}

            <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-end">
              <Link href="/dashboard/employees">
                <Button variant="outline" type="button" className="w-full">Cancel</Button>
              </Link>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Creating…" : "Create Employee"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
