"use client";

import { Calendar, ChevronRight, Shirt } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { fmtPrice, orderTotals } from "@/components/portal/shared/portal-utils";
import type { MobileScreen } from "@/components/portal/shared/portal-utils";
import { formatDate } from "@/lib/utils";

interface MobileOrdersViewProps {
  filteredOrders: any[];
  onOrderSelect: (screen: MobileScreen) => void;
}

export function MobileOrdersView({
  filteredOrders,
  onOrderSelect,
}: MobileOrdersViewProps) {
  return (
    <div className="px-4 pt-4 space-y-4">
      {filteredOrders.length === 0 && (
        <div className="rounded-2xl border border-dashed bg-surface px-4 py-10 text-center text-sm text-muted">
          <Shirt className="h-7 w-7 mx-auto mb-2 text-muted/40" />
          <p className="font-medium">No matching outfits</p>
        </div>
      )}

      {filteredOrders.map((order: any) => {
        const { displayTotal, paid, balance } = orderTotals(order);
        return (
          <div
            key={order.id}
            className="rounded-2xl border bg-surface shadow-sm overflow-hidden cursor-pointer active:bg-surface-secondary/50"
            onClick={() =>
              onOrderSelect(
                order.outfits.length > 0
                  ? {
                      view: "outfit-detail",
                      orderId: order.id,
                      outfitId: order.outfits[0].id,
                    }
                  : { view: "order-detail", orderId: order.id },
              )
            }
          >
            <div className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent/10">
                  <Calendar className="h-3.5 w-3.5 text-accent" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-bold">Order #{order.orderNumber}</p>
                    <Badge className="bg-accent/10 text-accent border-accent/20 text-[9px] font-semibold px-1.5">
                      {order.outfits.length} Outfit{order.outfits.length !== 1 ? "s" : ""}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted">
                    Placed on {formatDate(order.orderDate ?? order.createdAt)}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-muted shrink-0" />
            </div>

            {displayTotal > 0 && (
              <div className="px-4 pb-3 flex items-center justify-end gap-5 text-xs">
                <div className="text-right">
                  <p className="text-[10px] text-muted">Total Amount</p>
                  <p className="font-semibold tabular-nums">{fmtPrice(displayTotal)}</p>
                </div>
                {paid > 0 && (
                  <div className="text-right">
                    <p className="text-[10px] text-muted">Paid Amount</p>
                    <p className="font-semibold tabular-nums text-green-600">{fmtPrice(paid)}</p>
                  </div>
                )}
                {balance > 0 && (
                  <div className="text-right">
                    <p className="text-[10px] text-muted">Balance</p>
                    <p className="font-semibold tabular-nums text-danger">
                      {fmtPrice(balance)}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
