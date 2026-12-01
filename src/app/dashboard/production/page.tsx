"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useMemo, useCallback } from "react";
import { useSearchParams, usePathname } from "next/navigation";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { LoadingButton } from "@/components/ui/loading-button";
import { formatDate, formatStatus } from "@/lib/utils";
import { Shirt, Calendar, AlertTriangle, ImageOff, X, ChevronDown } from "lucide-react";
import { usePermissions } from "@/hooks/use-permissions";
import { ImageViewer } from "@/components/image-viewer";
import { getPriorityOption } from "@/components/outfit-form-fields";
import { OutfitTransitionButtons, type OutfitTransition } from "@/components/outfit-transition-buttons";
import { OutfitStatusBadge, PRODUCTION_STATUSES } from "@/components/outfit-status-badge";
import { FilterChip } from "@/components/filter-chip";
import { SearchInput } from "@/components/ui/searchInput";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type ProductionStatus = (typeof PRODUCTION_STATUSES)[number];

const PRODUCTION_STATUS_GROUPS: { label: string; statuses: readonly ProductionStatus[] }[] = [
  {
    label: "Preparation",
    statuses: ["WAITING_FOR_DEPENDENCIES", "PRODUCTION_READY", "PATTERN_DRAFTING"],
  },
  {
    label: "Maggam",
    statuses: ["MAGGAM_WORK", "MAGGAM_REVIEW", "MAGGAM_REVIEWED"],
  },
  {
    label: "Stitching",
    statuses: ["FABRIC_CUTTING", "STITCHING"],
  },
  {
    label: "Completed",
    statuses: ["PRODUCTION_COMPLETED"],
  },
];

export default function ProductionPage() {
  const queryClient = useQueryClient();
  const { role, session } = usePermissions();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [pendingId, setPendingId] = useState<string | null>(null);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [statusFilter, setStatusFilter] = useState((searchParams.get("status") || "").toUpperCase());
  const [priorityFilter, setPriorityFilter] = useState(searchParams.get("priority") || "");

  const syncToUrl = useCallback((overrides: Record<string, string> = {}) => {
    const next = {
      search: overrides.search !== undefined ? overrides.search : search,
      status: overrides.status !== undefined ? overrides.status : statusFilter,
      priority: overrides.priority !== undefined ? overrides.priority : priorityFilter,
    };
    const params = new URLSearchParams();
    if (next.search) params.set("search", next.search);
    if (next.status) params.set("status", next.status.toLowerCase());
    if (next.priority) params.set("priority", next.priority);
    const qs = params.toString();
    window.history.replaceState(null, "", `${pathname}${qs ? `?${qs}` : ""}`);
  }, [search, statusFilter, priorityFilter, pathname]);

  // Image viewer
  const [viewerImages, setViewerImages] = useState<{ id: string; url: string }[]>([]);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["production-outfits", search, priorityFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set("status", "production");
      params.set("limit", "200");
      if (search) params.set("search", search);
      if (priorityFilter) params.set("priority", priorityFilter);
      const res = await fetch(`/api/outfits?${params}`);
      if (!res.ok) return [];
      const d = await res.json();
      return d.outfits || [];
    },
  });

  // Bulk-fetch transitions for all visible outfits in one request
  const outfitIds: string[] = useMemo(
    () => (data || []).map((o: any) => o.id),
    [data]
  );
  const { data: bulkTransitions } = useQuery({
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
      return d.transitions as Record<string, OutfitTransition[]>;
    },
    enabled: outfitIds.length > 0,
  });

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

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded bg-muted" />
        <div className="h-40 animate-pulse rounded bg-muted" />
      </div>
    );
  }

  const selectedStatuses = statusFilter.split(",").filter(Boolean);

  function buildReturnUrl() {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter) params.set("status", statusFilter.toLowerCase());
    if (priorityFilter) params.set("priority", priorityFilter);
    const qs = params.toString();
    return `/dashboard/production${qs ? `?${qs}` : ""}`;
  }

  const outfits = (data || []).filter((outfit: any) => {
    if (role === "MASTER" && outfit.masterId && outfit.masterId !== session?.id) return false;
    if (selectedStatuses.length > 0 && !selectedStatuses.includes(outfit.status)) return false;
    return true;
  });
  const hasFilters = search || statusFilter || priorityFilter;

  function handleStatus(value: string) {
    const selected = statusFilter.split(",").filter(Boolean);
    const next = selected.includes(value)
      ? selected.filter((status) => status !== value)
      : [...selected, value];
    const nextStatus = next.join(",");
    setStatusFilter(nextStatus);
    syncToUrl({ status: nextStatus, page: "1" });
  }

  function clearStatusGroup(statuses: readonly ProductionStatus[]) {
    const statusesToClear = new Set<string>(statuses);
    const nextStatus = statusFilter
      .split(",")
      .filter((status) => status && !statusesToClear.has(status))
      .join(",");
    setStatusFilter(nextStatus);
    syncToUrl({ status: nextStatus, page: "1" });
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("");
    setPriorityFilter("");
    syncToUrl({ search: "", status: "", priority: "" });
  }
  return (
    <div className="space-y-4">
      <div className="sticky top-0 z-30 -mx-4 border-b bg-background/95 px-4 pb-3 pt-2 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-background/85 sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-0 sm:shadow-none sm:backdrop-blur-none">
        <div className="flex items-center justify-between gap-5">
          <div className="shrink-0">
            <h1 className="text-xl font-bold leading-tight sm:text-2xl">{role === "MASTER" ? "My Production Cards" : "Production"}
            </h1>
            <p className="text-xs text-muted-foreground">{outfits.length} outfit(s)</p>
          </div>


          <SearchInput
            placeholder="Search by outfit, customer or order..."
            value={search}
            onChange={(value) => { setSearch(value); syncToUrl({ search: value }); }} />
        </div>
        <div className="mt-3 -mx-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden mx-0 overflow-visible px-0">

          <div className="flex w-max min-w-full flex-nowrap items-center gap-2 w-full min-w-0 flex-wrap">
            {PRODUCTION_STATUS_GROUPS.map((group) => {
              const selectedCount = group.statuses.filter((status) => selectedStatuses.includes(status)).length;

              return (
                <Popover key={group.label}>
                  <PopoverTrigger asChild>
                    <FilterChip
                      active={selectedCount > 0}
                      aria-label={`Filter ${group.label} stages`}
                    >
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
                      <p className="text-xs font-semibold text-muted-foreground">{group.label}</p>
                      {selectedCount > 0 && (
                        <button
                          type="button"
                          onClick={() => clearStatusGroup(group.statuses)}
                          className="text-xs text-muted-foreground underline underline-offset-2"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    {group.statuses.map((status) => (
                      <label
                        key={status}
                        className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted"
                      >
                        <Checkbox
                          checked={selectedStatuses.includes(status)}
                          onCheckedChange={() => handleStatus(status)}
                        />
                        <span>{formatStatus(status)}</span>
                      </label>
                    ))}
                  </PopoverContent>
                </Popover>
              );
            })}

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="shrink-0 text-xs text-muted-foreground underline underline-offset-2"
              >
                Clear filters
              </button>
            )}
          </div>

        </div>
      </div>


      {outfits.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            {role === "MASTER" ? "No assigned outfits in production" : "No outfits in production"}
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block rounded-lg border bg-card overflow-x-auto">
            <DataTable<any>
              ariaLabel="Production outfits"
              rows={outfits}
              getRowKey={(outfit) => outfit.id}
              tableClassName="min-w-[520px] text-xs"
              rowClassName="hover:bg-muted/30"
              columns={[
                {
                  id: "outfit",
                  header: "Outfit",
                  isRowHeader: true,
                  cellClassName: "max-w-[180px]",
                  renderCell: (outfit) => (
                    <>
                      <Link
                        href={`/dashboard/outfits/${outfit.id}?from=production&returnTo=${encodeURIComponent(buildReturnUrl())}`}
                        className="block truncate font-medium hover:underline"
                      >
                        {outfit.name}
                      </Link>
                      {outfit.priority > 0 && (() => {
                        const opt = getPriorityOption(outfit.priority);
                        return (
                          <span className={`mt-0.5 inline-flex items-center rounded-full border px-1.5 py-0 text-[10px] font-semibold leading-4 ${opt.className}`}>
                            {opt.label}
                          </span>
                        );
                      })()}
                    </>
                  ),
                },
                {
                  id: "customer",
                  header: "Customer",
                  cellClassName: "whitespace-nowrap text-muted-foreground",
                  renderCell: (outfit) => outfit.customerName || "—",
                },
                {
                  id: "type",
                  header: "Type",
                  cellClassName: "whitespace-nowrap text-muted-foreground",
                  renderCell: (outfit) => (
                    <>
                      {outfit.type}
                      {outfit.maggamRequired && <span className="ml-1 text-pink-600">· M</span>}
                    </>
                  ),
                },
                {
                  id: "material",
                  header: "Material",
                  renderCell: (outfit) => (
                    outfit.customerMaterialImageUrl ? (
                      <button
                        type="button"
                        onClick={() => {
                          setViewerImages(outfit.customerMaterialImages || [{ id: outfit.customerMaterialImageUrl, url: outfit.customerMaterialImageUrl }]);
                          setViewerIndex(0);
                          setViewerOpen(true);
                        }}
                        className="relative block h-10 w-10 shrink-0 overflow-hidden rounded border border-border bg-muted transition-opacity hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <img src={outfit.customerMaterialImageUrl} alt="Material" className="h-full w-full object-cover" />
                        {outfit.customerMaterialImages?.length > 1 && (
                          <span className="absolute bottom-0 right-0 flex h-4 min-w-4 items-center justify-center rounded-tl bg-black/70 px-0.5 text-[9px] font-bold leading-none text-white">
                            {outfit.customerMaterialImages.length}
                          </span>
                        )}
                      </button>
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded border border-dashed border-border bg-muted/40">
                        <ImageOff className="h-3.5 w-3.5 text-muted-foreground/50" />
                      </div>
                    )
                  ),
                },
                {
                  id: "status",
                  header: "Status",
                  renderCell: (outfit) => (
                    <div className="flex flex-wrap gap-1">
                      <OutfitStatusBadge status={outfit.status} className="text-[10px]" />
                      {outfit.status === "WAITING_FOR_DEPENDENCIES" && (
                        <Badge variant="destructive" className="whitespace-nowrap text-[10px]">BLOCKED</Badge>
                      )}
                    </div>
                  ),
                },
                {
                  id: "delivery",
                  header: "Delivery",
                  cellClassName: "whitespace-nowrap",
                  renderCell: (outfit) => {
                    const isUrgent = outfit.deliveryDate && new Date(outfit.deliveryDate) < new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
                    return (
                      <span className={isUrgent ? "text-xs font-medium text-red-600" : "text-xs text-muted-foreground"}>
                        {formatDate(outfit.deliveryDate)}
                        {isUrgent && <AlertTriangle className="ml-1 inline h-3 w-3" />}
                      </span>
                    );
                  },
                },
                {
                  id: "action",
                  header: "Action",
                  headerClassName: "text-right",
                  cellClassName: "text-right",
                  renderCell: (outfit) => {
                    const transitions: OutfitTransition[] = bulkTransitions?.[outfit.id] ?? [];
                    return outfit.status === "WAITING_FOR_DEPENDENCIES" ? (
                      <Link href={`/dashboard/outfits/${outfit.id}?from=production&returnTo=${encodeURIComponent(buildReturnUrl())}`}>
                        <LoadingButton size="sm" variant="destructive" className="whitespace-nowrap text-xs">
                          <AlertTriangle className="mr-1 h-3 w-3" /> View Blocker
                        </LoadingButton>
                      </Link>
                    ) : transitions.length > 0 ? (
                      <div className="flex justify-end gap-1.5">
                        <OutfitTransitionButtons
                          transitions={transitions}
                          onTransition={(status) => transitionMutation.mutate({ id: outfit.id, newStatus: status, _key: outfit.id + "_" + status })}
                          pendingStatus={pendingId?.startsWith(outfit.id) ? pendingId.replace(outfit.id + "_", "") : null}
                          maggamWorkVariant
                          tooltipSide="left"
                          responsive={false}
                        />
                      </div>
                    ) : outfit.status === "MAGGAM_REVIEW" && role === "MASTER" ? (
                      <Badge variant="outline" className="whitespace-nowrap text-xs text-muted-foreground">Awaiting designer review</Badge>
                    ) : null;
                  },
                },
              ]}
            />
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden flex flex-col gap-3">
            {outfits.map((outfit: any) => {
              const transitions: OutfitTransition[] = bulkTransitions?.[outfit.id] ?? [];
              const isUrgent = outfit.deliveryDate && new Date(outfit.deliveryDate) < new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);

              return (
                <div key={outfit.id} className="rounded-xl border bg-card shadow-sm p-4 space-y-3">
                  {/* Top: name + badges */}
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/dashboard/outfits/${outfit.id}?from=production&returnTo=${encodeURIComponent(buildReturnUrl())}`} className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <Shirt className="h-3.5 w-3.5 text-primary shrink-0" />
                        <p className="font-medium text-sm truncate">{outfit.name}</p>
                        {outfit.priority > 0 && (() => {
                          const opt = getPriorityOption(outfit.priority);
                          return (
                            <span className={`shrink-0 inline-flex items-center rounded-full border px-1.5 py-0 text-[10px] font-semibold leading-4 ${opt.className}`}>
                              {opt.label}
                            </span>
                          );
                        })()}
                      </div>
                      <p className="text-xs text-muted-foreground ml-5">
                        {outfit.type}{outfit.maggamRequired && " · Maggam"}
                      </p>
                      {outfit.customerName && (
                        <p className="text-xs text-muted-foreground ml-5 font-medium">
                          {outfit.customerName}
                        </p>
                      )}
                    </Link>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <OutfitStatusBadge status={outfit.status} className="text-[10px] max-w-[120px] truncate" />
                      {outfit.status === "WAITING_FOR_DEPENDENCIES" && (
                        <Badge variant="destructive" className="text-[10px]">BLOCKED</Badge>
                      )}
                      {outfit.customerMaterialImageUrl ? (
                        <button
                          type="button"
                          onClick={() => {
                            setViewerImages(outfit.customerMaterialImages || [{ id: outfit.customerMaterialImageUrl, url: outfit.customerMaterialImageUrl }]);
                            setViewerIndex(0);
                            setViewerOpen(true);
                          }}
                          className="relative mt-1 block h-10 w-10 overflow-hidden rounded border border-border bg-muted hover:opacity-80 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <img src={outfit.customerMaterialImageUrl} alt="Material" className="h-full w-full object-cover" />
                          {outfit.customerMaterialImages?.length > 1 && (
                            <span className="absolute bottom-0 right-0 flex h-4 min-w-4 items-center justify-center rounded-tl bg-black/70 px-0.5 text-[9px] font-bold text-white leading-none">
                              {outfit.customerMaterialImages.length}
                            </span>
                          )}
                        </button>
                      ) : (
                        <div className="mt-1 flex h-10 w-10 items-center justify-center rounded border border-dashed border-border bg-muted/40">
                          <ImageOff className="h-3.5 w-3.5 text-muted-foreground/50" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Delivery */}
                  {outfit.deliveryDate && (
                    <div className="flex items-center gap-1 text-xs ml-5">
                      <Calendar className="h-3 w-3 shrink-0" />
                      <span className={isUrgent ? "text-red-600 font-medium" : "text-muted-foreground"}>
                        {formatDate(outfit.deliveryDate)}{isUrgent && " ⚠"}
                      </span>
                    </div>
                  )}

                  {/* Action */}
                  {outfit.status === "WAITING_FOR_DEPENDENCIES" ? (
                    <Link href={`/dashboard/outfits/${outfit.id}?from=production&returnTo=${encodeURIComponent(buildReturnUrl())}`} className="block">
                      <LoadingButton size="sm" variant="destructive" className="w-full text-xs">
                        <AlertTriangle className="h-3 w-3 mr-1" /> View Blocker
                      </LoadingButton>
                    </Link>
                  ) : transitions.length > 0 ? (
                    <OutfitTransitionButtons
                      transitions={transitions}
                      onTransition={(status) => transitionMutation.mutate({ id: outfit.id, newStatus: status, _key: outfit.id + "_" + status })}
                      pendingStatus={pendingId?.startsWith(outfit.id) ? pendingId.replace(outfit.id + "_", "") : null}
                      maggamWorkVariant
                      tooltipSide="top"
                    />
                  ) : outfit.status === "MAGGAM_REVIEW" && role === "MASTER" ? (
                    <p className="text-xs text-muted-foreground ml-5 italic">Awaiting designer review</p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </>
      )}

      <ImageViewer
        images={viewerImages}
        initialIndex={viewerIndex}
        open={viewerOpen}
        onClose={() => setViewerOpen(false)}
      />
    </div>
  );
}
