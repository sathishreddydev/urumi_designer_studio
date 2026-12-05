"use client";

import { Suspense } from "react";
import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { FilterChip } from "@/components/filter-chip";
import { SearchInput } from "@/components/ui/searchInput";
import { OrderDesktopTable } from "@/components/orders/order-desktop-table";
import { OrderMobileList } from "@/components/orders/order-mobile-list";
import type { OrderItem } from "@/components/orders/types";
import { IndianRupee, ShoppingBag, AlertCircle, Clock3 } from "lucide-react";

const DEFAULT_LIMIT = 25;

const ORDER_STATUS_CHIPS = [
  "Active",
  "In Progress",
  "In Design",
  "production",
  "Trial/QC",
  "Ready For Delivery",
  "Completed",
] as const;
type OrderStatusChip = (typeof ORDER_STATUS_CHIPS)[number];

const ORDER_STATUS_CHIP_LABELS: Record<OrderStatusChip, string> = {
  Active:               "Active",
  "In Progress":        "In Progress",
  "In Design":          "In Design",
  production:           "Production",
  "Trial/QC":           "Trial/QC",
  "Ready For Delivery": "Ready For Delivery",
  Completed:            "Completed",
};

export default function OrdersPage() {
  return (
    <Suspense fallback={null}>
      <OrdersPageContent />
    </Suspense>
  );
}

function OrdersPageContent() {
  const router       = useRouter();
  const pathname     = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [page,   setPage]   = useState(Number(searchParams.get("page"))  || 1);
  const [limit,  setLimit]  = useState(Number(searchParams.get("limit")) || DEFAULT_LIMIT);

  // ── URL sync ────────────────────────────────────────────────────────────────
  const syncToUrl = useCallback((overrides: Record<string, string> = {}) => {
    const next = {
      search: overrides.search !== undefined ? overrides.search : search,
      status: overrides.status !== undefined ? overrides.status : status,
      page:   overrides.page   !== undefined ? overrides.page   : String(page),
      limit:  overrides.limit  !== undefined ? overrides.limit  : String(limit),
    };
    const params = new URLSearchParams();
    if (next.search) params.set("search", next.search);
    if (next.status && next.status !== "all") params.set("status", next.status);
    if (Number(next.page) > 1) params.set("page", next.page);
    if (Number(next.limit) !== DEFAULT_LIMIT) params.set("limit", next.limit);
    const qs = params.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  }, [search, status, page, limit, pathname, router]);

  // ── Data fetching ───────────────────────────────────────────────────────────
  const { data, isLoading, isFetching, error } = useQuery({
    queryKey: ["orders", search, status, page, limit],
    // Keep stale data visible while new page/filter loads — no full re-render
    placeholderData: (prev) => prev,
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (status && status !== "all") params.set("status", status);
      params.set("page",  String(page));
      params.set("limit", String(limit));
      const res = await fetch(`/api/orders?${params}`);
      if (!res.ok) throw new Error("Failed to fetch orders");
      return res.json();
    },
  });

  const orders     = (data?.orders ?? []) as OrderItem[];
  const total      = data?.total  ?? 0;
  const inProgressCount = data?.inProgressCount ?? 0;
  const totalRevenue   = data?.totalRevenue   ?? 0;
  const pendingBalance = data?.pendingBalance ?? 0;
  const hasFilters = !!(search || status);
  const typedError = error as Error | null;

  // ── Handlers ────────────────────────────────────────────────────────────────
  function handleStatus(value: string) {
    const next = status === value ? "" : value;
    setStatus(next);
    setPage(1);
    syncToUrl({ status: next, page: "1" });
  }

  function clearFilters() {
    setSearch("");
    setStatus("");
    setPage(1);
    router.replace(pathname, { scroll: false });
  }

  const buildReturnUrl = useCallback(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status && status !== "all") params.set("status", status);
    if (page > 1) params.set("page", String(page));
    if (limit !== DEFAULT_LIMIT) params.set("limit", String(limit));
    const qs = params.toString();
    return `/dashboard/orders${qs ? `?${qs}` : ""}`;
  }, [search, status, page, limit]);

  function handlePageChange(p: number) {
    setPage(p);
    syncToUrl({ page: String(p) });
  }

  function handlePageSizeChange(size: number) {
    setLimit(size);
    setPage(1);
    syncToUrl({ limit: String(size), page: "1" });
  }

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">

      {/* Header + filters — always visible, never re-mounts */}
      <div className="sticky top-0 z-30 -mx-4 border-b bg-background/95 px-4 pb-3 pt-2 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-background/85 sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-0 sm:shadow-none sm:backdrop-blur-none">
        <div className="flex items-center justify-between gap-5">
          <div className="shrink-0">
            <h1 className="text-xl font-bold leading-tight sm:text-2xl">Orders</h1>
            <p className="text-xs text-muted">{total} total</p>
          </div>
          <SearchInput
            placeholder="Search orders..."
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
              syncToUrl({ search: value, page: "1" });
            }}
          />
        </div>

        <div className="mt-3 -mx-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:overflow-visible sm:px-0">
          <div className="flex w-max min-w-full flex-nowrap items-center gap-2 sm:w-full sm:min-w-0 sm:flex-wrap">
            <FilterChip active={!status || status === "all"} onClick={() => handleStatus("")}>
              All
            </FilterChip>
            {ORDER_STATUS_CHIPS.map((s: OrderStatusChip) => (
              <FilterChip
                key={s}
                active={status === s}
                showClearIcon
                title={ORDER_STATUS_CHIP_LABELS[s]}
                onClick={() => handleStatus(s)}
              >
                {ORDER_STATUS_CHIP_LABELS[s]}
              </FilterChip>
            ))}
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="shrink-0 text-xs text-muted underline underline-offset-2"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Stat cards */}
      {!isLoading && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {hasFilters && (
            <p className="col-span-full text-[11px] text-muted">
              Stats reflect the current search and status filters.
            </p>
          )}
          {/* Total Orders */}
          <button
            type="button"
            onClick={() => handleStatus("")}
            aria-label={`Show all matching orders: ${total}`}
            className="w-full rounded-xl border bg-surface px-4 py-3 text-left space-y-1 transition-colors hover:bg-surface-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <div className="flex items-center gap-1.5">
              <ShoppingBag className="h-3.5 w-3.5 text-blue-500 shrink-0" />
              <p className="text-[11px] text-muted truncate">
                {hasFilters ? "Matching Orders" : "Total Orders"}
              </p>
            </div>
            <p className="text-lg font-bold tracking-tight tabular-nums">{total}</p>
          </button>

          {/* In Progress */}
          <button
            type="button"
            onClick={() => handleStatus("In Progress")}
            aria-label={`Show in-progress orders: ${inProgressCount}`}
            className="w-full rounded-xl border bg-surface px-4 py-3 text-left space-y-1 transition-colors hover:bg-surface-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <div className="flex items-center gap-1.5">
              <Clock3 className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              <p className="text-[11px] text-muted truncate">In Progress</p>
            </div>
            <p className="text-lg font-bold tracking-tight tabular-nums">{inProgressCount}</p>
          </button>

          {/* Total Revenue */}
          <div className="rounded-xl border bg-surface px-4 py-3 space-y-1">
            <div className="flex items-center gap-1.5">
              <IndianRupee className="h-3.5 w-3.5 text-green-600 shrink-0" />
              <p className="text-[11px] text-muted truncate">Revenue Collected</p>
            </div>
            <p className="text-lg font-bold tracking-tight tabular-nums text-green-600">
              ₹{totalRevenue.toLocaleString("en-IN")}
            </p>
          </div>

          {/* Pending Balance */}
          <div className="rounded-xl border bg-surface px-4 py-3 space-y-1">
            <div className="flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 text-red-500 shrink-0" />
              <p className="text-[11px] text-muted truncate">Pending Balance</p>
            </div>
            <p className={`text-lg font-bold tracking-tight tabular-nums ${pendingBalance > 0 ? "text-red-600" : "text-green-600"}`}>
              ₹{pendingBalance.toLocaleString("en-IN")}
            </p>
          </div>
        </div>
      )}

      {/* Desktop — always mounted, states handled inside the component */}
      <div className="hidden md:block">
        <OrderDesktopTable
          orders={orders}
          total={total}
          page={page}
          limit={limit}
          isLoading={isLoading}
          isFetching={isFetching}
          error={typedError}
          hasFilters={hasFilters}
          onRowClick={(order) =>
            router.push(
              `/dashboard/orders/${order.id}?from=orders&returnTo=${encodeURIComponent(buildReturnUrl())}`
            )
          }
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      </div>

      {/* Mobile — always mounted, states handled inside the component */}
      <div className="md:hidden">
        <OrderMobileList
          orders={orders}
          total={total}
          page={page}
          limit={limit}
          isLoading={isLoading}
          isFetching={isFetching}
          error={typedError}
          hasFilters={hasFilters}
          buildReturnUrl={buildReturnUrl}
          onPageChange={handlePageChange}
        />
      </div>

    </div>
  );
}
