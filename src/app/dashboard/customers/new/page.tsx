"use client";

import { DashboardHeader } from "@/app/dashboard/dashboard-header";
import { DashboardLoading } from "@/app/dashboard/dashboard-loading";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { type CustomerInput } from "@/lib/validations";
import Link from "next/link";
import { CustomerForm } from "@/components/customers/customer-form";

export default function NewCustomerPage() {
  return (
    <Suspense fallback={<DashboardLoading variant="form" />}>
      <NewCustomerPageContent />
    </Suspense>
  );
}

function NewCustomerPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const fromConsultation = searchParams.get("from") === "consultation";

  const createMutation = useMutation({
    mutationFn: async (data: CustomerInput) => {
      const res = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create");
      }
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      if (fromConsultation) {
        router.push(`/dashboard/consultations?newConsultation=1&customerId=${encodeURIComponent(data.id)}`);
      } else {
        router.push(`/dashboard/customers/${data.id}`);
      }
    },
  });

  return (
    <div className="space-y-4">
      <DashboardHeader className="flex items-center gap-3">
        <Link href={fromConsultation ? "/dashboard/consultations?newConsultation=1" : "/dashboard/customers"}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <h1 className="text-2xl font-bold">New Customer</h1>
      </DashboardHeader>

      <CustomerForm
        onSubmit={(data) => createMutation.mutate(data)}
        isPending={createMutation.isPending}
        error={createMutation.error?.message}
        submitLabel="Create Customer"
        submitLoadingLabel="Creating..."
        cancelHref={fromConsultation ? "/dashboard/consultations?newConsultation=1" : "/dashboard/customers"}
      />
    </div>
  );
}
