"use client";

import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { OutfitStatusBadge, ORDER_STATUSES } from "@/components/outfit-status-badge";
import { Pagination } from "@/components/pagination";
import { Search, Calendar, X } from "lucide-react";
import { formatDate } from "@/lib/utils";
import Link from "next/link";
const LIMIT = 20;

const ORDER_STATUS_CHIP_LABELS: Record<(typeof ORDER_STATUSES)[number], string> = {
  Active: "Active",
  "In Design": "Design",
  "Production Ready": "Prod. Ready",
  "Waiting For Dependencies": "Waiting",
  "In Production": "Production",
  "Trial/QC": "Trial/QC",
  "Ready For Delivery": "Delivery",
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
      page:   overrides.page   !== undefined ? overrides.page   : String(page),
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
        <div className="flex items-center justify-between gap-3">
          <div className="shrink-0">
            <h1 className="text-xl font-bold leading-tight sm:text-2xl">Orders</h1>
            <p className="text-xs text-muted-foreground">{data?.total || 0} total</p>
          </div>
          <div className="relative min-w-0 flex-1 sm:max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search orders..."
              className="h-9 w-full rounded-full pl-9"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); syncToUrl({ search: e.target.value, page: "1" }); }}
            />
          </div>
        </div>

        <div className="mt-3 -mx-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:overflow-visible sm:px-0">
          <div className="flex w-max min-w-full flex-nowrap items-center gap-2 sm:w-full sm:min-w-0 sm:flex-wrap">
            <button
              type="button"
              data-active={!status || status === "all"}
              onClick={() => handleStatus("")}
              className="shrink-0 rounded-full border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors data-[active=true]:border-primary data-[active=true]:bg-primary data-[active=true]:text-primary-foreground sm:px-3 sm:py-1"
            >
              All
            </button>
            {ORDER_STATUSES.map((orderStatus) => (
              <button
                key={orderStatus}
                type="button"
                data-active={status === orderStatus}
                title={orderStatus}
                onClick={() => handleStatus(orderStatus)}
                className="shrink-0 rounded-full border border-border bg-background px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted data-[active=true]:border-primary data-[active=true]:bg-primary data-[active=true]:text-primary-foreground sm:px-3 sm:py-1"
              >
                {ORDER_STATUS_CHIP_LABELS[orderStatus]}
                {status === orderStatus && <X className="ml-0.5 inline h-3 w-3 opacity-70" />}
              </button>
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
          <div className="hidden md:block rounded-lg border overflow-x-auto">
            <table className="w-full text-xs min-w-[600px]">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left px-4 py-3 font-medium whitespace-nowrap">Order</th>
                  <th className="text-left px-4 py-3 font-medium">Customer</th>
                  <th className="text-left px-4 py-3 font-medium">Status</th>
                  <th className="text-right px-4 py-3 font-medium whitespace-nowrap">Estimated</th>
                  <th className="text-right px-4 py-3 font-medium whitespace-nowrap">Paid</th>
                  <th className="text-right px-4 py-3 font-medium whitespace-nowrap">Balance</th>
                  <th className="text-left px-4 py-3 font-medium whitespace-nowrap">Delivery</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.orders.map((order: any) => {
                  const estimated = Number(order.estimatedAmount) || 0;
                  const paid = order.totalPaid || 0;
                  const balance = estimated - paid;
                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-muted/30 cursor-pointer"
                      onClick={() => router.push(`/dashboard/orders/${order.id}?from=orders&returnTo=${encodeURIComponent(buildReturnUrl())}`)}
                    >
                      <td className="px-4 py-3 font-medium whitespace-nowrap">{order.orderNumber}</td>
                      <td className="px-4 py-3 max-w-[160px]">
                        <p className="text-xs truncate">{order.customerName}</p>
                        <p className="text-[10px] text-muted-foreground">{order.customerMobile}</p>
                      </td>
                      <td className="px-4 py-3">
                        <OutfitStatusBadge status={order.status} responsive={false} className="whitespace-nowrap text-xs" />
                      </td>
                      <td className="px-4 py-3 text-right font-medium whitespace-nowrap">
                        {estimated > 0 ? `₹${estimated.toLocaleString("en-IN")}` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right text-green-600 font-medium whitespace-nowrap">
                        ₹{paid.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <span className={balance > 0 ? "text-red-600 font-medium" : "text-green-600 font-medium"}>
                          {estimated > 0 ? `₹${Math.max(0, balance).toLocaleString("en-IN")}` : "—"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs whitespace-nowrap">
                        {formatDate(order.deliveryDate)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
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
