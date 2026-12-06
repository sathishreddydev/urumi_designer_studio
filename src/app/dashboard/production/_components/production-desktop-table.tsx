"use client";

import Link from "next/link";
import { AlertCircle, AlertTriangle, ImageOff, PackageSearch } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { LoadingButton } from "@/components/ui/loading-button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { formatDate, cn } from "@/lib/utils";
import { getPriorityOption } from "@/components/outfit-form-fields";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import { OutfitTransitionButtons } from "@/components/outfit-transition-buttons";
import type { ProductionOutfit, BulkTransitions } from "./production-types";
import type { Role } from "@/lib/permissions";

interface ProductionDesktopTableProps {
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

// ─── Skeleton rows ────────────────────────────────────────────────────────────

function SkeletonRows() {
  return (
    <div className="flex flex-col divide-y divide-border">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3 skeleton-shimmer">
          <div className="space-y-1.5">
            <div className="h-3 w-28 rounded bg-surface-secondary" />
            <div className="h-2.5 w-16 rounded bg-surface-secondary" />
          </div>
          <div className="h-3 w-24 rounded bg-surface-secondary ml-4" />
          <div className="h-3 w-16 rounded bg-surface-secondary" />
          <div className="h-10 w-10 rounded bg-surface-secondary ml-auto" />
          <div className="h-5 w-24 rounded-full bg-surface-secondary" />
          <div className="h-3 w-20 rounded bg-surface-secondary" />
          <div className="h-7 w-24 rounded bg-surface-secondary" />
        </div>
      ))}
    </div>
  );
}

// ─── ProductionDesktopTable ───────────────────────────────────────────────────

export function ProductionDesktopTable({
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
}: ProductionDesktopTableProps) {

  function renderEmptyState() {
    if (isLoading) return <SkeletonRows />;

    if (error) {
      return (
        <div className="flex flex-col items-center gap-2 py-14 text-center">
          <AlertCircle className="h-6 w-6 text-danger" />
          <p className="text-sm font-medium text-danger">Failed to load production outfits</p>
          <p className="text-xs text-muted">{error.message}</p>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center gap-2 py-14 text-center">
        <PackageSearch className="h-7 w-7 text-muted" />
        <p className="text-sm font-medium">
          {role === "MASTER"
            ? "No assigned outfits in production"
            : hasFilters
              ? "No outfits match your filters"
              : "No outfits in production"}
        </p>
        {hasFilters && role !== "MASTER" && (
          <p className="text-xs text-muted">Try adjusting your search or status filter.</p>
        )}
      </div>
    );
  }

  const columns: DataTableColumn<ProductionOutfit>[] = [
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
      cellClassName: "whitespace-nowrap text-muted",
      renderCell: (outfit) => outfit.customerName || "—",
    },
    {
      id: "type",
      header: "Type",
      cellClassName: "whitespace-nowrap text-muted",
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
      stopRowAction: true,
      renderCell: (outfit) =>
        outfit.customerMaterialImageUrl ? (
          <button
            type="button"
            onClick={() => onOpenMaterial(
              outfit.customerMaterialImages.length > 0
                ? outfit.customerMaterialImages
                : [{ id: outfit.customerMaterialImageUrl!, url: outfit.customerMaterialImageUrl! }]
            )}
            className="relative block h-10 w-10 shrink-0 overflow-hidden rounded border border-border bg-surface-secondary transition-opacity hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            <img src={outfit.customerMaterialImageUrl} alt="Material" className="h-full w-full object-cover" />
            {outfit.customerMaterialImages.length > 1 && (
              <span className="absolute bottom-0 right-0 flex h-4 min-w-4 items-center justify-center rounded-tl bg-black/70 px-0.5 text-[9px] font-bold leading-none text-white">
                {outfit.customerMaterialImages.length}
              </span>
            )}
          </button>
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded border border-dashed border-border bg-surface-secondary/40">
            <ImageOff className="h-3.5 w-3.5 text-muted/50" />
          </div>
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
        const isUrgent = outfit.deliveryDate &&
          new Date(outfit.deliveryDate).getTime() < Date.now() + 3 * 24 * 60 * 60 * 1000;
        return (
          <span className={isUrgent ? "text-xs font-medium text-red-600" : "text-xs text-muted"}>
            {outfit.deliveryDate ? formatDate(outfit.deliveryDate) : "—"}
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
      stopRowAction: true,
      renderCell: (outfit) => {
        const transitions = bulkTransitions[outfit.id] ?? [];
        if (outfit.status === "WAITING_FOR_DEPENDENCIES") {
          return (
            <Link href={`/dashboard/outfits/${outfit.id}?from=production&returnTo=${encodeURIComponent(buildReturnUrl())}`}>
              <LoadingButton size="sm" variant="destructive" className="whitespace-nowrap text-xs">
                <AlertTriangle className="mr-1 h-3 w-3" /> View Blocker
              </LoadingButton>
            </Link>
          );
        }
        if (transitions.length > 0) {
          return (
            <div className="flex justify-end gap-1.5">
              <OutfitTransitionButtons
                transitions={transitions}
                onTransition={(status) => onTransition(outfit.id, status)}
                pendingStatus={pendingId?.startsWith(outfit.id) ? pendingId.replace(outfit.id + "_", "") : null}
                maggamWorkVariant
                tooltipSide="left"
                responsive={false}
              />
            </div>
          );
        }
        if (outfit.status === "MAGGAM_REVIEW" && role === "MASTER") {
          return (
            <Badge variant="outline" className="whitespace-nowrap text-xs text-muted">
              Awaiting designer review
            </Badge>
          );
        }
        return null;
      },
    },
  ];

  return (
    <div
      className={cn(
        "hidden overflow-x-auto md:block transition-opacity duration-150",
        isFetching && !isLoading && "opacity-60 pointer-events-none"
      )}
    >
      <DataTable<ProductionOutfit>
        ariaLabel="Production outfits"
        rows={outfits}
        columns={columns}
        getRowKey={(outfit) => outfit.id}
        tableClassName="min-w-[520px] text-xs"
        rowClassName="hover:bg-surface-secondary/30"
        renderEmptyState={renderEmptyState}
        pagination="client"
        defaultPageSize={25}
      />
    </div>
  );
}
