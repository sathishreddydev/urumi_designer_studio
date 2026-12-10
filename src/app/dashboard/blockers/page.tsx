"use client";

import { DashboardHeader } from "@/app/dashboard/dashboard-header";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import { LoadingButton } from "@/components/ui/loading-button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { AlertCircle, AlertTriangle, CheckCircle, Clock, Shirt, User } from "lucide-react";
import { formatDate, formatStatus } from "@/lib/utils";
import { usePermissions } from "@/hooks/use-permissions";
import { toast } from "@/hooks/use-toast";

const TYPE_COLORS: Record<string, string> = {
  FABRIC: "bg-orange-100 text-orange-700",
  LINING: "bg-blue-100 text-blue-700",
  DYEING: "bg-purple-100 text-purple-700",
  ACCESSORIES: "bg-pink-100 text-pink-700",
  STONES: "bg-amber-100 text-amber-700",
  CANVAS: "bg-cyan-100 text-cyan-700",
  CUPS: "bg-teal-100 text-teal-700",
};

export default function BlockersPage() {
  const queryClient = useQueryClient();
  const { can } = usePermissions();

  const { data: blockers, isLoading, error } = useQuery({
    queryKey: ["active-blockers"],
    queryFn: async () => {
      const res = await fetch("/api/dependencies");
      if (!res.ok) throw new Error("Failed to load blockers");
      return res.json();
    },
  });

  const resolveMutation = useMutation({
    mutationFn: async ({ outfitId, depId }: { outfitId: string; depId: string }) => {
      const res = await fetch(`/api/outfits/${outfitId}/dependencies`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dependencyId: depId, status: "AVAILABLE" }),
      });
      if (!res.ok) throw new Error("Failed to resolve");
      return res.json();
    },
    onSuccess: (_data, { outfitId }) => {
      queryClient.invalidateQueries({ queryKey: ["active-blockers"] });
      // Unblocking a dependency may enable new transitions — refresh the transitions cache
      queryClient.invalidateQueries({ queryKey: ["outfit-transitions", outfitId] });
      // Refresh the production board's bulk-transition cache.
      queryClient.invalidateQueries({ queryKey: ["bulk-transitions-production"] });
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Failed to resolve blocker", description: error.message });
    },
  });

  const rows = blockers ?? [];

  function renderEmptyState() {
    if (isLoading) {
      const shimmer = "skeleton-shimmer rounded bg-surface-secondary";
      return (
        <div className="space-y-0" role="status" aria-label="Loading blockers">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex items-center gap-4 border-b px-4 py-3 last:border-0">
              <div className={`${shimmer} h-5 w-24 rounded-full`} />
              <div className={`${shimmer} h-4 w-36`} />
              <div className={`${shimmer} h-3 w-28`} />
              <div className={`${shimmer} ml-auto h-7 w-28`} />
            </div>
          ))}
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex flex-col items-center gap-2 py-14 text-center">
          <AlertCircle className="h-6 w-6 text-danger" />
          <p className="text-sm font-medium text-danger">Failed to load blockers</p>
          <p className="text-xs text-muted">{error.message}</p>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center gap-2 py-14 text-center">
        <CheckCircle className="h-8 w-8 text-green-500" />
        <p className="text-sm font-medium">All Clear</p>
        <p className="text-xs text-muted">No active blockers. Production is running smoothly.</p>
      </div>
    );
  }

  const columns: DataTableColumn<any>[] = [
    {
      id: "dependency",
      header: "Dependency",
      isRowHeader: true,
      renderCell: (blocker) => (
        <Badge className={TYPE_COLORS[blocker.type] || "bg-gray-100 text-gray-700"}>
          {formatStatus(blocker.type)}
        </Badge>
      ),
    },
    {
      id: "outfit",
      header: "Outfit",
      cellClassName: "max-w-[200px]",
      renderCell: (blocker) => (
        <div className="min-w-0">
          <Link
            href={`/dashboard/outfits/${blocker.outfit?.id}?from=blockers`}
            className="block truncate font-medium hover:underline"
          >
            {blocker.outfit?.name || "Unknown outfit"}
          </Link>
          <span className="text-xs text-muted">{blocker.outfit?.type || "—"}</span>
        </div>
      ),
    },
    {
      id: "customer",
      header: "Customer",
      cellClassName: "whitespace-nowrap text-muted",
      renderCell: (blocker) => blocker.customerName || "—",
    },
    {
      id: "created",
      header: "Blocked Since",
      cellClassName: "whitespace-nowrap text-muted",
      renderCell: (blocker) => formatDate(blocker.createdAt),
    },
    {
      id: "outfit-status",
      header: "Outfit Status",
      renderCell: (blocker) => blocker.outfit?.status
        ? <OutfitStatusBadge status={blocker.outfit.status} className="text-[10px]" />
        : "—",
    },
    {
      id: "notes",
      header: "Notes",
      cellClassName: "max-w-[200px] truncate text-muted",
      renderCell: (blocker) => blocker.notes || "—",
    },
    {
      id: "action",
      header: "Action",
      headerClassName: "text-right",
      cellClassName: "text-right",
      stopRowAction: true,
      renderCell: (blocker) => can("update", "dependency") && blocker.status !== "AVAILABLE" ? (
        <LoadingButton
          size="sm"
          variant="outline"
          className="whitespace-nowrap text-green-700 border-green-300 hover:bg-green-50 hover:text-green-800"
          loading={resolveMutation.isPending}
          loadingText="Resolving..."
          onClick={() => resolveMutation.mutate({ outfitId: blocker.outfitId, depId: blocker.id })}
        >
          <CheckCircle className="h-3.5 w-3.5" /> Mark Resolved
        </LoadingButton>
      ) : null,
    },
  ];

  return (
    <div className="space-y-4">
      <DashboardHeader>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-red-500 shrink-0" />
          <span>Blockers</span>
        </h1>
        <p className="text-xs text-muted">
          {isLoading
            ? "Loading active dependency blockers..."
            : error
              ? "Could not load active dependency blockers"
              : `${rows.length} active dependency blocker${rows.length !== 1 ? "s" : ""} across all outfits`}
        </p>
      </DashboardHeader>

      <div className="hidden overflow-x-auto md:block">
        <DataTable
          ariaLabel="Active blockers"
          rows={rows}
          columns={columns}
          getRowKey={(blocker) => blocker.id}
          tableClassName="min-w-[900px] text-xs"
          renderEmptyState={renderEmptyState}
          pagination="client"
          defaultPageSize={25}
        />
      </div>

      <div className="space-y-3 md:hidden">
        {isLoading ? (
          <div className="space-y-3" role="status" aria-label="Loading blockers">
            {[0, 1, 2].map((row) => (
              <Card key={row} aria-hidden="true" className="border-l-4 border-l-red-400">
                <CardContent className="space-y-3 pt-4 pb-4">
                  <div className="flex flex-wrap gap-2">
                    <div className="skeleton-shimmer h-5 w-24 rounded-full bg-surface-secondary" />
                    <div className="skeleton-shimmer h-5 w-20 rounded-full bg-surface-secondary" />
                  </div>
                  <div className="skeleton-shimmer h-4 w-52 max-w-full rounded bg-surface-secondary" />
                  <div className="skeleton-shimmer h-3 w-36 rounded bg-surface-secondary" />
                  <div className="flex justify-end border-t pt-3">
                    <div className="skeleton-shimmer h-8 w-32 rounded bg-surface-secondary" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : error ? (
          <Card role="alert">
            <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
              <AlertCircle className="h-6 w-6 text-danger" />
              <p className="text-sm font-medium text-danger">Failed to load blockers</p>
              <p className="text-xs text-muted">{error.message}</p>
            </CardContent>
          </Card>
        ) : rows.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <CheckCircle className="mx-auto mb-3 h-10 w-10 text-green-500" />
              <p className="font-medium">All Clear</p>
              <p className="text-sm text-muted">No active blockers. Production is running smoothly.</p>
            </CardContent>
          </Card>
        ) : (
          rows.map((blocker: any) => (
            <Card key={blocker.id} className="border-l-4 border-l-red-400">
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <Badge className={TYPE_COLORS[blocker.type] || "bg-gray-100 text-gray-700"}>
                      {formatStatus(blocker.type)}
                    </Badge>
                    <Badge variant={blocker.status === "BLOCKED" ? "destructive" : "secondary"}>
                      {formatStatus(blocker.status)}
                    </Badge>
                  </div>
                  <span className="flex shrink-0 items-center gap-1 text-[11px] text-muted">
                    <Clock className="h-3 w-3" /> {formatDate(blocker.createdAt)}
                  </span>
                </div>

                <Link
                  href={`/dashboard/outfits/${blocker.outfit?.id}?from=blockers`}
                  className="flex min-w-0 items-start gap-2 hover:underline"
                >
                  <Shirt className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">
                      {blocker.outfit?.name || "Unknown outfit"}
                    </span>
                    <span className="block text-xs text-muted">{blocker.outfit?.type || "—"}</span>
                  </span>
                </Link>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="flex min-w-0 items-center gap-1.5 text-muted">
                    <User className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{blocker.customerName || "Unknown customer"}</span>
                  </span>
                  {blocker.outfit?.status && (
                    <OutfitStatusBadge status={blocker.outfit.status} className="text-[10px]" />
                  )}
                </div>

                {blocker.notes && (
                  <p className="rounded bg-surface-secondary/50 px-2 py-1.5 text-xs text-muted">
                    {blocker.notes}
                  </p>
                )}

                {can("update", "dependency") && blocker.status !== "AVAILABLE" && (
                  <div className="flex justify-end border-t pt-3">
                    <LoadingButton
                      size="sm"
                      variant="outline"
                      className="text-green-700 border-green-300 hover:bg-green-50 hover:text-green-800"
                      loading={resolveMutation.isPending}
                      loadingText="Resolving..."
                      onClick={() => resolveMutation.mutate({ outfitId: blocker.outfitId, depId: blocker.id })}
                    >
                      <CheckCircle className="h-3.5 w-3.5" /> Mark Resolved
                    </LoadingButton>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
