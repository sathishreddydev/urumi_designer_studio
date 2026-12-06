"use client";

import Link from "next/link";
import { AlertCircle, AlertTriangle, Calendar, ImageOff, PackageSearch, Shirt } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { LoadingButton } from "@/components/ui/loading-button";
import { formatDate, cn } from "@/lib/utils";
import { getPriorityOption } from "@/components/outfit-form-fields";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import { OutfitTransitionButtons } from "@/components/outfit-transition-buttons";
import type { ProductionOutfit, BulkTransitions } from "./production-types";
import type { Role } from "@/lib/permissions";

interface ProductionMobileListProps {
  outfits: ProductionOutfit[];
  isLoading: boolean;
  isFetching: boolean;
  error: Error | null;
  hasFilters: boolean;
  role: Role;
  bulkTransitions: BulkTransitions;
  pendingId: string | null;
  buildReturnUrl: () => string;
  onOpenMaterial: (images: { id: string; url: string }[]) => void;
  onTransition: (outfitId: string, newStatus: string) => void;
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function ProductionCardSkeleton() {
  return (
    <div className="rounded-xl border bg-surface p-4 space-y-3 skeleton-shimmer">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1.5 flex-1">
          <div className="h-3.5 w-32 rounded bg-surface-secondary" />
          <div className="h-3 w-24 rounded bg-surface-secondary" />
          <div className="h-3 w-20 rounded bg-surface-secondary" />
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <div className="h-5 w-20 rounded-full bg-surface-secondary" />
          <div className="h-10 w-10 rounded bg-surface-secondary" />
        </div>
      </div>
      <div className="h-7 w-full rounded bg-surface-secondary" />
    </div>
  );
}

// ─── ProductionMobileList ─────────────────────────────────────────────────────

export function ProductionMobileList({
  outfits,
  isLoading,
  isFetching,
  error,
  hasFilters,
  role,
  bulkTransitions,
  pendingId,
  buildReturnUrl,
  onOpenMaterial,
  onTransition,
}: ProductionMobileListProps) {
  // First load → skeletons
  if (isLoading) {
    return (
      <div className="flex flex-col gap-3 md:hidden">
        {Array.from({ length: 5 }).map((_, i) => (
          <ProductionCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  // Error
  if (error) {
    return (
      <div className="md:hidden rounded-xl border border-danger/30 bg-danger/5 p-6 text-center space-y-2">
        <AlertCircle className="h-6 w-6 text-danger mx-auto" />
        <p className="text-sm font-medium text-danger">Failed to load production outfits</p>
        <p className="text-xs text-muted">{error.message}</p>
      </div>
    );
  }

  // Empty
  if (outfits.length === 0) {
    return (
      <div className="md:hidden rounded-xl border bg-surface p-10 text-center space-y-2">
        <PackageSearch className="h-7 w-7 text-muted mx-auto" />
        <p className="text-sm font-medium">
          {role === "MASTER"
            ? "No assigned outfits in production"
            : hasFilters
              ? "No outfits match your filters"
              : "No outfits in production"}
        </p>
      </div>
    );
  }

  return (
    <div className="md:hidden space-y-3">
      <div
        className={cn(
          "flex flex-col gap-3 transition-opacity duration-150",
          isFetching && !isLoading && "opacity-50 pointer-events-none"
        )}
      >
        {outfits.map((outfit) => {
          const transitions = bulkTransitions[outfit.id] ?? [];
          const isUrgent = outfit.deliveryDate &&
            new Date(outfit.deliveryDate).getTime() < Date.now() + 3 * 24 * 60 * 60 * 1000;

          return (
            <div key={outfit.id} className="rounded-xl border bg-surface shadow-sm p-4 space-y-3">
              {/* Top: name + badges + material */}
              <div className="flex items-start justify-between gap-2">
                <Link
                  href={`/dashboard/outfits/${outfit.id}?from=production&returnTo=${encodeURIComponent(buildReturnUrl())}`}
                  className="min-w-0 flex-1"
                >
                  <div className="flex items-center gap-1.5">
                    <Shirt className="h-3.5 w-3.5 text-accent shrink-0" />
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
                  <p className="text-xs text-muted ml-5">
                    {outfit.type}{outfit.maggamRequired && " · Maggam"}
                  </p>
                  {outfit.customerName && (
                    <p className="text-xs text-muted ml-5 font-medium">{outfit.customerName}</p>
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
                      onClick={() => onOpenMaterial(
                        outfit.customerMaterialImages.length > 0
                          ? outfit.customerMaterialImages
                          : [{ id: outfit.customerMaterialImageUrl!, url: outfit.customerMaterialImageUrl! }]
                      )}
                      className="relative mt-1 block h-10 w-10 overflow-hidden rounded border border-border bg-surface-secondary hover:opacity-80 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                    >
                      <img src={outfit.customerMaterialImageUrl} alt="Material" className="h-full w-full object-cover" />
                      {outfit.customerMaterialImages.length > 1 && (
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

              {/* Delivery */}
              {outfit.deliveryDate && (
                <div className="flex items-center gap-1 text-xs ml-5">
                  <Calendar className="h-3 w-3 shrink-0" />
                  <span className={isUrgent ? "text-red-600 font-medium" : "text-muted"}>
                    {formatDate(outfit.deliveryDate)}{isUrgent && " ⚠"}
                  </span>
                </div>
              )}

              {/* Action */}
              {outfit.status === "WAITING_FOR_DEPENDENCIES" ? (
                <Link
                  href={`/dashboard/outfits/${outfit.id}?from=production&returnTo=${encodeURIComponent(buildReturnUrl())}`}
                  className="block"
                >
                  <LoadingButton size="sm" variant="destructive" className="w-full text-xs">
                    <AlertTriangle className="h-3 w-3 mr-1" /> View Blocker
                  </LoadingButton>
                </Link>
              ) : transitions.length > 0 ? (
                <OutfitTransitionButtons
                  transitions={transitions}
                  onTransition={(status) => onTransition(outfit.id, status)}
                  pendingStatus={pendingId?.startsWith(outfit.id) ? pendingId.replace(outfit.id + "_", "") : null}
                  maggamWorkVariant
                  tooltipSide="top"
                />
              ) : outfit.status === "MAGGAM_REVIEW" && role === "MASTER" ? (
                <p className="text-xs text-muted ml-5 italic">Awaiting designer review</p>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
