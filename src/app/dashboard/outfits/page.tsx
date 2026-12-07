"use client";

import { DashboardHeader } from "@/app/dashboard/dashboard-header";
import { DashboardLoading } from "@/app/dashboard/dashboard-loading";

import { Suspense } from "react";
import { useState, useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { FilterChip } from "@/components/filter-chip";
import {
  Calendar as CalendarIcon,
  AlertTriangle,
  Clock,
  Layers,
  Palette,
  Scissors,
  PackageCheck,
} from "lucide-react";
import { ImageViewer } from "@/components/image-viewer";
import { formatStatus } from "@/lib/utils";
import { usePermissions } from "@/hooks/use-permissions";
import { formatStatusShort, ALL_OUTFIT_STATUSES } from "@/components/outfit-status-badge";
import { DesktopOutfitTable } from "./_components/desktop-outfit-table";
import { MobileOutfitList } from "./_components/mobile-outfit-list";
import type { OutfitListItem } from "./_components/outfit-list-types";
import { SearchInput } from "@/components/ui/searchInput";

const DEFAULT_LIMIT = 25;
const DESIGN_STATUSES = [
  "DRAFT",
  "DESIGN_IN_PROGRESS",
  "WAITING_FOR_REFERENCES",
];
const IN_PRODUCTION_STATUSES = [
  "WAITING_FOR_DEPENDENCIES",
  "PATTERN_DRAFTING",
  "MAGGAM_WORK",
  "MAGGAM_REVIEW",
  "MAGGAM_REVIEWED",
  "FABRIC_CUTTING",
  "STITCHING",
];
const READY_TO_DELIVERY_STATUSES = [
  "PRODUCTION_COMPLETED",
  "TRIAL",
  "ALTERATION",
  "QC",
  "READY_FOR_DELIVERY",
  "DELIVERED",
];

export default function OutfitsPage() {
  return (
    <Suspense fallback={<DashboardLoading variant="list" />}>
      <OutfitsPageContent />
    </Suspense>
  );
}

function OutfitsPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isMaster } = usePermissions();

  // ── Filter state (initialised from URL) ────────────────────────────────────
  const [status, setStatus] = useState(
    (searchParams.get("status") || "")
      .split(",")
      .map((v) => v.toUpperCase())
      .filter((v) => v && v !== "ALL")
      .join(",")
  );
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [deadline, setDeadline] = useState(searchParams.get("deadline") || "");
  const [priorityFilter, setPriorityFilter] = useState(searchParams.get("priority") || "");
  const [customDate, setCustomDate] = useState<Date | undefined>(
    searchParams.get("customDate") ? new Date(searchParams.get("customDate")!) : undefined
  );
  const [page, setPage] = useState(Number(searchParams.get("page")) || 1);
  const [limit, setLimit] = useState(Number(searchParams.get("limit")) || DEFAULT_LIMIT);

  // ── URL sync ────────────────────────────────────────────────────────────────
  const syncToUrl = useCallback((overrides: Record<string, string | undefined> = {}) => {
    const next: Record<string, string> = {
      status: overrides.status !== undefined ? overrides.status : status,
      search: overrides.search !== undefined ? overrides.search : search,
      deadline: overrides.deadline !== undefined ? overrides.deadline : deadline,
      priority: overrides.priority !== undefined ? overrides.priority : priorityFilter,
      customDate: overrides.customDate !== undefined ? overrides.customDate : (customDate?.toISOString() ?? ""),
      page: overrides.page !== undefined ? overrides.page : String(page),
      limit: overrides.limit !== undefined ? overrides.limit : String(limit),
    };
    const params = new URLSearchParams();
    if (next.status && next.status !== "all") params.set("status", next.status.toLowerCase());
    if (next.search) params.set("search", next.search);
    if (next.deadline) params.set("deadline", next.deadline);
    if (next.priority) params.set("priority", next.priority);
    if (next.customDate) params.set("customDate", next.customDate);
    if (Number(next.page) > 1) params.set("page", next.page);
    if (Number(next.limit) !== DEFAULT_LIMIT) params.set("limit", next.limit);
    const qs = params.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  }, [status, search, deadline, priorityFilter, customDate, page, limit, pathname, router]);

  // ── Image viewer ────────────────────────────────────────────────────────────
  const [viewerImages, setViewerImages] = useState<{ id: string; url: string }[]>([]);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);

  function openViewer(images: { id: string; url: string }[], index = 0) {
    setViewerImages(images);
    setViewerIndex(index);
    setViewerOpen(true);
  }

  // ── Data fetching ───────────────────────────────────────────────────────────
  const queryKey = useMemo(
    () => ["outfits", status, search, deadline, priorityFilter, customDate?.toISOString(), page, limit],
    [status, search, deadline, priorityFilter, customDate, page, limit]
  );

  const { data, isLoading, isFetching, error } = useQuery({
    queryKey,
    // Keep stale data visible during page/filter transitions
    placeholderData: (prev) => prev,
    queryFn: async () => {
      const params = new URLSearchParams();
      if (status && status !== "all") params.set("status", status);
      if (search) params.set("search", search);
      if (priorityFilter) params.set("priority", priorityFilter);
      params.set("includeStatusCounts", "1");
      if (deadline) {
        params.set("deadline", deadline);
      } else if (customDate) {
        params.set("deadline", "custom");
        params.set("deadlineDate", customDate.toISOString());
      }
      params.set("page", String(page));
      params.set("limit", String(limit));
      const res = await fetch(`/api/outfits?${params}`);
      if (!res.ok) throw new Error("Failed to fetch outfits");
      return res.json();
    },
  });

  const outfits = (data?.outfits ?? []) as OutfitListItem[];
  const total = data?.total ?? 0;
  const statusCounts = data?.statusCounts ?? {};
  const totalOutfits = Object.values(statusCounts).reduce(
    (sum: number, value: unknown) => sum + Number(value || 0),
    0
  );
  const hasFilters = !!(status || search || deadline || customDate || priorityFilter);
  const typedError = error as Error | null;

  // ── Filter setters ──────────────────────────────────────────────────────────
  function handleStatus(v: string) {
    const selected = status.split(",").filter(Boolean);
    const next = selected.includes(v) ? selected.filter((s) => s !== v) : [...selected, v];
    const nextStatus = next.join(",");
    setStatus(nextStatus);
    setPage(1);
    syncToUrl({ status: nextStatus, page: "1" });
  }
  function clearStatus() { setStatus(""); setPage(1); syncToUrl({ status: "", page: "1" }); }
  function handleStatusGroup(statuses: string[]) {
    const nextStatus = statuses.join(",");
    setStatus(nextStatus);
    setPage(1);
    syncToUrl({ status: nextStatus, page: "1" });
  }
  function handleSearch(v: string) { setSearch(v); setPage(1); syncToUrl({ search: v, page: "1" }); }
  function handleDeadline(v: string) { setDeadline(v); setCustomDate(undefined); setPage(1); syncToUrl({ deadline: v, customDate: "", page: "1" }); }
  function handlePriority(v: string) { setPriorityFilter(v); setPage(1); syncToUrl({ priority: v, page: "1" }); }
  function handleCustomDate(d: Date | undefined) {
    setCustomDate(d); setDeadline(""); setPage(1);
    syncToUrl({ customDate: d?.toISOString() ?? "", deadline: "", page: "1" });
  }
  function handlePageChange(p: number) { setPage(p); syncToUrl({ page: String(p) }); }
  function handlePageSizeChange(size: number) {
    setLimit(size); setPage(1);
    syncToUrl({ limit: String(size), page: "1" });
  }
  function clearAll() {
    setStatus(""); setSearch(""); setDeadline(""); setCustomDate(undefined); setPriorityFilter(""); setPage(1);
    router.replace(pathname, { scroll: false });
  }

  const buildReturnUrl = useCallback(() => {
    const params = new URLSearchParams();
    if (status && status !== "all") params.set("status", status.toLowerCase());
    if (search) params.set("search", search);
    if (deadline) params.set("deadline", deadline);
    if (priorityFilter) params.set("priority", priorityFilter);
    if (customDate) params.set("customDate", customDate.toISOString());
    if (page > 1) params.set("page", String(page));
    if (limit !== DEFAULT_LIMIT) params.set("limit", String(limit));
    const qs = params.toString();
    return `/dashboard/outfits${qs ? `?${qs}` : ""}`;
  }, [status, search, deadline, priorityFilter, customDate, page, limit]);

  // ── UI helpers ──────────────────────────────────────────────────────────────
  const DEADLINE_PILLS = [
    { value: "overdue", label: "Overdue", icon: <AlertTriangle className="h-3 w-3" />, className: "text-red-600 border-red-300 bg-red-50 hover:bg-red-100 data-[active=true]:bg-red-600 data-[active=true]:text-white data-[active=true]:border-red-600" },
    { value: "today", label: "Today", icon: <Clock className="h-3 w-3" />, className: "text-amber-600 border-amber-300 bg-amber-50 hover:bg-amber-100 data-[active=true]:bg-amber-500 data-[active=true]:text-white data-[active=true]:border-amber-500" },
    { value: "tomorrow", label: "Tomorrow", icon: <CalendarIcon className="h-3 w-3" />, className: "text-blue-600 border-blue-300 bg-blue-50 hover:bg-blue-100 data-[active=true]:bg-blue-600 data-[active=true]:text-white data-[active=true]:border-blue-600" },
    { value: "week", label: "This Week", icon: <CalendarIcon className="h-3 w-3" />, className: "text-violet-600 border-violet-300 bg-violet-50 hover:bg-violet-100 data-[active=true]:bg-violet-600 data-[active=true]:text-white data-[active=true]:border-violet-600" },
  ];

  const selectedStatuses = status.split(",").filter((v) => v && v !== "ALL");

  const statusFilter = (
    <Popover>
      <PopoverTrigger asChild>
        <FilterChip
          aria-label="Filter by status"
          active={selectedStatuses.length > 0}
        >
          {selectedStatuses.length === 0
            ? "All Statuses"
            : selectedStatuses.length === 1
              ? formatStatusShort(selectedStatuses[0])
              : `${selectedStatuses.length} statuses`}
        </FilterChip>
      </PopoverTrigger>
      <PopoverContent align="end" className="flex max-h-[min(50vh,18rem)] w-64 flex-col overflow-hidden rounded-xl p-0">
        <div className="sticky top-0 z-10 flex shrink-0 items-center justify-between border-b bg-background px-2 py-1.5">
          <p className="text-xs font-semibold text-muted">Filter by status</p>
          {selectedStatuses.length > 0 && (
            <button type="button" onClick={clearStatus} className="text-xs text-muted underline underline-offset-2">
              Clear
            </button>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto scrollbar-hide py-1">
          {ALL_OUTFIT_STATUSES.map((outfitStatus) => (
            <label
              key={outfitStatus}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-surface-secondary"
            >
              <Checkbox
                checked={selectedStatuses.includes(outfitStatus)}
                onCheckedChange={() => handleStatus(outfitStatus)}
              />
              <span>{formatStatus(outfitStatus)}</span>
            </label>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">

      {/* Header + filters — always visible, never re-mounts */}
      <DashboardHeader>
        <div className="flex items-center justify-between gap-5">
          <div className="shrink-0">
            <h1 className="text-xl font-bold leading-tight sm:text-2xl">Outfits</h1>
            <p className="text-xs text-muted">{total} total</p>
          </div>
          <SearchInput
            placeholder="Search outfits..."
            value={search}
            onChange={(value) => handleSearch(value)}
          />
        </div>

        <div className="mt-3 -mx-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:overflow-visible sm:px-0">
          <div className="flex w-max min-w-full flex-nowrap items-center gap-2 sm:w-full sm:min-w-0 sm:flex-wrap">
            <FilterChip
              active={!deadline && !customDate && !priorityFilter && (!status || status === "all")}
              onClick={() => {
                setDeadline(""); setCustomDate(undefined); setPriorityFilter(""); setStatus(""); setPage(1);
                syncToUrl({ deadline: "", customDate: "", priority: "", status: "", page: "1" });
              }}
            >
              All
            </FilterChip>

            {DEADLINE_PILLS.map((pill) => {
              const isActive = deadline === pill.value;
              return (
                <FilterChip
                  key={pill.value}
                  active={isActive}
                  showClearIcon
                  onClick={() => handleDeadline(isActive ? "" : pill.value)}
                  className={pill.className}
                >
                  {pill.icon}
                  {pill.label}
                </FilterChip>
              );
            })}

            <Popover>
              <PopoverTrigger asChild>
                <FilterChip
                  active={!!customDate}
                  showClearIcon
                  aria-label={customDate ? `Filter by date ${format(customDate, "dd MMM yyyy")}` : "Pick a date"}
                  onClick={() => handleCustomDate(undefined)}
                >
                  <CalendarIcon className="h-3 w-3" />
                  {customDate ? format(customDate, "dd MMM yyyy") : "Pick a date"}
                </FilterChip>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-auto overflow-hidden rounded-xl p-0">
                <Calendar mode="single" selected={customDate} onSelect={(d) => handleCustomDate(d)} initialFocus />
              </PopoverContent>
            </Popover>

            {statusFilter}

            {hasFilters && (
              <button onClick={clearAll} className="text-xs text-muted underline underline-offset-2">
                Clear filters
              </button>
            )}
          </div>
        </div>
      </DashboardHeader>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <button
          type="button"
          onClick={clearStatus}
          aria-pressed={selectedStatuses.length === 0}
          data-active={selectedStatuses.length === 0}
          className="w-full rounded-xl border bg-surface px-4 py-3 text-left space-y-1 transition-colors hover:bg-surface-secondary data-[active=true]:border-accent data-[active=true]:bg-accent/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <div className="flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 shrink-0 text-blue-600" />
            <p className="truncate text-[11px] text-muted">Total Outfits</p>
          </div>
          <p className="text-lg font-bold tracking-tight tabular-nums">
            {isLoading ? <span aria-hidden="true" className="skeleton-shimmer inline-block h-5 w-10 rounded bg-surface-secondary" /> : totalOutfits}
          </p>
        </button>
        <button
          type="button"
          onClick={() => handleStatusGroup(DESIGN_STATUSES)}
          aria-pressed={selectedStatuses.length === DESIGN_STATUSES.length && DESIGN_STATUSES.every((value) => selectedStatuses.includes(value))}
          data-active={selectedStatuses.length === DESIGN_STATUSES.length && DESIGN_STATUSES.every((value) => selectedStatuses.includes(value))}
          className="w-full rounded-xl border bg-surface px-4 py-3 text-left space-y-1 transition-colors hover:bg-surface-secondary data-[active=true]:border-accent data-[active=true]:bg-accent/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <div className="flex items-center gap-1.5">
            <Palette className="h-3.5 w-3.5 shrink-0 text-violet-600" />
            <p className="truncate text-[11px] text-muted">Design</p>
          </div>
          <p className="text-lg font-bold tracking-tight tabular-nums">
            {isLoading
              ? <span aria-hidden="true" className="skeleton-shimmer inline-block h-5 w-10 rounded bg-surface-secondary" />
              : DESIGN_STATUSES.reduce((sum, value) => sum + Number(statusCounts[value] || 0), 0)}
          </p>
        </button>
        <button
          type="button"
          onClick={() => handleStatusGroup(IN_PRODUCTION_STATUSES)}
          aria-pressed={IN_PRODUCTION_STATUSES.every((value) => selectedStatuses.includes(value))}
          data-active={IN_PRODUCTION_STATUSES.every((value) => selectedStatuses.includes(value))}
          className="w-full rounded-xl border bg-surface px-4 py-3 text-left space-y-1 transition-colors hover:bg-surface-secondary data-[active=true]:border-accent data-[active=true]:bg-accent/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <div className="flex items-center gap-1.5">
            <Scissors className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            <p className="truncate text-[11px] text-muted">In Production</p>
          </div>
          <p className="text-lg font-bold tracking-tight tabular-nums">
            {isLoading
              ? <span aria-hidden="true" className="skeleton-shimmer inline-block h-5 w-10 rounded bg-surface-secondary" />
              : IN_PRODUCTION_STATUSES.reduce(
                  (sum, value) => sum + Number(statusCounts[value] || 0),
                  0
                )}
          </p>
        </button>
        <button
          type="button"
          onClick={() => handleStatusGroup(READY_TO_DELIVERY_STATUSES)}
          aria-pressed={selectedStatuses.length === READY_TO_DELIVERY_STATUSES.length && READY_TO_DELIVERY_STATUSES.every((value) => selectedStatuses.includes(value))}
          data-active={selectedStatuses.length === READY_TO_DELIVERY_STATUSES.length && READY_TO_DELIVERY_STATUSES.every((value) => selectedStatuses.includes(value))}
          className="w-full rounded-xl border bg-surface px-4 py-3 text-left space-y-1 transition-colors hover:bg-surface-secondary data-[active=true]:border-accent data-[active=true]:bg-accent/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <div className="flex items-center gap-1.5">
            <PackageCheck className="h-3.5 w-3.5 shrink-0 text-green-600" />
            <p className="truncate text-[11px] text-muted">Finishing &amp; Delivery</p>
          </div>
          <p className="text-lg font-bold tracking-tight tabular-nums">
            {isLoading
              ? <span aria-hidden="true" className="skeleton-shimmer inline-block h-5 w-10 rounded bg-surface-secondary" />
              : READY_TO_DELIVERY_STATUSES.reduce((sum, value) => sum + Number(statusCounts[value] || 0), 0)}
          </p>
        </button>
      </div>

      {/* Desktop — always mounted */}
      <DesktopOutfitTable
        outfits={outfits}
        total={total}
        page={page}
        limit={limit}
        isLoading={isLoading}
        isFetching={isFetching}
        error={typedError}
        hasFilters={hasFilters}
        isMaster={isMaster}
        listQueryKey={queryKey}
        onSelectOutfit={(outfit) =>
          router.push(`/dashboard/outfits/${outfit.id}?from=outfits&returnTo=${encodeURIComponent(buildReturnUrl())}`)
        }
        onOpenMaterial={(images) => openViewer(images, 0)}
        onPageChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
      />

      {/* Mobile — always mounted */}
      <MobileOutfitList
        outfits={outfits}
        total={total}
        page={page}
        limit={limit}
        isLoading={isLoading}
        isFetching={isFetching}
        error={typedError}
        hasFilters={hasFilters}
        isMaster={isMaster}
        listQueryKey={queryKey}
        getOutfitHref={(outfit) =>
          `/dashboard/outfits/${outfit.id}?from=outfits&returnTo=${encodeURIComponent(buildReturnUrl())}`
        }
        onOpenMaterial={(images) => openViewer(images, 0)}
        onPageChange={handlePageChange}
      />

      <ImageViewer
        images={viewerImages}
        initialIndex={viewerIndex}
        open={viewerOpen}
        onClose={() => setViewerOpen(false)}
      />
    </div>
  );
}
