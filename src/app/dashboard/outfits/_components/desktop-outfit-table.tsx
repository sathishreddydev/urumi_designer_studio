"use client";

import Image from "next/image";
import { AlertCircle, AlertTriangle, ImageOff, PackageSearch } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { formatDate, cn } from "@/lib/utils";
import { getPriorityOption } from "@/components/outfit-form-fields";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import { OutfitStatusUpdater } from "./outfit-status-updater";
import { isDeliveryUrgent, type OutfitListItem } from "./outfit-list-types";

interface DesktopOutfitTableProps {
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
  onSelectOutfit: (outfit: OutfitListItem) => void;
  onOpenMaterial: (images: OutfitListItem["customerMaterialImages"]) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

// ─── Skeleton rows ────────────────────────────────────────────────────────────

function SkeletonRows() {
  return (
    <div className="flex flex-col divide-y divide-border">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3 skeleton-shimmer">
          <div className="space-y-1.5">
            <div className="h-3 w-28 rounded bg-surface-secondary" />
            <div className="h-2.5 w-20 rounded bg-surface-secondary" />
          </div>
          <div className="space-y-1.5 ml-4">
            <div className="h-3 w-24 rounded bg-surface-secondary" />
            <div className="h-2.5 w-32 rounded bg-surface-secondary" />
          </div>
          <div className="h-5 w-24 rounded-full bg-surface-secondary ml-4" />
          <div className="h-11 w-11 rounded-md bg-surface-secondary ml-auto" />
          <div className="h-3 w-20 rounded bg-surface-secondary" />
        </div>
      ))}
    </div>
  );
}

// ─── DesktopOutfitTable ───────────────────────────────────────────────────────

export function DesktopOutfitTable({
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
  onSelectOutfit,
  onOpenMaterial,
  onPageChange,
  onPageSizeChange,
}: DesktopOutfitTableProps) {

  function renderEmptyState() {
    if (isLoading) return <SkeletonRows />;

    if (error) {
      return (
        <div className="flex flex-col items-center gap-2 py-14 text-center">
          <AlertCircle className="h-6 w-6 text-danger" />
          <p className="text-sm font-medium text-danger">Failed to load outfits</p>
          <p className="text-xs text-muted">{error.message}</p>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center gap-2 py-14 text-center">
        <PackageSearch className="h-7 w-7 text-muted" />
        <p className="text-sm font-medium">
          {hasFilters ? "No outfits match your filters" : "No outfits found"}
        </p>
        {hasFilters && (
          <p className="text-xs text-muted">Try adjusting your search or filters.</p>
        )}
      </div>
    );
  }

  const columns: DataTableColumn<OutfitListItem>[] = [
    {
      id: "outfit",
      header: "Outfit",
      isRowHeader: true,
      cellClassName: "max-w-[200px]",
      renderCell: (outfit) => (
        <>
          <p className="truncate font-medium">{outfit.name}</p>
          <div className="mt-1 flex items-center gap-1.5">
            <span className="truncate text-xs text-muted">
              {outfit.type}{outfit.maggamRequired && " · Maggam"}
            </span>
            {outfit.priority > 0 && (() => {
              const priority = getPriorityOption(outfit.priority);
              return (
                <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${priority.className}`}>
                  {priority.label}
                </span>
              );
            })()}
          </div>
        </>
      ),
    },
    {
      id: "customer",
      header: "Customer",
      cellClassName: "max-w-[200px]",
      renderCell: (outfit) => (
        <>
          <div className="truncate text-sm font-medium text-foreground">
            {outfit.customerName || "—"}
          </div>
          <div className="mt-1 flex min-w-0 items-center gap-2 text-xs text-muted">
            <span className="min-w-0 flex-1 truncate">
              <span className="font-semibold">Des:</span>{" "}
              {outfit.designerName || "—"}
            </span>
            <span className="min-w-0 flex-1 truncate">
              <span className="font-semibold">Mst:</span>{" "}
              {outfit.masterName || "—"}
            </span>
          </div>
        </>
      ),
    },
    {
      id: "status",
      header: "Status",
      renderCell: (outfit) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <OutfitStatusBadge status={outfit.status} className="text-[10px]" />
          {outfit.status === "WAITING_FOR_DEPENDENCIES" && (
            <Badge variant="destructive" className="text-[10px]">Blocked</Badge>
          )}
        </div>
      ),
    },
    {
      id: "material",
      header: "Material",
      stopRowAction: true,
      renderCell: (outfit) => (
        outfit.customerMaterialImageUrl ? (
          <button
            type="button"
            aria-label={`View material images for ${outfit.name}`}
            onClick={() => onOpenMaterial(outfit.customerMaterialImages)}
            className="relative block h-11 w-11 overflow-hidden rounded-md border bg-surface-secondary transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            <Image
              src={outfit.customerMaterialImageUrl}
              alt="Customer material"
              fill
              sizes="44px"
              className="object-cover"
            />
            {outfit.customerMaterialImages.length > 1 && (
              <span className="absolute bottom-0 right-0 rounded-tl bg-black/70 px-1 text-[9px] font-bold leading-4 text-white">
                {outfit.customerMaterialImages.length}
              </span>
            )}
          </button>
        ) : (
          <div className="flex h-11 w-11 items-center justify-center rounded-md border border-dashed bg-surface-secondary/40">
            <ImageOff className="h-4 w-4 text-muted/50" />
          </div>
        )
      ),
    },
    {
      id: "delivery",
      header: "Delivery",
      cellClassName: "whitespace-nowrap",
      renderCell: (outfit) => {
        const urgent = isDeliveryUrgent(outfit.deliveryDate);
        return (
          <span className={urgent ? "font-medium text-red-600" : "text-muted"}>
            {outfit.deliveryDate ? formatDate(outfit.deliveryDate) : "—"}
            {urgent && <AlertTriangle className="ml-1 inline h-3.5 w-3.5" />}
          </span>
        );
      },
    },
    ...(!isMaster ? [{
      id: "update-status",
      header: "Update Status",
      stopRowAction: true,
      renderCell: (outfit: OutfitListItem) => (
        <OutfitStatusUpdater outfitId={outfit.id} listQueryKey={listQueryKey} />
      ),
    }] : []),
  ];

  return (
    <div
      className={cn(
        "hidden overflow-x-auto md:block transition-opacity duration-150",
        isFetching && !isLoading && "opacity-60 pointer-events-none"
      )}
    >
      <DataTable
        ariaLabel="Outfits"
        rows={outfits}
        columns={columns}
        getRowKey={(outfit) => outfit.id}
        tableClassName="min-w-[900px]"
        rowClassName="cursor-pointer transition-colors hover:bg-surface-secondary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus"
        onRowAction={onSelectOutfit}
        renderEmptyState={renderEmptyState}
        pagination="server"
        controlledPage={page}
        controlledPageSize={limit}
        controlledTotalPages={Math.ceil(total / limit) || 1}
        controlledTotal={total}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </div>
  );
}
