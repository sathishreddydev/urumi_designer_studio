"use client";

import { Shirt } from "lucide-react";
import { Card } from "@/components/ui/card";
import { DesktopOrderCard } from "@/components/portal/desktop/desktop-order-card";

export function DesktopOrdersView({
  studioName,
  filteredOrders,
  token,
}: {
  studioName: string;
  filteredOrders: any[];
  token: string;
}) {
  return (
    <>
      <div className="space-y-4">
        <p className="text-right text-xs text-muted">
          {filteredOrders.length} order{filteredOrders.length !== 1 ? "s" : ""} ·{" "}
          {filteredOrders.reduce(
            (sum: number, order: any) => sum + order.outfits.length,
            0,
          )}{" "}
          outfits
        </p>

        {filteredOrders.length === 0 && (
          <Card className="border-dashed px-5 py-14 text-center text-sm text-muted">
            <Shirt className="mx-auto mb-3 h-8 w-8 text-muted/40" />
            <p className="font-medium">No matching outfits found</p>
            <p className="mt-1 text-xs">Try clearing the search term.</p>
          </Card>
        )}

        {filteredOrders.map((order: any) => (
          <DesktopOrderCard key={order.id} order={order} token={token} />
        ))}
      </div>

      <p className="pt-4 text-center text-xs text-muted">
        Thank you for choosing {studioName}
        <br />
        <span className="italic">Custom outfits. Timeless stories.</span>
      </p>
    </>
  );
}
