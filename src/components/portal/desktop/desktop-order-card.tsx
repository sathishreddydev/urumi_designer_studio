"use client";

import { useState } from "react";
import Link from "next/link";
import { Calendar, ChevronRight, Shirt } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import { PaymentHistoryDialog } from "@/components/portal/shared/payment-history-dialog";
import { PortalOrderHelpLink } from "@/components/portal/shared/portal-order-help-link";
import { fmtPrice, outfitTotals, orderTotals, outfitThumbnail } from "@/components/portal/shared/portal-utils";
import { formatDate } from "@/lib/utils";

/* ── Desktop Order Card ─────────────────────────────────── */
export function DesktopOrderCard({ order, token }: { order: any; token: string }) {
  const [expanded, setExpanded] = useState(true);
  const { displayTotal, paid, balance } = orderTotals(order);

  return (
    <Card className="overflow-hidden p-0 gap-0 shadow-sm">
      {/* Order header */}
      <div className="flex flex-col gap-3 border-b px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/10">
            <Calendar className="h-4 w-4 text-accent" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-sm font-bold">Order #{order.orderNumber}</p>
              <Badge className="bg-accent/10 text-accent border-accent/20 text-[10px] font-semibold">
                {order.outfits.length} Outfit{order.outfits.length !== 1 ? "s" : ""}
              </Badge>
            </div>
            <p className="text-[11px] text-muted mt-0.5">
              Placed on {formatDate(order.orderDate ?? order.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 sm:shrink-0 sm:justify-end sm:gap-4">
          <div className="flex items-end gap-3 sm:gap-4">
            {displayTotal > 0 && (
              <div className="text-right">
                <p className="text-[10px] text-muted">Total Amount</p>
                <p className="text-sm font-bold tabular-nums">{fmtPrice(displayTotal)}</p>
              </div>
            )}
            {paid > 0 && (
              <div className="text-right">
                <p className="text-[10px] text-muted">Paid Amount</p>
                <p className="text-sm font-bold tabular-nums text-green-600">{fmtPrice(paid)}</p>
              </div>
            )}
            {balance > 0 && (
              <div className="text-right">
                <p className="text-[10px] text-muted">Balance</p>
                <p className="text-sm font-bold tabular-nums text-danger">{fmtPrice(balance)}</p>
              </div>
            )}
          </div>
          <div className="flex items-center gap-3">
            <PaymentHistoryDialog order={order} />
            <PortalOrderHelpLink
              orderNumber={order.orderNumber}
              showLabel
            />
          </div>
          {/* <Button
            variant="outline"
            size="sm"
            className="text-xs h-8 rounded-lg"
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? "Hide Details" : "View Details"}
            <ChevronRight
              className={`h-3.5 w-3.5 ml-1 transition-transform ${expanded ? "rotate-90" : ""}`}
            />
          </Button> */}
        </div>
      </div>

      {/* Outfit rows */}
      {expanded && (
        <div className="divide-y">
          {order.outfits.map((outfit: any) => (
            <DesktopOutfitRow
              key={outfit.id}
              outfit={outfit}
              token={token}
            />
          ))}
        </div>
      )}
    </Card>
  );
}

/* ── Desktop Outfit Row ─────────────────────────────────── */
export function DesktopOutfitRow({
  outfit,
  token,
}: {
  outfit: any;
  token: string;
}) {
  const { total } = outfitTotals(outfit);
  const coverRef = outfitThumbnail(outfit);

  return (
    <Link
      href={`/portal/${token}/orders/${outfit.id}`}
      className="group grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3 p-3 transition-colors hover:bg-surface-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent sm:grid-cols-[80px_minmax(0,1fr)_auto] sm:gap-4 sm:px-5 sm:py-4"
    >
      <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-surface-secondary">
        {coverRef ? (
          <img
            src={coverRef.url}
            alt={outfit.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <Shirt className="h-7 w-7 text-muted/30" />
        )}
      </div>

      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="truncate text-sm font-semibold group-hover:text-accent">
            {outfit.name}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted">{outfit.type}</span>
          {outfit.maggamRequired && (
            <span className="text-xs text-muted">Maggam Work</span>
          )}
          <OutfitStatusBadge
            status={outfit.status}
            responsive={false}
            className="text-[10px]"
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="text-right">
          <p className="text-[10px] text-muted">Total</p>
          <p className="text-sm font-bold tabular-nums">
            {total > 0 ? fmtPrice(total) : "Quote pending"}
          </p>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
      </div>
    </Link>
  );
}
