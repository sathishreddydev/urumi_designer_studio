"use client";

import Link from "next/link";
import { Calendar, ChevronRight, Shirt } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import { PaymentHistoryDialog } from "@/components/portal/shared/payment-history-dialog";
import { PortalOrderHelpLink } from "@/components/portal/shared/portal-order-help-link";
import {
  fmtPrice,
  orderTotals,
  outfitTotals,
  outfitThumbnail,
} from "@/components/portal/shared/portal-utils";
import { formatDate } from "@/lib/utils";

interface MobileOrdersViewProps {
  filteredOrders: any[];
  token: string;
}

export function MobileOrdersView({
  filteredOrders,
  token,
}: MobileOrdersViewProps) {
  return (
    <div className="space-y-3 px-1 pt-2">
      {filteredOrders.length === 0 && (
        <Card className="border-dashed px-4 py-10 text-center text-sm text-muted">
          <Shirt className="mx-auto h-7 w-7 text-muted/40" />
          <p className="font-medium">No matching outfits</p>
        </Card>
      )}

      {filteredOrders.map((order: any) => {
        const { displayTotal, paid, balance } = orderTotals(order);
        return (
          <Card
            key={order.id}
            className="overflow-hidden p-0 gap-0 shadow-sm"
          >
            <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent/10">
                  <Calendar className="h-3.5 w-3.5 text-accent" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold">Order #{order.orderNumber}</p>
                  <p className="text-[11px] text-muted">
                    Placed on {formatDate(order.orderDate ?? order.createdAt)}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end justify-between gap-2 self-stretch">
                <Badge className="shrink-0 bg-accent/10 text-accent border-accent/20 text-[9px] font-semibold px-1.5">
                  {order.outfits.length} Outfit{order.outfits.length !== 1 ? "s" : ""}
                </Badge>
                <div className="flex items-center gap-1">
                  <PortalOrderHelpLink orderNumber={order.orderNumber} />
                  <PaymentHistoryDialog order={order} />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b bg-surface-secondary/30 px-4 py-2.5 text-xs">
              <span className="text-muted">Order total</span>
              <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1">
                <span className="font-semibold tabular-nums">
                  {displayTotal > 0 ? fmtPrice(displayTotal) : "Pending"}
                </span>
                {paid > 0 && (
                  <span className="font-medium tabular-nums text-green-600">
                    Paid {fmtPrice(paid)}
                  </span>
                )}
                {balance > 0 && (
                  <span className="font-medium tabular-nums text-danger">
                    Due {fmtPrice(balance)}
                  </span>
                )}
              </div>
            </div>

            {order.outfits.length > 0 ? (
              <div className="divide-y">
                {order.outfits.map((outfit: any) => {
                  const coverRef = outfitThumbnail(outfit);
                  const { total } = outfitTotals(outfit);
                  return (
                    <Link
                      key={outfit.id}
                      href={`/portal/${token}/orders/${outfit.id}`}
                      className="group flex items-center gap-3 px-3 py-3 transition-colors hover:bg-surface-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                    >
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-secondary">
                        {coverRef ? (
                          <img
                            src={coverRef.url}
                            alt={outfit.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Shirt className="h-6 w-6 text-muted/30" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="truncate text-sm font-semibold group-hover:text-accent">
                          {outfit.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs text-muted">{outfit.type}</span>
                          {outfit.maggamRequired && (
                            <span className="text-xs text-muted">
                              Maggam Work
                            </span>
                          )}
                          <OutfitStatusBadge
                            status={outfit.status}
                            className="text-[10px]"
                          />
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <span className="text-xs font-semibold tabular-nums">
                          {total > 0 ? fmtPrice(total) : "Quote pending"}
                        </span>
                        <ChevronRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className="px-4 py-4 text-xs text-muted">No outfits in this order yet.</p>
            )}
          </Card>
        );
      })}
    </div>
  );
}
