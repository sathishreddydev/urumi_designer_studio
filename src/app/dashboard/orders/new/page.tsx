import { Suspense } from "react";
import OrderForm from "@/components/order-form";
import { DashboardLoading } from "@/app/dashboard/dashboard-loading";

export default function NewOrderPage() {
  return (
    <Suspense fallback={<DashboardLoading variant="form" />}>
      <OrderForm />
    </Suspense>
  );
}
