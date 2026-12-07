"use client";

import { DashboardHeader } from "@/app/dashboard/dashboard-header";
import { DashboardLoading } from "@/app/dashboard/dashboard-loading";

import { Suspense } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useMemo, useCallback } from "react";
import { useSearchParams, usePathname } from "next/navigation";
import { formatStatus } from "@/lib/utils";
import {
  ChevronDown,
  ClipboardList,
  Sparkles,
  Scissors,
  CheckCircle2,
} from "lucide-react";
import { usePermissions } from "@/hooks/use-permissions";
import { ImageViewer } from "@/components/image-viewer";
import { FilterChip } from "@/components/filter-chip";
import { SearchInput } from "@/components/ui/searchInput";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { OutfitStatusBadge, PRODUCTION_STATUSES } from "@/components/outfit-status-badge";
import { ProductionDesktopTable } from "./_components/production-desktop-table";
import { ProductionMobileList } from "./_components/production-mobile-list";
import type { ProductionOutfit, BulkTransitions } from "./_components/production-types";
import type { Role } from "@/lib/permissions";

type ProductionStatus = (typeof PRODUCTION_STATUSES)[number];

const PRODUCTION_STATUS_GROUPS: { label: string; statuses: readonly ProductionStatus[] }[] = [
  { label: "Preparation", statuses: ["WAITING_FOR_DEPENDENCIES", "PRODUCTION_READY", "PATTERN_DRAFTING"] },
  { label: "Maggam",      statuses: ["MAGGAM_WORK", "MAGGAM_REVIEW", "MAGGAM_REVIEWED"] },
  { label: "Stitching",   statuses: ["FABRIC_CUTTING", "STITCHING"] },
  { label: "Completed",   statuses: ["PRODUCTION_COMPLETED"] },
];

export default function ProductionPage() {
  return (
    <Suspense fallback={<DashboardLoading variant="list" />}>
      <ProductionPageContent />
    </Suspense>
  );
}

function ProductionPageContent() {
  const queryClient = useQueryClient();
  const { role, session } = usePermissions();
  const pathname     = usePathname();
  const searchParams = useSearchParams();

  const [pendingId,       setPendingId]       = useState<string | null>(null);
  const [search,          setSearch]          = useState(searchParams.get("search") || "");
  const [statusFilter,    setStatusFilter]    = useState((searchParams.get("status") || "").toUpperCase());
  const [priorityFilter,  setPriorityFilter]  = useState(searchParams.get("priority") || "");

  // ── URL sync ────────────────────────────────────────────────────────────────
  const syncToUrl = useCallback((overrides: Record<string, string> = {}) => {
    const next = {
      search:   overrides.search   !== undefined ? overrides.search   : search,
      status:   overrides.status   !== undefined ? overrides.status   : statusFilter,
      priority: overrides.priority !== undefined ? overrides.priority : priorityFilter,
    };
    const params = new URLSearchParams();
    if (next.search)   params.set("search", next.search);
    if (next.status)   params.set("status", next.status.toLowerCase());
    if (next.priority) params.set("priority", next.priority);
    const qs = params.toString();
    window.history.replaceState(null, "", `${pathname}${qs ? `?${qs}` : ""}`);
  }, [search, statusFilter, priorityFilter, pathname]);

  // ── Image viewer ────────────────────────────────────────────────────────────
  const [viewerImages, setViewerImages] = useState<{ id: string; url: string }[]>([]);
  const [viewerIndex,  setViewerIndex]  = useState(0);
  const [viewerOpen,   setViewerOpen]   = useState(false);

  function openViewer(images: { id: string; url: string }[]) {
    setViewerImages(images);
    setViewerIndex(0);
    setViewerOpen(true);
  }

  // ── Build return URL (memoized) ─────────────────────────────────────────────
  const buildReturnUrl = useCallback(() => {
    const params = new URLSearchParams();
    if (search)        params.set("search", search);
    if (statusFilter)  params.set("status", statusFilter.toLowerCase());
    if (priorityFilter)params.set("priority", priorityFilter);
    const qs = params.toString();
    return `/dashboard/production${qs ? `?${qs}` : ""}`;
  }, [search, statusFilter, priorityFilter]);

  // ── Data fetching ───────────────────────────────────────────────────────────
  const { data, isLoading, isFetching, error } = useQuery({
    queryKey: ["production-outfits", search, priorityFilter],
    placeholderData: (prev) => prev,
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set("status", "production");
      params.set("limit", "200");
      params.set("includeStatusCounts", "1");
      if (search)         params.set("search", search);
      if (priorityFilter) params.set("priority", priorityFilter);
      const res = await fetch(`/api/outfits?${params}`);
      if (!res.ok) throw new Error("Failed to fetch production outfits");
      const result = await res.json();
      return {
        outfits: (result.outfits || []) as ProductionOutfit[],
        statusCounts: (result.statusCounts || {}) as Record<string, number>,
      };
    },
  });

  const typedError = error as Error | null;

  // ── Client-side filter (role + status) ────────────────────────────────────
  const selectedStatuses = useMemo(
    () => statusFilter.split(",").filter(Boolean),
    [statusFilter]
  );

  const outfits = useMemo<ProductionOutfit[]>(() => {
    const raw = data?.outfits ?? [];
    return raw.filter((outfit) => {
      if (role === "MASTER" && outfit.masterId && outfit.masterId !== session?.id) return false;
      if (selectedStatuses.length > 0 && !selectedStatuses.includes(outfit.status)) return false;
      return true;
    });
  }, [data, role, session?.id, selectedStatuses]);

  const statusCounts = data?.statusCounts ?? {};
  const hasFilters = !!(search || statusFilter || priorityFilter);

  // ── Bulk transitions ───────────────────────────────────────────────────────
  const outfitIds = useMemo(() => outfits.map((o) => o.id), [outfits]);

  const { data: bulkTransitionsData } = useQuery({
    queryKey: ["bulk-transitions-production", outfitIds],
    queryFn: async () => {
      if (outfitIds.length === 0) return {};
      const res = await fetch("/api/outfits/transitions/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outfitIds }),
      });
      if (!res.ok) return {};
      const d = await res.json();
      return d.transitions as BulkTransitions;
    },
    enabled: outfitIds.length > 0,
  });

  const bulkTransitions: BulkTransitions = bulkTransitionsData ?? {};

  // ── Transition mutation ────────────────────────────────────────────────────
  const transitionMutation = useMutation({
    mutationFn: async ({ id, newStatus, _key }: { id: string; newStatus: string; _key?: string }) => {
      setPendingId(_key ?? id);
      const res = await fetch(`/api/outfits/${id}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newStatus }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["production-outfits"] });
      queryClient.invalidateQueries({ queryKey: ["bulk-transitions-production"] });
    },
    onError: (err: Error) => {
      import("@/hooks/use-toast").then(({ toast }) =>
        toast({ variant: "destructive", title: "Transition failed", description: err.message })
      );
    },
    onSettled: () => setPendingId(null),
  });

  function handleTransition(outfitId: string, newStatus: string) {
    transitionMutation.mutate({ id: outfitId, newStatus, _key: `${outfitId}_${newStatus}` });
  }

  // ── Filter handlers ────────────────────────────────────────────────────────
  function handleStatus(value: string) {
    const selected = statusFilter.split(",").filter(Boolean);
    const next = selected.includes(value)
      ? selected.filter((s) => s !== value)
      : [...selected, value];
    const nextStatus = next.join(",");
    setStatusFilter(nextStatus);
    syncToUrl({ status: nextStatus });
  }

  function handleStatusGroup(statuses: readonly ProductionStatus[]) {
    const isSelected =
      selectedStatuses.length === statuses.length &&
      statuses.every((status) => selectedStatuses.includes(status));
    const nextStatus = isSelected ? "" : statuses.join(",");
    setStatusFilter(nextStatus);
    syncToUrl({ status: nextStatus });
  }

  function clearStatusGroup(statuses: readonly ProductionStatus[]) {
    const toRemove = new Set<string>(statuses);
    const nextStatus = statusFilter.split(",").filter((s) => s && !toRemove.has(s)).join(",");
    setStatusFilter(nextStatus);
    syncToUrl({ status: nextStatus });
  }

  function clearFilters() {
    setSearch(""); setStatusFilter(""); setPriorityFilter("");
    syncToUrl({ search: "", status: "", priority: "" });
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">

      {/* Header + filters — always visible */}
      <DashboardHeader>
        <div className="flex items-center justify-between gap-5">
          <div className="shrink-0">
            <h1 className="text-xl font-bold leading-tight sm:text-2xl">
              {role === "MASTER" ? "My Production Cards" : "Production"}
            </h1>
            <p className="text-xs text-muted">{outfits.length} outfit{outfits.length !== 1 ? "s" : ""}</p>
          </div>
          <SearchInput
            placeholder="Search by outfit, customer or order..."
            value={search}
            onChange={(value) => { setSearch(value); syncToUrl({ search: value }); }}
          />
        </div>

        <div className="mt-3 -mx-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:overflow-visible sm:px-0">
          <div className="flex w-max min-w-full flex-nowrap items-center gap-2 sm:w-full sm:min-w-0 sm:flex-wrap">
            {PRODUCTION_STATUS_GROUPS.map((group) => {
              const selectedCount = group.statuses.filter((s) => selectedStatuses.includes(s)).length;
              return (
                <Popover key={group.label}>
                  <PopoverTrigger asChild>
                    <FilterChip active={selectedCount > 0} aria-label={`Filter ${group.label} stages`}>
                      {group.label}
                      {selectedCount > 0 && (
                        <span className="ml-0.5 rounded-full bg-background/20 px-1.5 text-[10px]">
                          {selectedCount}
                        </span>
                      )}
                      <ChevronDown aria-hidden="true" className="h-3 w-3 opacity-70" />
                    </FilterChip>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-64 rounded-xl p-2">
                    <div className="flex items-center justify-between px-2 py-1.5">
                      <p className="text-xs font-semibold text-muted">{group.label}</p>
                      {selectedCount > 0 && (
                        <button type="button" onClick={() => clearStatusGroup(group.statuses)} className="text-xs text-muted underline underline-offset-2">
                          Clear
                        </button>
                      )}
                    </div>
                    {group.statuses.map((status) => (
                      <label key={status} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-surface-secondary">
                        <Checkbox checked={selectedStatuses.includes(status)} onCheckedChange={() => handleStatus(status)} />
                        <span>{formatStatus(status)}</span>
                      </label>
                    ))}
                  </PopoverContent>
                </Popover>
              );
            })}

            {hasFilters && (
              <button type="button" onClick={clearFilters} className="shrink-0 text-xs text-muted underline underline-offset-2">
                Clear filters
              </button>
            )}
          </div>
        </div>
      </DashboardHeader>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {PRODUCTION_STATUS_GROUPS.map((group, index) => {
          const Icon = [ClipboardList, Sparkles, Scissors, CheckCircle2][index];
          const count = group.statuses.reduce(
            (total, status) => total + Number(statusCounts[status] || 0),
            0
          );
          const isActive =
            selectedStatuses.length === group.statuses.length &&
            group.statuses.every((status) => selectedStatuses.includes(status));

          return (
            <button
              key={group.label}
              type="button"
              onClick={() => handleStatusGroup(group.statuses)}
              aria-pressed={isActive}
              data-active={isActive}
              className="w-full rounded-xl border bg-surface px-4 py-3 text-left space-y-1 transition-colors hover:bg-surface-secondary data-[active=true]:border-accent data-[active=true]:bg-accent/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <div className="flex items-center gap-1.5">
                <Icon className="h-3.5 w-3.5 shrink-0 text-accent" />
                <p className="truncate text-[11px] text-muted">{group.label}</p>
              </div>
              <p className="text-lg font-bold tracking-tight tabular-nums">
                {isLoading
                  ? <span aria-hidden="true" className="skeleton-shimmer inline-block h-5 w-10 rounded bg-surface-secondary" />
                  : count}
              </p>
            </button>
          );
        })}
      </div>

      {/* Desktop — always mounted */}
      <ProductionDesktopTable
        outfits={outfits}
        isLoading={isLoading}
        isFetching={isFetching}
        error={typedError}
        hasFilters={hasFilters}
        role={role}
        bulkTransitions={bulkTransitions}
        pendingId={pendingId}
        buildReturnUrl={buildReturnUrl}
        onOpenMaterial={openViewer}
        onTransition={handleTransition}
      />

      {/* Mobile — always mounted */}
      <ProductionMobileList
        outfits={outfits}
        isLoading={isLoading}
        isFetching={isFetching}
        error={typedError}
        hasFilters={hasFilters}
        role={role}
        bulkTransitions={bulkTransitions}
        pendingId={pendingId}
        buildReturnUrl={buildReturnUrl}
        onOpenMaterial={openViewer}
        onTransition={handleTransition}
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
