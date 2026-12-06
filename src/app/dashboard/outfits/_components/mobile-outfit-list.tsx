"use client";

import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  CalendarDays,
  ImageOff,
  PackageSearch,
  Scissors,
  UserRound,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/pagination";
import { formatDate, cn } from "@/lib/utils";
import { getPriorityOption } from "@/components/outfit-form-fields";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import { OutfitStatusUpdater } from "./outfit-status-updater";
import { isDeliveryUrgent, type OutfitListItem } from "./outfit-list-types";

interface MobileOutfitListProps {
  outfits: OutfitListItem[];
  total: number;
  page: number;
  limit: number;
  isLoading: boolean;
  isFetching: boolean;
  error: Error | null;
  hasFilters: boolean;
  isMaster: boolean;
  listQueryKey: unknown[];
  getOutfitHref: (outfit: OutfitListItem) => string;
  onOpenMaterial: (images: OutfitListItem["customerMaterialImages"]) => void;
  onPageChange: (page: number) => void;
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function OutfitCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border bg-surface skeleton-shimmer">
      <div className="flex items-start gap-2.5 p-3.5">
        <div className="h-9 w-9 rounded-full bg-surface-secondary shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-3.5 w-32 rounded bg-surface-secondary" />
          <div className="h-3 w-24 rounded bg-surface-secondary" />
          <div className="h-3 w-20 rounded bg-surface-secondary" />
        </div>
        <div className="h-5 w-20 rounded-full bg-surface-secondary shrink-0" />
      </div>
      <div className="mx-3.5 border-t" />
      <div className="flex items-center gap-3 px-3.5 py-3">
        <div className="h-12 w-12 rounded-lg bg-surface-secondary shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-28 rounded bg-surface-secondary" />
          <div className="h-3 w-24 rounded bg-surface-secondary" />
        </div>
      </div>
    </div>
  );
}

// ─── MobileOutfitList ─────────────────────────────────────────────────────────

export function MobileOutfitList({
  outfits,
  total,
  page,
  limit,
  isLoading,
  isFetching,
  error,
  hasFilters,
  isMaster,
  listQueryKey,
  getOutfitHref,
  onOpenMaterial,
  onPageChange,
}: MobileOutfitListProps) {
  // First load → skeletons
  if (isLoading) {
    return (
      <div className="flex flex-col gap-3 md:hidden">
        {Array.from({ length: 5 }).map((_, i) => (
          <OutfitCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="md:hidden rounded-xl border border-danger/30 bg-danger/5 p-6 text-center space-y-2">
        <AlertCircle className="h-6 w-6 text-danger mx-auto" />
        <p className="text-sm font-medium text-danger">Failed to load outfits</p>
        <p className="text-xs text-muted">{error.message}</p>
      </div>
    );
  }

  // Empty state
  if (outfits.length === 0) {
    return (
      <div className="md:hidden rounded-xl border bg-surface p-10 text-center space-y-2">
        <PackageSearch className="h-7 w-7 text-muted mx-auto" />
        <p className="text-sm font-medium">
          {hasFilters ? "No outfits match your filters" : "No outfits found"}
        </p>
        {hasFilters && (
          <p className="text-xs text-muted">Try adjusting your search or filters.</p>
        )}
      </div>
    );
  }

  return (
    <div className="md:hidden space-y-3">
      {/* Card list — dims during page/filter transitions */}
      <div
        className={cn(
          "flex flex-col gap-3 transition-opacity duration-150",
          isFetching && !isLoading && "opacity-50 pointer-events-none"
        )}
      >
        {outfits.map((outfit) => {
          const blocked  = outfit.status === "WAITING_FOR_DEPENDENCIES";
          const urgent   = isDeliveryUrgent(outfit.deliveryDate);
          const priority = outfit.priority > 0 ? getPriorityOption(outfit.priority) : null;

          return (
            <article
              key={outfit.id}
              className="overflow-hidden rounded-xl border bg-surface transition-colors hover:border-accent/20"
            >
              {/* Header */}
              <div className="flex items-start gap-2.5 p-3.5">
                <Link
                  href={getOutfitHref(outfit)}
                  className="flex min-w-0 flex-1 items-start gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                      outfit.maggamRequired
                        ? "bg-purple-100 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300"
                        : "bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                    }`}
                  >
                    {outfit.maggamRequired ? "M" : "S"}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      <h2 className="truncate text-sm font-semibold">{outfit.name}</h2>
                      {priority && (
                        <span
                          className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-semibold leading-none ${priority.className}`}
                        >
                          {priority.label}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-muted">{outfit.customerName}</p>
                    <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-[10px] text-muted">
                      {outfit.orderNumber && <span>#{outfit.orderNumber}</span>}
                      {outfit.type && (
                        <>
                          {outfit.orderNumber && <span>·</span>}
                          <span className="truncate">{outfit.type}</span>
                        </>
                      )}
                    </div>
                  </div>
                </Link>

                <div className="flex max-w-[38%] shrink-0 flex-col items-end gap-1.5">
                  <OutfitStatusBadge status={outfit.status} className="max-w-full truncate text-[9px]" />
                  {blocked && (
                    <Badge variant="destructive" className="h-5 px-1.5 text-[9px]">Blocked</Badge>
                  )}
                </div>
              </div>

              {/* Details */}
              <div className="mx-3.5 border-t" />
              <div className="flex items-center gap-3 px-3.5 py-3">
                <div className="shrink-0">
                  {outfit.customerMaterialImageUrl ? (
                    <button
                      type="button"
                      aria-label={`View material images for ${outfit.name}`}
                      onClick={() => onOpenMaterial(outfit.customerMaterialImages)}
                      className="relative block h-12 w-12 overflow-hidden rounded-lg border bg-surface-secondary transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                    >
                      <Image
                        src={outfit.customerMaterialImageUrl}
                        alt="Customer material"
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                      {outfit.customerMaterialImages.length > 1 && (
                        <span className="absolute bottom-0 right-0 rounded-tl-md bg-black/70 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                          +{outfit.customerMaterialImages.length - 1}
                        </span>
                      )}
                    </button>
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-dashed bg-surface-secondary/40">
                      <ImageOff className="h-4 w-4 text-muted/50" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  {outfit.deliveryDate ? (
                    <div
                      className={`flex min-w-0 items-center gap-1.5 text-xs font-medium ${
                        urgent ? "text-red-600 dark:text-red-400" : "text-muted"
                      }`}
                    >
                      {urgent ? (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span className="truncate">Delivery: {formatDate(outfit.deliveryDate)}</span>
                      {urgent && (
                        <span className="shrink-0 rounded bg-red-50 px-1.5 py-0.5 text-[9px] font-semibold dark:bg-red-950/40">
                          Urgent
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="flex items-center gap-1.5 text-xs text-muted">
                      <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                      No delivery date
                    </p>
                  )}

                  {(outfit.masterName || outfit.designerName) && (
                    <div className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted">
                      {outfit.masterName ? (
                        <>
                          <Scissors className="h-3 w-3 shrink-0" />
                          <span className="truncate">Master: {outfit.masterName}</span>
                        </>
                      ) : (
                        <>
                          <UserRound className="h-3 w-3 shrink-0" />
                          <span className="truncate">Designer: {outfit.designerName}</span>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Status updater */}
              {!isMaster && (
                <>
                  <div className="mx-3.5 border-t" />
                  <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                    <span className="shrink-0 text-xs font-medium text-muted">Update Status</span>
                    <div className="min-w-0 flex-1">
                      <OutfitStatusUpdater outfitId={outfit.id} listQueryKey={listQueryKey} />
                    </div>
                  </div>
                </>
              )}
            </article>
          );
        })}
      </div>

      <Pagination page={page} total={total} limit={limit} onPageChange={onPageChange} />
    </div>
  );
}
