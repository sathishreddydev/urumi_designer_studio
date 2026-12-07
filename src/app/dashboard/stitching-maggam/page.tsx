"use client";

import { DashboardHeader } from "@/app/dashboard/dashboard-header";
import { DashboardLoading } from "@/app/dashboard/dashboard-loading";


import { Suspense } from "react";
import { useState, useMemo, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/badge";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import { Input } from "@/components/ui/input";
import { formatDate, formatStatus, getStatusColor } from "@/lib/utils";
import {
  Shirt,
  Calendar,
  AlertTriangle,
  Search,
  Scissors,
  Sparkles,
  CheckCircle,
  PenTool,
  PackageCheck,
  ImageOff,
} from "lucide-react";
import { usePermissions } from "@/hooks/use-permissions";
import { toast } from "@/hooks/use-toast";
import { ImageViewer } from "@/components/image-viewer";
import { OutfitTransitionButtons, type OutfitTransition } from "@/components/outfit-transition-buttons";
import { SearchInput } from "@/components/ui/searchInput";
import { Tabs } from "@/components/ui/tabs";

// Tabs shown to all roles
const ALL_TABS = [
  { key: "PRODUCTION_READY", label: "Ready to Start", short: "Ready", icon: PackageCheck },
  { key: "PATTERN_DRAFTING", label: "Pattern Drafting", short: "Pattern", icon: PenTool },
  { key: "MAGGAM_WORK", label: "Maggam Work", short: "Maggam", icon: Sparkles },
  { key: "MAGGAM_REVIEW", label: "Maggam Review", short: "Review", icon: CheckCircle },
  { key: "MAGGAM_REVIEWED", label: "Maggam Reviewed", short: "Reviewed", icon: CheckCircle },
  { key: "FABRIC_CUTTING", label: "Fabric Cutting", short: "Cutting", icon: Scissors },
  { key: "STITCHING", label: "Stitching", short: "Stitch", icon: Shirt },
] as const;

type TabKey = (typeof ALL_TABS)[number]["key"];
export default function StitchingMaggamPage() {
  return (
    <Suspense fallback={<DashboardLoading variant="list" />}>
      <StitchingMaggamPageContent />
    </Suspense>
  );
}

function StitchingMaggamPageContent() {
  const queryClient = useQueryClient();
  const { role, session } = usePermissions();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState<TabKey>(
    (searchParams.get("tab")?.toUpperCase() as TabKey) || "PRODUCTION_READY"
  );
  const [searchQuery, setSearchQuery] = useState(searchParams.get("search") || "");
  const [typeFilter, setTypeFilter] = useState(searchParams.get("type") || "all");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [pendingStatus, setPendingStatus] = useState<string | null>(null);

  const syncToUrl = useCallback((overrides: Record<string, string> = {}) => {
    const next = {
      tab: overrides.tab !== undefined ? overrides.tab : activeTab,
      search: overrides.search !== undefined ? overrides.search : searchQuery,
      type: overrides.type !== undefined ? overrides.type : typeFilter,
    };
    const params = new URLSearchParams();
    if (next.tab && next.tab !== "PRODUCTION_READY") params.set("tab", next.tab.toLowerCase());
    if (next.search) params.set("search", next.search);
    if (next.type && next.type !== "all") params.set("type", next.type);
    const qs = params.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  }, [activeTab, searchQuery, typeFilter, pathname, router]);

  // Image viewer
  const [viewerImages, setViewerImages] = useState<{ id: string; url: string }[]>([]);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["stitching-maggam-outfits", searchQuery, typeFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set("status", "production");
      params.set("limit", "200");
      if (searchQuery) params.set("search", searchQuery);
      if (typeFilter !== "all") params.set("type", typeFilter);
      const res = await fetch(`/api/outfits?${params}`);
      if (!res.ok) return [];
      const d = await res.json();
      const VISIBLE_STATUSES = new Set([
        "PRODUCTION_READY",
        "PATTERN_DRAFTING", "MAGGAM_WORK", "MAGGAM_REVIEW", "MAGGAM_REVIEWED", "FABRIC_CUTTING", "STITCHING",
      ]);
      return (d.outfits || []).filter((o: any) => VISIBLE_STATUSES.has(o.status));
    },
  });

  // Scope by role — MASTER only sees their assigned outfits
  const allOutfits = useMemo(() => {
    const list = data || [];
    if (role === "MASTER") {
      return list.filter((o: any) => o.masterId === session?.id);
    }
    return list;
  }, [data, role, session?.id]);

  // Bulk-fetch transitions for all visible outfits in one request
  const outfitIds: string[] = useMemo(
    () => allOutfits.map((o: any) => o.id),
    [allOutfits]
  );
  const { data: bulkTransitions } = useQuery({
    queryKey: ["bulk-transitions-stitching", outfitIds],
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
    mutationFn: async ({ id, newStatus }: { id: string; newStatus: string }) => {
      setPendingId(id);
      setPendingStatus(newStatus);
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
      queryClient.invalidateQueries({ queryKey: ["stitching-maggam-outfits"] });
      queryClient.invalidateQueries({ queryKey: ["production-outfits"] });
      queryClient.invalidateQueries({ queryKey: ["bulk-transitions-stitching"] });
      queryClient.invalidateQueries({ queryKey: ["bulk-transitions-production"] });
      toast({ title: "Status updated", description: "Outfit moved to next stage." });
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Transition failed", description: error.message });
    },
    onSettled: () => { setPendingId(null); setPendingStatus(null); },
  });

  // Tabs visible to this role
  const visibleTabs = useMemo(() => {
    if (role === "MASTER") return ALL_TABS.filter((t) => t.key !== "MAGGAM_REVIEW");
    if (role === "DESIGNER") return ALL_TABS.filter((t) => t.key !== "MAGGAM_REVIEWED");
    return ALL_TABS;
  }, [role]);

  // If current active tab got hidden for this role, switch to first visible
  const resolvedTab = visibleTabs.some((t) => t.key === activeTab)
    ? activeTab
    : visibleTabs[0]?.key ?? "PRODUCTION_READY";

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tab of ALL_TABS) {
      map[tab.key] = allOutfits.filter((o: any) => o.status === tab.key).length;
    }
    return map;
  }, [allOutfits]);

  const totalCount = allOutfits.filter(
    (o: any) => o.status !== "PRODUCTION_READY"
  ).length;
  const queueCount = counts["PRODUCTION_READY"] || 0;
  const urgentCount = allOutfits.filter(
    (o: any) => o.deliveryDate && new Date(o.deliveryDate) < new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
  ).length;

  const outfitTypes = useMemo(() => {
    const types = new Set<string>(allOutfits.map((o: any) => o.type as string).filter(Boolean));
    return Array.from(types).sort();
  }, [allOutfits]);

  const filteredOutfits = useMemo(() => {
    let items = allOutfits.filter((o: any) => o.status === resolvedTab);
    if (typeFilter !== "all") {
      items = items.filter((o: any) => o.type === typeFilter);
    }
    return items;
  }, [allOutfits, resolvedTab, typeFilter]);

  if (isLoading) {
    const shimmer = "skeleton-shimmer rounded bg-surface-secondary";

    return (
      <div className="min-w-0 space-y-5" role="status" aria-label="Loading production board">
        <DashboardHeader>
          <div aria-hidden="true" className="space-y-2">
            <div className={`${shimmer} h-7 w-64 sm:h-8`} />
            <div className={`${shimmer} h-3.5 w-72 max-w-full`} />
          </div>
        </DashboardHeader>
        <div aria-hidden="true" className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="flex items-center gap-2 rounded-xl border bg-surface p-3">
              <div className={`${shimmer} h-9 w-9 shrink-0`} />
              <div className="space-y-2">
                <div className={`${shimmer} h-5 w-12`} />
                <div className={`${shimmer} h-3 w-20`} />
              </div>
            </div>
          ))}
        </div>
        <div aria-hidden="true" className="space-y-4">
          <div className="flex gap-2 overflow-hidden border-b pb-2">
            {[0, 1, 2, 3, 4].map((tab) => (
              <div key={tab} className={`${shimmer} h-9 w-28 shrink-0`} />
            ))}
          </div>
          <div className={`${shimmer} h-9 w-full sm:max-w-sm`} />
          <div className="overflow-hidden rounded-xl border bg-surface">
            {[0, 1, 2, 3, 4, 5].map((row) => (
              <div key={row} className="flex items-center gap-4 border-b px-4 py-3 last:border-0">
                <div className={`${shimmer} h-4 w-32 max-w-[30%]`} />
                <div className={`${shimmer} hidden h-4 w-24 sm:block`} />
                <div className={`${shimmer} h-5 w-24 rounded-full`} />
                <div className={`${shimmer} ml-auto h-4 w-20`} />
              </div>
            ))}
          </div>
        </div>
        <span className="sr-only">Loading production board…</span>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-5">
      {/* Page Header */}
      <DashboardHeader>
        <h1 className="text-xl font-bold sm:text-2xl">Stitching &amp; Maggam</h1>
        <p className="text-xs text-muted">
          Track production from pattern drafting through stitching
        </p>
      </DashboardHeader>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        <Card>
          <CardContent className="pt-3 pb-3">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-amber-100 p-1.5 shrink-0">
                <PackageCheck className="h-4 w-4 text-amber-600" />
              </div>
              <div className="min-w-0">
                <p className="text-xl font-bold">{queueCount}</p>
                <p className="text-[10px] text-muted leading-tight">Queued</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-3 pb-3">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-accent/10 p-1.5 shrink-0">
                <Shirt className="h-4 w-4 text-accent" />
              </div>
              <div className="min-w-0">
                <p className="text-xl font-bold">{totalCount}</p>
                <p className="text-[10px] text-muted leading-tight">In Progress</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-3 pb-3">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-red-100 p-1.5 shrink-0">
                <AlertTriangle className="h-4 w-4 text-red-600" />
              </div>
              <div className="min-w-0">
                <p className="text-xl font-bold">{urgentCount}</p>
                <p className="text-[10px] text-muted leading-tight">Urgent</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs
        ariaLabel="Production status"
        selectedKey={resolvedTab}
        onSelectionChange={(key) => {
          const tab = String(key) as TabKey;
          setActiveTab(tab);
          syncToUrl({ tab });
        }}
        variant="secondary"
        className="w-full min-w-0 [&_[data-slot=tabs-tab]]:w-auto [&_[data-slot=tabs-tab]]:shrink-0"
        tabs={visibleTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = resolvedTab === tab.key;
          const count = counts[tab.key] || 0;
          return {
            key: tab.key,
            label: (
              <>
                <Icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.short}</span>
                {count > 0 && (
                  <Badge
                    variant={isActive ? "default" : "secondary"}
                    className="min-w-[1.1rem] px-1 py-0 text-center text-[10px]"
                  >
                    {count}
                  </Badge>
                )}
              </>
            ),
          };
        })}
      />
      {/* Search & Filter */}
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
    
        <SearchInput
          placeholder="Search outfit, customer, or order…"
          value={searchQuery}
          onChange={(value) => { setSearchQuery(value); syncToUrl({ search: value }); }}
        />
      </div>

      {/* Results */}
      {filteredOutfits.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted">
            No outfits in {formatStatus(resolvedTab)}
            {searchQuery && " matching your search"}
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden min-w-0 max-w-full overflow-x-auto md:block">
            <DataTable<any>
              ariaLabel="Stitching and Maggam outfits"
              rows={filteredOutfits}
              getRowKey={(outfit) => outfit.id}
              tableClassName="min-w-[560px] text-xs"
              rowClassName="hover:bg-surface-secondary/30"
              columns={[
                {
                  id: "outfit",
                  header: "Outfit",
                  isRowHeader: true,
                  cellClassName: "max-w-[180px]",
                  renderCell: (outfit) => (
                    <>
                      <Link
                        href={`/dashboard/outfits/${outfit.id}?from=stitching-maggam`}
                        className="block truncate font-medium hover:underline"
                      >
                        {outfit.name}
                      </Link>
                      {outfit.orderNumber && (
                        <p className="text-[10px] text-muted">{outfit.orderNumber}</p>
                      )}
                    </>
                  ),
                },
                {
                  id: "customer",
                  header: "Customer",
                  cellClassName: "max-w-[130px] truncate text-xs text-muted",
                  renderCell: (outfit) => outfit.customerName || "—",
                },
                {
                  id: "type",
                  header: "Type",
                  cellClassName: "whitespace-nowrap text-xs text-muted",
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
                        className="relative block h-10 w-10 shrink-0 overflow-hidden rounded border border-border bg-surface-secondary transition-opacity hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                      >
                        <img src={outfit.customerMaterialImageUrl} alt="Material" className="h-full w-full object-cover" />
                        {outfit.customerMaterialImages?.length > 1 && (
                          <span className="absolute bottom-0 right-0 flex h-4 min-w-4 items-center justify-center rounded-tl bg-black/70 px-0.5 text-[9px] font-bold leading-none text-white">
                            {outfit.customerMaterialImages.length}
                          </span>
                        )}
                      </button>
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded border border-dashed border-border bg-surface-secondary/40">
                        <ImageOff className="h-3.5 w-3.5 text-muted/50" />
                      </div>
                    )
                  ),
                },
                {
                  id: "delivery",
                  header: "Delivery",
                  cellClassName: "whitespace-nowrap",
                  renderCell: (outfit) => {
                    const isUrgent = outfit.deliveryDate && new Date(outfit.deliveryDate) < new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
                    return (
                      <span className={isUrgent ? "text-xs font-medium text-red-600" : "text-xs text-muted"}>
                        {formatDate(outfit.deliveryDate)}
                        {isUrgent && <AlertTriangle className="ml-1 inline h-3 w-3" />}
                      </span>
                    );
                  },
                },
                {
                  id: "assigned-to",
                  header: "Assigned To",
                  cellClassName: "max-w-[120px] truncate text-xs text-muted",
                  renderCell: (outfit) => outfit.masterName || outfit.designerName || "—",
                },
                {
                  id: "action",
                  header: "Action",
                  headerClassName: "text-right",
                  cellClassName: "text-right",
                  renderCell: (outfit) => {
                    const transitions: OutfitTransition[] = bulkTransitions?.[outfit.id] ?? [];
                    return transitions.length > 0 ? (
                      <OutfitTransitionButtons
                        transitions={transitions}
                        onTransition={(status) => transitionMutation.mutate({ id: outfit.id, newStatus: status })}
                        pendingStatus={pendingId === outfit.id ? pendingStatus : null}
                        maggamWorkVariant
                        tooltipSide="left"
                        responsive={false}
                      />
                    ) : null;
                  },
                },
              ]}
            />
          </div>

          {/* Mobile Cards */}
          <div className="min-w-0 space-y-3 md:hidden">
            {filteredOutfits.map((outfit: any) => {
              const transitions: OutfitTransition[] = bulkTransitions?.[outfit.id] ?? [];
              const isUrgent =
                outfit.deliveryDate &&
                new Date(outfit.deliveryDate) < new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);

              return (
                <Card key={outfit.id}>
                  <CardContent className="pt-3 pb-3 space-y-2">
                    {/* Name + badge */}
                    <div className="flex min-w-0 items-start justify-between gap-2">
                      <Link href={`/dashboard/outfits/${outfit.id}?from=stitching-maggam`} className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <Shirt className="h-3.5 w-3.5 text-accent shrink-0" />
                          <p className="font-medium text-sm truncate">{outfit.name}</p>
                        </div>
                        <p className="text-xs text-muted ml-5 truncate">
                          {outfit.customerName && `${outfit.customerName} · `}
                          {outfit.type}
                          {outfit.maggamRequired && " · Maggam"}
                        </p>
                      </Link>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <OutfitStatusBadge status={outfit.status} className="text-[10px] max-w-[120px] truncate" />
                        {outfit.customerMaterialImageUrl ? (
                          <button
                            type="button"
                            onClick={() => {
                              setViewerImages(outfit.customerMaterialImages || [{ id: outfit.customerMaterialImageUrl, url: outfit.customerMaterialImageUrl }]);
                              setViewerIndex(0);
                              setViewerOpen(true);
                            }}
                            className="relative mt-1 block h-10 w-10 overflow-hidden rounded border border-border bg-surface-secondary hover:opacity-80 transition-opacity"
                          >
                            <img src={outfit.customerMaterialImageUrl} alt="Material" className="h-full w-full object-cover" />
                            {outfit.customerMaterialImages?.length > 1 && (
                              <span className="absolute bottom-0 right-0 flex h-4 min-w-4 items-center justify-center rounded-tl bg-black/70 px-0.5 text-[9px] font-bold text-white leading-none">
                                {outfit.customerMaterialImages.length}
                              </span>
                            )}
                          </button>
                        ) : (
                          <div className="mt-1 flex h-10 w-10 items-center justify-center rounded border border-dashed border-border bg-surface-secondary/40">
                            <ImageOff className="h-3.5 w-3.5 text-muted/50" />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Meta row */}
                    <div className="flex items-center gap-3 ml-5 flex-wrap">
                      {outfit.deliveryDate && (
                        <div className="flex items-center gap-1 text-xs">
                          <Calendar className="h-3 w-3 shrink-0" />
                          <span className={isUrgent ? "text-red-600 font-medium" : "text-muted"}>
                            {formatDate(outfit.deliveryDate)}{isUrgent && " ⚠"}
                          </span>
                        </div>
                      )}
                      {outfit.masterName && (
                        <p className="text-xs text-muted truncate">M: {outfit.masterName}</p>
                      )}
                    </div>

                    {/* Action buttons */}
                    {transitions.length > 0 && (
                      <OutfitTransitionButtons
                        transitions={transitions}
                        onTransition={(status) => transitionMutation.mutate({ id: outfit.id, newStatus: status })}
                        pendingStatus={pendingId === outfit.id ? pendingStatus : null}
                        maggamWorkVariant
                        tooltipSide="top"
                      />
                    )}
                  </CardContent>
                </Card>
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
