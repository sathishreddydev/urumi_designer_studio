"use client";

import { AlertCircle, PackageSearch } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import { formatDate, cn } from "@/lib/utils";
import type { OrderItem } from "@/components/orders/types";

export type { OrderItem };

interface OrderDesktopTableProps {
  orders: OrderItem[];
  total: number;
  page: number;
  limit: number;
  isLoading: boolean;
  isFetching: boolean;
  error: Error | null;
  hasFilters: boolean;
  onRowClick: (order: OrderItem) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

// ─── Skeleton rows rendered inside <tbody> via renderEmptyState ───────────────

function SkeletonRows() {
  return (
    <div className="flex flex-col divide-y divide-border">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3 skeleton-shimmer">
          <div className="h-3 w-20 rounded bg-surface-secondary" />
          <div className="h-3 w-28 rounded bg-surface-secondary" />
          <div className="h-5 w-24 rounded-full bg-surface-secondary" />
          <div className="h-3 w-16 rounded bg-surface-secondary ml-auto" />
          <div className="h-3 w-16 rounded bg-surface-secondary" />
          <div className="h-3 w-16 rounded bg-surface-secondary" />
          <div className="h-3 w-20 rounded bg-surface-secondary" />
        </div>
      ))}
    </div>
  );
}

// ─── OrderDesktopTable ────────────────────────────────────────────────────────

export function OrderDesktopTable({
  orders,
  total,
  page,
  limit,
  isLoading,
  isFetching,
  error,
  hasFilters,
  onRowClick,
  onPageChange,
  onPageSizeChange,
}: OrderDesktopTableProps) {
  // renderEmptyState covers: first load, error, no results
  function renderEmptyState() {
    if (isLoading) return <SkeletonRows />;

    if (error) {
      return (
        <div className="flex flex-col items-center gap-2 py-14 text-center">
          <AlertCircle className="h-6 w-6 text-danger" />
          <p className="text-sm font-medium text-danger">Failed to load orders</p>
          <p className="text-xs text-muted">{error.message}</p>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center gap-2 py-14 text-center">
        <PackageSearch className="h-7 w-7 text-muted" />
        <p className="text-sm font-medium">
          {hasFilters ? "No orders match your filters" : "No orders found"}
        </p>
        {hasFilters && (
          <p className="text-xs text-muted">
            Try adjusting your search or status filter.
          </p>
        )}
      </div>
    );
  }

  return (
    // Dims during page/filter transitions; table structure stays mounted
    <div
      className={cn(
        "transition-opacity duration-150",
        isFetching && !isLoading && "opacity-60 pointer-events-none"
      )}
    >
      <DataTable<OrderItem>
        ariaLabel="Orders"
        rows={orders}
        getRowKey={(order) => order.id}
        tableClassName="min-w-[600px] text-xs"
        rowClassName="cursor-pointer hover:bg-surface-secondary/30"
        onRowAction={onRowClick}
        renderEmptyState={renderEmptyState}
        pagination="server"
        controlledPage={page}
        controlledPageSize={limit}
        controlledTotalPages={Math.ceil(total / limit) || 1}
        controlledTotal={total}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        columns={[
          {
            id: "order",
            header: "Order",
            isRowHeader: true,
            cellClassName: "font-medium whitespace-nowrap",
            renderCell: (order) => order.orderNumber,
          },
          {
            id: "customer",
            header: "Customer",
            cellClassName: "max-w-[160px]",
            renderCell: (order) => (
              <>
                <p className="truncate text-xs">{order.customerName}</p>
                <p className="text-[10px] text-muted">{order.customerMobile}</p>
              </>
            ),
          },
          {
            id: "status",
            header: "Status",
            renderCell: (order) => (
              <OutfitStatusBadge
                status={order.status === "Completed" ? "Delivered" : order.status}
                responsive={false}
                className="whitespace-nowrap text-xs"
              />
            ),
          },
          {
            id: "estimated",
            header: "Estimated",
            headerClassName: "text-right",
            cellClassName: "text-right font-medium whitespace-nowrap",
            renderCell: (order) => {
              const estimated = Number(order.estimatedAmount) || 0;
              return estimated > 0 ? `₹${estimated.toLocaleString("en-IN")}` : "—";
            },
          },
          {
            id: "paid",
            header: "Paid",
            headerClassName: "text-right",
            cellClassName: "text-right text-green-600 font-medium whitespace-nowrap",
            renderCell: (order) =>
              `₹${(order.totalPaid || 0).toLocaleString("en-IN")}`,
          },
          {
            id: "balance",
            header: "Balance",
            headerClassName: "text-right",
            cellClassName: "text-right whitespace-nowrap",
            renderCell: (order) => {
              const estimated = Number(order.estimatedAmount) || 0;
              const balance   = estimated - (order.totalPaid || 0);
              return (
                <span
                  className={
                    balance > 0
                      ? "text-red-600 font-medium"
                      : "text-green-600 font-medium"
                  }
                >
                  {estimated > 0
                    ? `₹${Math.max(0, balance).toLocaleString("en-IN")}`
                    : "—"}
                </span>
              );
            },
          },
          {
            id: "delivery",
            header: "Delivery",
            cellClassName: "text-muted text-xs whitespace-nowrap",
            renderCell: (order) => order.deliveryDate ? formatDate(order.deliveryDate) : "—",
          },
        ]}
      />
    </div>
  );
}
