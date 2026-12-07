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
import { ROLES } from "@/lib/permissions";
import { PhoneInput } from "@/components/phone-input";
import { validatePhoneNumber } from "@/lib/phone-utils";

interface EditUserForm {
  name: string;
  phone: string;
  role: string;
  password: string;
  active: boolean;
}

export default function EditUserPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: users, isLoading, isError } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const res = await fetch("/api/users");
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const user = users?.find((u: any) => u.id === params.id);

  if (isLoading) {
    return <DashboardLoading variant="form" />;
  }

  if (isError || !user) {
    return (
      <Card>
        <CardContent className="space-y-4 pt-6">
          <p className="text-sm text-muted">
            {isError ? "Could not load this user." : "User not found."}
          </p>
          <Link href="/dashboard/users">
            <Button variant="outline">Back to users</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  // Only rendered once user is available — form is initialised with real values
  return <EditUserForm user={user} userId={params.id as string} router={router} queryClient={queryClient} />;
}

function EditUserForm({
  user,
  userId,
  router,
  queryClient,
}: {
  user: any;
  userId: string;
  router: ReturnType<typeof useRouter>;
  queryClient: ReturnType<typeof useQueryClient>;
}) {
  const { register, handleSubmit, setValue, watch, control, formState: { errors } } = useForm<EditUserForm>({
    defaultValues: {
      name: user.name,
      phone: user.phone || "",
      role: user.role || "",
      password: "",
      active: user.active,
    },
  });

  const currentRole = watch("role");

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<EditUserForm>) => {
      const payload: any = {};
      if (data.name) payload.name = data.name;
      if (data.phone !== undefined) payload.phone = data.phone;
      if (data.role) payload.role = data.role;
      if (data.password) payload.password = data.password;
      if (data.active !== undefined) payload.active = data.active;

      const res = await fetch(`/api/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed to update");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      router.push("/dashboard/users");
    },
  });

  return (
    <div className="space-y-4">
      <DashboardHeader className="flex items-center gap-3">
        <Link href="/dashboard/users">
          <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <h1 className="text-2xl font-bold">Edit User</h1>
      </DashboardHeader>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{user.email}</CardTitle>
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
                      !value || validatePhoneNumber(value) || "Enter a valid phone number",
                  }}
                  render={({ field }) => (
                    <PhoneInput
                      variant="secondary"
                      value={field.value ?? ""}
                      onChange={(value) => field.onChange(value ?? "")}
                      placeholder="Phone number"
                      defaultCountry="IN"
                    />
                  )}
                />
                {errors.phone && <p className="text-xs text-danger">{errors.phone.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <SelectField
                  variant="secondary"
                  value={currentRole}
                  onChange={(key) => setValue("role", key, { shouldDirty: true })}
                  placeholder="Select role"
                  options={ROLES.map((role) => ({
                    id: role.value,
                    textValue: role.label,
                    content: role.label,
                  }))}
                />
              </div>
              <div className="space-y-2">
                <Label>New Password (leave blank to keep)</Label>
                <Input variant="secondary" type="password" {...register("password")} placeholder="••••••••" />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Switch
                checked={watch("active")}
                onCheckedChange={(checked: boolean) => setValue("active", checked)}
              />
              <Label>{watch("active") ? "Login Enabled" : "Login Disabled"}</Label>
            </div>

            {updateMutation.error && (
              <p className="text-sm text-danger">{updateMutation.error.message}</p>
            )}

            <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-end">
              <Link href="/dashboard/users">
                <Button variant="outline" type="button" className="w-full">Cancel</Button>
              </Link>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
