"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import OrderForm from "@/components/order-form";

export default function EditOrderPage() {
  const params = useParams();
  return (
    <Suspense fallback={null}>
      <OrderForm orderId={params.id as string} />
    </Suspense>
  );
}
