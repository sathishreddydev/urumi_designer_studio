"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import OrderForm from "@/components/order-form";
import { DashboardLoading } from "@/app/dashboard/dashboard-loading";

export default function EditOrderPage() {
  const params = useParams();
  return (
    <Suspense fallback={<DashboardLoading variant="form" />}>
      <OrderForm orderId={params.id as string} />
    </Suspense>
  );
}
