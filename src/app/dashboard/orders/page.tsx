"use client";

import { DashboardHeader } from "@/app/dashboard/dashboard-header";
import { DashboardLoading } from "@/app/dashboard/dashboard-loading";

import { Suspense } from "react";
import { useState, useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { AlertCircle, ChevronDown, Clock3, IndianRupee, ShoppingBag } from "lucide-react";
import { FilterChip } from "@/components/filter-chip";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SearchInput } from "@/components/ui/searchInput";
import { OrderDesktopTable } from "@/components/orders/order-desktop-table";
import { OrderMobileList } from "@/components/orders/order-mobile-list";
import type { OrderItem } from "@/components/orders/types";
import { IN_PROGRESS_ORDER_STATUSES } from "@/lib/order-statuses";

const DEFAULT_LIMIT = 25;

const ORDER_STATUS_CHIPS = [
  "Ready For Delivery",
  "Completed",
] as const;
type OrderStatusChip = (typeof ORDER_STATUS_CHIPS)[number];
type PaymentFilter = "" | "paid" | "balance";

const ORDER_STATUS_CHIP_LABELS: Record<OrderStatusChip, string> = {
  "Ready For Delivery": "Ready For Delivery",
  Completed: "Delivered",
};

export default function OrdersPage() {
  return (
    <Suspense fallback={<DashboardLoading variant="list" />}>
      <OrdersPageContent />
    </Suspense>
  );
}

function OrdersPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const initialStatus = searchParams.get("status") || "";
  const [status, setStatus] = useState(
    initialStatus === "In Progress"
      ? IN_PROGRESS_ORDER_STATUSES.join(",")
      : initialStatus === "all"
        ? ""
        : initialStatus
  );
  const initialPaymentFilter = searchParams.get("payment");
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>(
    initialPaymentFilter === "paid" || initialPaymentFilter === "balance"
      ? initialPaymentFilter
      : ""
  );
  const [page, setPage] = useState(Number(searchParams.get("page")) || 1);
  const [limit, setLimit] = useState(Number(searchParams.get("limit")) || DEFAULT_LIMIT);
  const selectedStatuses = useMemo(
    () => status.split(",").filter(Boolean),
    [status]
  );

  // ── URL sync ────────────────────────────────────────────────────────────────
  const syncToUrl = useCallback((overrides: Record<string, string> = {}) => {
    const next = {
      search: overrides.search !== undefined ? overrides.search : search,
      status: overrides.status !== undefined ? overrides.status : status,
      payment: overrides.payment !== undefined ? overrides.payment : paymentFilter,
      page: overrides.page !== undefined ? overrides.page : String(page),
      limit: overrides.limit !== undefined ? overrides.limit : String(limit),
    };
    const params = new URLSearchParams();
    if (next.search) params.set("search", next.search);
    if (next.status && next.status !== "all") params.set("status", next.status);
    if (next.payment) params.set("payment", next.payment);
    if (Number(next.page) > 1) params.set("page", next.page);
    if (Number(next.limit) !== DEFAULT_LIMIT) params.set("limit", next.limit);
    const qs = params.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  }, [search, status, paymentFilter, page, limit, pathname, router]);

  // ── Data fetching ───────────────────────────────────────────────────────────
  const { data, isLoading, isFetching, error } = useQuery({
    queryKey: ["orders", search, status, paymentFilter, page, limit],
    // Keep stale data visible while new page/filter loads — no full re-render
    placeholderData: (prev) => prev,
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (status && status !== "all") params.set("status", status);
      if (paymentFilter) params.set("payment", paymentFilter);
      params.set("page", String(page));
      params.set("limit", String(limit));
      const res = await fetch(`/api/orders?${params}`);
      if (!res.ok) throw new Error("Failed to fetch orders");
      return res.json();
    },
  });

  const orders = (data?.orders ?? []) as OrderItem[];
  const total = data?.total ?? 0;
  const inProgressCount = data?.inProgressCount ?? 0;
  const totalRevenue = data?.totalRevenue ?? 0;
  const pendingBalance = data?.pendingBalance ?? 0;
  const hasFilters = !!(search || status || paymentFilter);
  const typedError = error as Error | null;
  const inProgressSelectedCount = IN_PROGRESS_ORDER_STATUSES.filter((value) =>
    selectedStatuses.includes(value)
  ).length;

  // ── Handlers ────────────────────────────────────────────────────────────────
  function handleStatus(value: string) {
    const selected = selectedStatuses.includes(value)
      ? selectedStatuses.filter((item) => item !== value)
      : [...selectedStatuses, value];
    const next = selected.join(",");
    setStatus(next);
    setPage(1);
    syncToUrl({ status: next, page: "1" });
  }

  function handleInProgressGroup() {
    const isFullySelected =
      selectedStatuses.length === IN_PROGRESS_ORDER_STATUSES.length &&
      IN_PROGRESS_ORDER_STATUSES.every((value) => selectedStatuses.includes(value));
    const next = isFullySelected ? "" : IN_PROGRESS_ORDER_STATUSES.join(",");
    setStatus(next);
    setPage(1);
    syncToUrl({ status: next, page: "1" });
  }

  function clearInProgressStatuses() {
    const inProgressStatuses = new Set<string>(IN_PROGRESS_ORDER_STATUSES);
    const next = selectedStatuses.filter((value) => !inProgressStatuses.has(value)).join(",");
    setStatus(next);
    setPage(1);
    syncToUrl({ status: next, page: "1" });
  }

  function handlePaymentFilter(value: Exclude<PaymentFilter, "">) {
    const next: PaymentFilter = paymentFilter === value ? "" : value;
    setPaymentFilter(next);
    setPage(1);
    syncToUrl({ payment: next, page: "1" });
  }

  function clearFilters() {
    setSearch("");
    setStatus("");
    setPaymentFilter("");
    setPage(1);
    router.replace(pathname, { scroll: false });
  }

  const buildReturnUrl = useCallback(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status && status !== "all") params.set("status", status);
    if (paymentFilter) params.set("payment", paymentFilter);
    if (page > 1) params.set("page", String(page));
    if (limit !== DEFAULT_LIMIT) params.set("limit", String(limit));
    const qs = params.toString();
    return `/dashboard/orders${qs ? `?${qs}` : ""}`;
  }, [search, status, paymentFilter, page, limit]);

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
      <DashboardHeader>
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
            <FilterChip
              active={selectedStatuses.length === 0}
              onClick={() => {
                setStatus("");
                setPage(1);
                syncToUrl({ status: "", page: "1" });
              }}
            >
              All
            </FilterChip>

            <Popover>
              <PopoverTrigger asChild>
                <FilterChip
                  active={inProgressSelectedCount > 0}
                  aria-label="Filter in-progress order statuses"
                >
                  In Progress
                  {inProgressSelectedCount > 0 && (
                    <span className="ml-0.5 rounded-full bg-background/20 px-1.5 text-[10px]">
                      {inProgressSelectedCount}
                    </span>
                  )}
                  <ChevronDown aria-hidden="true" className="h-3 w-3 opacity-70" />
                </FilterChip>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-64 rounded-xl p-2">
                <div className="flex items-center justify-between px-2 py-1.5">
                  <p className="text-xs font-semibold text-muted">In Progress</p>
                  {inProgressSelectedCount > 0 && (
                    <button
                      type="button"
                      onClick={clearInProgressStatuses}
                      className="text-xs text-muted underline underline-offset-2"
                    >
                      Clear
                    </button>
                  )}
                </div>
                {IN_PROGRESS_ORDER_STATUSES.map((value) => (
                  <label
                    key={value}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-surface-secondary"
                  >
                    <Checkbox
                      checked={selectedStatuses.includes(value)}
                      onCheckedChange={() => handleStatus(value)}
                    />
                    <span>{value}</span>
                  </label>
                ))}
              </PopoverContent>
            </Popover>
            {ORDER_STATUS_CHIPS.map((s: OrderStatusChip) => (
              <FilterChip
                key={s}
                active={selectedStatuses.includes(s)}
                showClearIcon
                title={ORDER_STATUS_CHIP_LABELS[s]}
                onClick={() => handleStatus(s)}
              >
                {ORDER_STATUS_CHIP_LABELS[s]}
              </FilterChip>
            ))}
            <FilterChip
              active={paymentFilter === "paid"}
              showClearIcon
              onClick={() => handlePaymentFilter("paid")}
            >
              Paid
            </FilterChip>
            <FilterChip
              active={paymentFilter === "balance"}
              showClearIcon
              onClick={() => handlePaymentFilter("balance")}
            >
              Pending Balance
            </FilterChip>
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
      </DashboardHeader>

      {/* Stat cards */}
      {isLoading && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4" role="status" aria-label="Loading order totals">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} aria-hidden="true" className="space-y-2 rounded-xl border bg-surface px-4 py-3">
              <div className="skeleton-shimmer h-3 w-24 max-w-full rounded bg-surface-secondary" />
              <div className="skeleton-shimmer h-6 w-16 rounded bg-surface-secondary" />
            </div>
          ))}
        </div>
      )}
      {!isLoading && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {hasFilters && (
            <p className="col-span-full text-[11px] text-muted">
              Stats reflect the current search, status, and payment filters.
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
            onClick={handleInProgressGroup}
            aria-pressed={
              selectedStatuses.length === IN_PROGRESS_ORDER_STATUSES.length &&
              IN_PROGRESS_ORDER_STATUSES.every((value) => selectedStatuses.includes(value))
            }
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
          <button
            type="button"
            onClick={() => handlePaymentFilter("paid")}
            aria-label={`Show paid orders: ₹${totalRevenue.toLocaleString("en-IN")}`}
            aria-pressed={paymentFilter === "paid"}
            className={`w-full rounded-xl border bg-surface px-4 py-3 text-left space-y-1 transition-colors hover:bg-surface-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${paymentFilter === "paid" ? "border-accent" : ""
              }`}
          >
            <div className="flex items-center gap-1.5">
              <IndianRupee className="h-3.5 w-3.5 text-green-600 shrink-0" />
              <p className="text-[11px] text-muted truncate">Revenue Collected</p>
            </div>
            <p className="text-lg font-bold tracking-tight tabular-nums text-green-600">
              ₹{totalRevenue.toLocaleString("en-IN")}
            </p>
          </button>

          {/* Pending Balance */}
          <button
            type="button"
            onClick={() => handlePaymentFilter("balance")}
            aria-label={`Show orders with pending balance: ₹${pendingBalance.toLocaleString("en-IN")}`}
            aria-pressed={paymentFilter === "balance"}
            className={`w-full rounded-xl border bg-surface px-4 py-3 text-left space-y-1 transition-colors hover:bg-surface-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${paymentFilter === "balance" ? "border-accent" : ""
              }`}
          >
            <div className="flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 text-red-500 shrink-0" />
              <p className="text-[11px] text-muted truncate">Pending Balance</p>
            </div>
            <p className={`text-lg font-bold tracking-tight tabular-nums ${pendingBalance > 0 ? "text-red-600" : "text-green-600"}`}>
              ₹{pendingBalance.toLocaleString("en-IN")}
            </p>
          </button>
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
