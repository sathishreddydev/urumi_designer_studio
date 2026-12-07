"use client";

import { DashboardHeader } from "@/app/dashboard/dashboard-header";
import { DashboardLoading } from "@/app/dashboard/dashboard-loading";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { SelectField } from "@/components/ui/select-field";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { PhoneInput } from "@/components/phone-input";
import { validatePhoneNumber } from "@/lib/phone-utils";

interface EmployeeForm {
  name: string;
  phone: string;
  jobRole: string;
  payCycle: "WEEKLY" | "MONTHLY";
  salaryAmount: string;
  active: boolean;
  notes: string;
}

export default function EditEmployeePage() {
  const params = useParams();
  const id = params.id as string;

  const { data: emp, isLoading, isError } = useQuery({
    queryKey: ["employee", id],
    queryFn: async () => {
      const res = await fetch(`/api/employees/${id}`);
      if (!res.ok) throw new Error("Not found");
      return res.json();
    },
  });

  if (isLoading) {
    return <DashboardLoading variant="form" />;
  }

  if (isError || !emp) {
    return (
      <Card>
        <CardContent className="space-y-4 pt-6">
          <p className="text-sm text-muted">
            {isError ? "Could not load this employee." : "Employee not found."}
          </p>
          <Link href="/dashboard/employees">
            <Button variant="outline">Back to employees</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return <EditForm emp={emp} id={id} />;
}

function EditForm({ emp, id }: { emp: any; id: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { register, handleSubmit, setValue, watch, control, formState: { errors } } = useForm<EmployeeForm>({
    defaultValues: {
      name: emp.name,
      phone: emp.phone,
      jobRole: emp.jobRole,
      payCycle: emp.payCycle,
      salaryAmount: String(emp.salaryAmount),
      active: emp.active,
      notes: emp.notes ?? "",
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: EmployeeForm) => {
      const res = await fetch(`/api/employees/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          salaryAmount: parseFloat(data.salaryAmount),
          notes: data.notes || null,
        }),
      });
      if (!res.ok) throw new Error("Failed to update");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      queryClient.invalidateQueries({ queryKey: ["employee", id] });
      router.push(`/dashboard/employees/${id}`);
    },
  });

  return (
    <div className="space-y-4">
      <DashboardHeader className="flex items-center gap-3">
        <Link href={`/dashboard/employees/${id}`}>
          <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <h1 className="text-2xl font-bold">Edit Employee</h1>
      </DashboardHeader>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{emp.name}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit((d) => updateMutation.mutate(d))} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input variant="secondary" {...register("name")} />
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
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
              <div className="space-y-2">
                <Label>Job Role</Label>
                <Input variant="secondary" {...register("jobRole")} />
              </div>
              <div className="space-y-2">
                <Label>Pay Cycle</Label>
                <SelectField
                  variant="secondary"
                  name="payCycle"
                  value={watch("payCycle")}
                  onChange={(key) => setValue("payCycle", key as any)}
                  options={[
                    { id: "WEEKLY", textValue: "Weekly", content: "Weekly" },
                    { id: "MONTHLY", textValue: "Monthly", content: "Monthly" },
                  ]}
                />
              </div>
              <div className="space-y-2">
                <Label>Salary Amount (₹)</Label>
                <Input variant="secondary"  type="number" min={0} step={0.01} {...register("salaryAmount")} />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Notes</Label>
              <Input variant="secondary" {...register("notes")} />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Switch
                checked={watch("active")}
                onCheckedChange={(checked: boolean) => setValue("active", checked)}
              />
              <Label>{watch("active") ? "Active" : "Inactive"}</Label>
            </div>

            {updateMutation.error && (
              <p className="text-sm text-danger">{updateMutation.error.message}</p>
            )}

            <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-end">
              <Link href={`/dashboard/employees/${id}`}>
                <Button variant="outline" type="button" className="w-full">Cancel</Button>
              </Link>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? "Saving…" : "Save Changes"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
