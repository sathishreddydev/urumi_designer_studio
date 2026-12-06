"use client";

import Link from "next/link";
import { Calendar, AlertCircle, PackageSearch } from "lucide-react";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import { Pagination } from "@/components/pagination";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { OrderItem } from "@/components/orders/types";

export type { OrderItem };

interface OrderMobileListProps {
  orders: OrderItem[];
  total: number;
  page: number;
  limit: number;
  isLoading: boolean;
  isFetching: boolean;
  error: Error | null;
  hasFilters: boolean;
  buildReturnUrl: () => string;
  onPageChange: (page: number) => void;
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function OrderCardSkeleton() {
  return (
    <div className="rounded-xl border bg-surface p-4 space-y-2 skeleton-shimmer">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1.5 flex-1">
          <div className="h-3.5 w-24 rounded bg-surface-secondary" />
          <div className="h-3 w-32 rounded bg-surface-secondary" />
        </div>
        <div className="h-5 w-20 rounded-full bg-surface-secondary" />
      </div>
      <div className="flex gap-3">
        <div className="h-3 w-16 rounded bg-surface-secondary" />
        <div className="h-3 w-16 rounded bg-surface-secondary" />
        <div className="h-3 w-16 rounded bg-surface-secondary ml-auto" />
      </div>
    </div>
  );
}

// ─── OrderCard ────────────────────────────────────────────────────────────────

function OrderCard({ order, href }: { order: OrderItem; href: string }) {
  const estimated = Number(order.estimatedAmount) || 0;
  const paid      = order.totalPaid || 0;
  const balance   = estimated - paid;

  return (
    <Link href={href} className="block">
      <div className="rounded-xl border bg-surface shadow-sm p-4 active:scale-[0.99] transition-all hover:shadow-md">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-sm truncate">{order.orderNumber}</p>
            <p className="text-xs text-muted truncate">{order.customerName}</p>
          </div>
          <OutfitStatusBadge
            status={order.status === "Completed" ? "Delivered" : order.status}
            responsive={false}
            className="text-[10px] shrink-0 max-w-[120px] truncate"
          />
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {estimated > 0 && (
            <span className="text-[11px] text-muted whitespace-nowrap">
              Est: ₹{estimated.toLocaleString("en-IN")}
            </span>
          )}
          {paid > 0 && (
            <span className="text-[11px] text-green-600 font-medium whitespace-nowrap">
              Paid: ₹{paid.toLocaleString("en-IN")}
            </span>
          )}
          {estimated > 0 && balance > 0 && (
            <span className="text-[11px] text-red-600 font-medium whitespace-nowrap">
              Bal: ₹{balance.toLocaleString("en-IN")}
            </span>
          )}
          {order.deliveryDate && (
            <span className="text-[11px] text-muted ml-auto flex items-center gap-0.5 whitespace-nowrap">
              <Calendar className="h-3 w-3 shrink-0" />
              {formatDate(order.deliveryDate)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

// ─── OrderMobileList ──────────────────────────────────────────────────────────

export function OrderMobileList({
  orders,
  total,
  page,
  limit,
  isLoading,
  isFetching,
  error,
  hasFilters,
  buildReturnUrl,
  onPageChange,
}: OrderMobileListProps) {
  // First-ever load → show skeletons
  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <OrderCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="rounded-xl border border-danger/30 bg-danger/5 p-6 text-center space-y-2">
        <AlertCircle className="h-6 w-6 text-danger mx-auto" />
        <p className="text-sm font-medium text-danger">Failed to load orders</p>
        <p className="text-xs text-muted">{error.message}</p>
      </div>
    );
  }

  // Empty state
  if (orders.length === 0) {
    return (
      <div className="rounded-xl border bg-surface p-10 text-center space-y-2">
        <PackageSearch className="h-7 w-7 text-muted mx-auto" />
        <p className="text-sm font-medium">
          {hasFilters ? "No orders match your filters" : "No orders found"}
        </p>
        {hasFilters && (
          <p className="text-xs text-muted">Try adjusting your search or status filter.</p>
        )}
      </div>
    );
  }

  const returnUrl = buildReturnUrl();

  return (
    <div className="space-y-3">
      {/* Card list — dims during page/filter transitions */}
      <div
        className={cn(
          "flex flex-col gap-3 transition-opacity duration-150",
          isFetching && "opacity-50 pointer-events-none"
        )}
      >
        {orders.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            href={`/dashboard/orders/${order.id}?from=orders&returnTo=${encodeURIComponent(returnUrl)}`}
          />
        ))}
      </div>

      {/* Pagination */}
      <Pagination
        page={page}
        total={total}
        limit={limit}
        onPageChange={onPageChange}
      />
    </div>
  );
}
