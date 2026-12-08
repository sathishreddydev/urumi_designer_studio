"use client";

import { MobileOrdersView } from "@/components/portal/mobile/mobile-orders-view";

export function MobilePortal({
  data,
  filteredOrders,
  token,
}: {
  data: any;
  filteredOrders: any[];
  token: string;
}) {
  return (
    <div className="pb-8">
      <MobileOrdersView filteredOrders={filteredOrders} token={token} />
      <p className="mt-8 px-4 text-center text-xs text-muted">
        Thank you for choosing {data.studio?.name ?? "the studio"} ❤️
      </p>
    </div>
  );
}
