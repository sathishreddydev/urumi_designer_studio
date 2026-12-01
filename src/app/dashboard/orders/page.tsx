"use client";

import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import { FilterChip } from "@/components/filter-chip";
import { Pagination } from "@/components/pagination";
import { Search, Calendar } from "lucide-react";
import { formatDate } from "@/lib/utils";
import Link from "next/link";
import { SearchInput } from "@/components/ui/searchInput";
const LIMIT = 20;

const ORDER_STATUS_CHIPS = [
  "Active",
  "In Design",
  "production",
  "Trial/QC",
  "Ready For Delivery",
  "Completed",
] as const;
type OrderStatusChip = (typeof ORDER_STATUS_CHIPS)[number];

const ORDER_STATUS_CHIP_LABELS: Record<OrderStatusChip, string> = {
  Active: "Active",
  "In Design": "In Design",
  production: "Production",
  "Trial/QC": "Trial/QC",
  "Ready For Delivery": "Ready For Delivery",
  Completed: "Completed",
};

export default function OrdersPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [page, setPage] = useState(Number(searchParams.get("page")) || 1);

  const syncToUrl = useCallback((overrides: Record<string, string> = {}) => {
    const next = {
      search: overrides.search !== undefined ? overrides.search : search,
      status: overrides.status !== undefined ? overrides.status : status,
      page: overrides.page !== undefined ? overrides.page : String(page),
    };
    const params = new URLSearchParams();
    if (next.search) params.set("search", next.search);
    if (next.status && next.status !== "all") params.set("status", next.status);
    if (Number(next.page) > 1) params.set("page", next.page);
    const qs = params.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  }, [search, status, page, pathname, router]);

  const { data, isLoading } = useQuery({
    queryKey: ["orders", search, status, page],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (status && status !== "all") params.set("status", status);
      params.set("page", String(page));
      params.set("limit", String(LIMIT));
      const res = await fetch(`/api/orders?${params}`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const hasFilters = search || status;

  function handleStatus(value: string) {
    const nextStatus = status === value ? "" : value;
    setStatus(nextStatus);
    setPage(1);
    syncToUrl({ status: nextStatus, page: "1" });
  }

  function clearFilters() {
    setSearch("");
    setStatus("");
    setPage(1);
    router.replace(pathname, { scroll: false });
  }

  function buildReturnUrl() {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status && status !== "all") params.set("status", status);
    if (page > 1) params.set("page", String(page));
    const qs = params.toString();
    return `/dashboard/orders${qs ? `?${qs}` : ""}`;
  }

  return (
    <div className="space-y-4">
      <div className="sticky top-0 z-30 -mx-4 border-b bg-background/95 px-4 pb-3 pt-2 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-background/85 sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-0 sm:shadow-none sm:backdrop-blur-none">
        <div className="flex items-center justify-between gap-5">
          <div className="shrink-0">
            <h1 className="text-xl font-bold leading-tight sm:text-2xl">Orders</h1>
            <p className="text-xs text-muted-foreground">{data?.total || 0} total</p>
          </div>

          <SearchInput
            placeholder="Search orders..."
            value={search}
            onChange={(value) => { setSearch(value); setPage(1); syncToUrl({ search: value, page: "1" }); }}
          />
        </div>

        <div className="mt-3 -mx-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:overflow-visible sm:px-0">
          <div className="flex w-max min-w-full flex-nowrap items-center gap-2 sm:w-full sm:min-w-0 sm:flex-wrap">
            <FilterChip
              active={!status || status === "all"}
              onClick={() => handleStatus("")}
            >
              All
            </FilterChip>
            {ORDER_STATUS_CHIPS.map((orderStatus: OrderStatusChip) => (
              <FilterChip
                key={orderStatus}
                active={status === orderStatus}
                showClearIcon
                title={ORDER_STATUS_CHIP_LABELS[orderStatus]}
                onClick={() => handleStatus(orderStatus)}
              >
                {ORDER_STATUS_CHIP_LABELS[orderStatus]}
              </FilterChip>
            ))}
            {hasFilters && (
              <button type="button" onClick={clearFilters} className="shrink-0 text-xs text-muted-foreground underline underline-offset-2">
                Clear filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : data?.orders?.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground text-sm">
            {hasFilters ? "No orders match your filters" : "No orders found"}
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block rounded-lg border bg-card overflow-x-auto">
            <DataTable<any>
              ariaLabel="Orders"
              rows={data.orders}
              getRowKey={(order) => order.id}
              tableClassName="min-w-[600px] text-xs"
              rowClassName="cursor-pointer hover:bg-muted/30"
              onRowAction={(order) =>
                router.push(`/dashboard/orders/${order.id}?from=orders&returnTo=${encodeURIComponent(buildReturnUrl())}`)
              }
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
                      <p className="text-[10px] text-muted-foreground">{order.customerMobile}</p>
                    </>
                  ),
                },
                {
                  id: "status",
                  header: "Status",
                  renderCell: (order) => (
                    <OutfitStatusBadge
                      status={order.status}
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
                  renderCell: (order) => `₹${(order.totalPaid || 0).toLocaleString("en-IN")}`,
                },
                {
                  id: "balance",
                  header: "Balance",
                  headerClassName: "text-right",
                  cellClassName: "text-right whitespace-nowrap",
                  renderCell: (order) => {
                    const estimated = Number(order.estimatedAmount) || 0;
                    const balance = estimated - (order.totalPaid || 0);
                    return (
                      <span className={balance > 0 ? "text-red-600 font-medium" : "text-green-600 font-medium"}>
                        {estimated > 0 ? `₹${Math.max(0, balance).toLocaleString("en-IN")}` : "—"}
                      </span>
                    );
                  },
                },
                {
                  id: "delivery",
                  header: "Delivery",
                  cellClassName: "text-muted-foreground text-xs whitespace-nowrap",
                  renderCell: (order) => formatDate(order.deliveryDate),
                },
              ]}
            />
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden flex flex-col gap-3">
            {data.orders.map((order: any) => {
              const estimated = Number(order.estimatedAmount) || 0;
              const paid = order.totalPaid || 0;
              const balance = estimated - paid;
              return (
                <Link key={order.id} href={`/dashboard/orders/${order.id}?from=orders&returnTo=${encodeURIComponent(buildReturnUrl())}`} className="block">
                  <div className="rounded-xl border bg-card shadow-sm p-4 active:scale-[0.99] transition-all hover:shadow-md">
                    {/* Top row: order number + status badge */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-sm truncate">{order.orderNumber}</p>
                        <p className="text-xs text-muted-foreground truncate">{order.customerName}</p>
                      </div>
                      <OutfitStatusBadge status={order.status} responsive={false} className="text-[10px] shrink-0 max-w-[120px] truncate" />
                    </div>

                    {/* Bottom row: financials + delivery */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      {estimated > 0 && (
                        <span className="text-[11px] text-muted-foreground whitespace-nowrap">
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
                        <span className="text-[11px] text-muted-foreground ml-auto flex items-center gap-0.5 whitespace-nowrap">
                          <Calendar className="h-3 w-3 shrink-0" />
                          {formatDate(order.deliveryDate)}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          <Pagination page={page} total={data?.total || 0} limit={LIMIT} onPageChange={(p) => { setPage(p); syncToUrl({ page: String(p) }); }} />
        </>
      )}
    </div>
  );
}
