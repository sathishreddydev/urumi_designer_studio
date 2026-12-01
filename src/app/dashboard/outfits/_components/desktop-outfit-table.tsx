"use client";

import Image from "next/image";
import { AlertTriangle, ImageOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { formatDate } from "@/lib/utils";
import { getPriorityOption } from "@/components/outfit-form-fields";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import { OutfitStatusUpdater } from "./outfit-status-updater";
import { isDeliveryUrgent, type OutfitListItem } from "./outfit-list-types";

interface DesktopOutfitTableProps {
  outfits: OutfitListItem[];
  isMaster: boolean;
  listQueryKey: unknown[];
  onSelectOutfit: (outfit: OutfitListItem) => void;
  onOpenMaterial: (images: OutfitListItem["customerMaterialImages"]) => void;
}

export function DesktopOutfitTable({
  outfits,
  isMaster,
  listQueryKey,
  onSelectOutfit,
  onOpenMaterial,
}: DesktopOutfitTableProps) {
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
            <span className="truncate text-xs text-muted-foreground">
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
          <div className="mt-1 flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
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
            className="relative block h-11 w-11 overflow-hidden rounded-md border bg-muted transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
          <div className="flex h-11 w-11 items-center justify-center rounded-md border border-dashed bg-muted/40">
            <ImageOff className="h-4 w-4 text-muted-foreground/50" />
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
          <span className={urgent ? "font-medium text-red-600" : "text-muted-foreground"}>
            {formatDate(outfit.deliveryDate)}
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
    <div className="hidden overflow-x-auto rounded-xl border bg-card md:block">
      <DataTable
        ariaLabel="Outfits"
        rows={outfits}
        columns={columns}
        getRowKey={(outfit) => outfit.id}
        tableClassName="min-w-[900px]"
        rowClassName="cursor-pointer transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        onRowAction={onSelectOutfit}
      />
    </div>
  );
}
