"use client";

import { DashboardHeader } from "@/app/dashboard/dashboard-header";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { format, isToday, isTomorrow, isPast } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs } from "@/components/ui/tabs";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { AlertCircle, Calendar, Shirt, CalendarCheck, Package, Clock, AlertTriangle, PackageSearch } from "lucide-react";
import { toast } from "@/hooks/use-toast";

function dateLabel(date: string | Date | null | undefined): string {
  if (!date) return "No date set";
  const d = new Date(date);
  if (isToday(d)) return "Today";
  if (isTomorrow(d)) return "Tomorrow";
  if (isPast(d)) return `${Math.ceil((Date.now() - d.getTime()) / 86400000)}d overdue`;
  return format(d, "dd MMM yyyy");
}

function dateColor(date: string | Date | null | undefined): string {
  if (!date) return "text-muted";
  const d = new Date(date);
  if (isPast(d) && !isToday(d)) return "text-red-600 font-semibold";
  if (isToday(d)) return "text-amber-600 font-semibold";
  return "text-foreground";
}

// ─── Inline date setter ──────────────────────────────────────────────────────
function SetDateButton({
  outfitId,
  currentDate,
  field,
  label,
}: {
  outfitId: string;
  currentDate: string | null | undefined;
  field: "trialDate" | "deliveryDate";
  label: string;
}) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState<Date | undefined>(
    currentDate ? new Date(currentDate) : undefined
  );

  const mutation = useMutation({
    mutationFn: async (newDate: Date | undefined) => {
      const res = await fetch(`/api/outfits/${outfitId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: newDate?.toISOString() ?? null }),
      });
      if (!res.ok) throw new Error("Failed to update date");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments-trials"] });
      queryClient.invalidateQueries({ queryKey: ["appointments-deliveries"] });
      toast({ title: `${label} updated` });
      setOpen(false);
    },
    onError: () => {
      toast({ variant: "destructive", title: "Failed to update date" });
    },
  });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="inline-flex h-7 flex-row items-center justify-center gap-1.5 whitespace-nowrap text-xs"
        >
          <CalendarCheck className="h-3 w-3 shrink-0" />
          <span className="inline-flex items-center whitespace-nowrap">
            {date ? format(date, "dd MMM") : `Set ${label}`}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto overflow-hidden rounded-xl p-0">
        <CalendarPicker
          mode="single"
          selected={date}
          onSelect={(d) => setDate(d)}
          initialFocus
        />
        <div className="flex gap-2 p-3 border-t">
          <Button
            size="sm"
            className="flex-1 text-xs"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate(date)}
          >
            {mutation.isPending ? "Saving..." : "Confirm"}
          </Button>
          {date && (
            <Button
              size="sm"
              variant="ghost"
              className="text-xs text-muted"
              onClick={() => { setDate(undefined); mutation.mutate(undefined); }}
            >
              Clear
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

// ─── Outfit appointment card ──────────────────────────────────────────────────
function AppointmentCard({
  outfit,
  dateField,
  dateLabel: dateLabelText,
}: {
  outfit: any;
  dateField: "trialDate" | "deliveryDate";
  dateLabel: string;
}) {
  const date = outfit[dateField];

  return (
    <Card className="relative transition-shadow hover:shadow-md">
      <CardContent className="pt-4 pb-3">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <Shirt className="h-3.5 w-3.5 text-accent shrink-0" />
              <p className="font-semibold text-sm truncate">{outfit.name}</p>
            </div>
            <p className="text-xs text-muted ml-5 truncate">
              {outfit.customerName}
              {outfit.orderNumber && ` · ${outfit.orderNumber}`}
            </p>
          </div>
          <OutfitStatusBadge status={outfit.status} className="text-[10px] shrink-0" />
        </div>

        {/* Date row */}
        <div className="ml-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-1.5">
            <Clock className="h-3 w-3 text-muted shrink-0" />
            <span className={`min-w-0 text-xs ${dateColor(date)}`}>
              {date ? dateLabel(date) : (
                <span className="text-muted italic text-[11px]">No {dateLabelText} set</span>
              )}
            </span>
            {date && isPast(new Date(date)) && !isToday(new Date(date)) && (
              <AlertTriangle className="h-3 w-3 text-red-500" />
            )}
          </div>
          <div className="relative z-10 flex items-center gap-1.5 self-end sm:self-auto">
            <SetDateButton
              outfitId={outfit.id}
              currentDate={date}
              field={dateField}
              label={dateLabelText}
            />
          </div>
        </div>
      </CardContent>
      <Link
        href={`/dashboard/outfits/${outfit.id}?from=appointments`}
        aria-label={`View outfit details for ${outfit.name}`}
        className="absolute inset-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus"
      />
    </Card>
  );
}

function AppointmentCardSkeleton() {
  const shimmer = "skeleton-shimmer rounded bg-surface-secondary";

  return (
    <Card aria-hidden="true">
      <CardContent className="space-y-3 pt-4 pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-2">
            <div className={`${shimmer} h-4 w-40 max-w-full`} />
            <div className={`${shimmer} ml-5 h-3 w-48 max-w-full`} />
          </div>
          <div className={`${shimmer} h-5 w-24 rounded-full`} />
        </div>
        <div className="ml-5 flex flex-col gap-2 border-t pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className={`${shimmer} h-4 w-32`} />
          <div className={`${shimmer} h-7 w-28`} />
        </div>
      </CardContent>
    </Card>
  );
}

function appointmentDateText(date: string | Date): string {
  const value = new Date(date);
  if (isToday(value)) return "Today";
  if (isTomorrow(value)) return "Tomorrow";
  if (isPast(value)) return `${Math.ceil((Date.now() - value.getTime()) / 86400000)}d overdue`;
  return format(value, "dd MMM yyyy");
}

function AppointmentDesktopTable({
  outfits,
  isLoading,
  error,
  dateField,
  dateLabel,
  onOpenOutfit,
}: {
  outfits: any[];
  isLoading: boolean;
  error: Error | null;
  dateField: "trialDate" | "deliveryDate";
  dateLabel: string;
  onOpenOutfit: (outfitId: string) => void;
}) {
  const undatedCount = outfits.filter((outfit) => !outfit[dateField]).length;
  function renderEmptyState() {
    if (isLoading) {
      return (
        <div className="flex flex-col divide-y divide-border" role="status" aria-label={`Loading ${dateLabel.toLowerCase()} appointments`}>
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex items-center gap-4 px-4 py-3" aria-hidden="true">
              <div className="skeleton-shimmer h-3 w-36 rounded bg-surface-secondary" />
              <div className="skeleton-shimmer h-3 w-28 rounded bg-surface-secondary" />
              <div className="skeleton-shimmer h-3 w-24 rounded bg-surface-secondary" />
              <div className="skeleton-shimmer ml-auto h-7 w-24 rounded bg-surface-secondary" />
            </div>
          ))}
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex flex-col items-center gap-2 py-14 text-center">
          <AlertCircle className="h-6 w-6 text-danger" />
          <p className="text-sm font-medium text-danger">Failed to load {dateLabel.toLowerCase()} appointments</p>
          <p className="text-xs text-muted">{error.message}</p>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center gap-2 py-14 text-center">
        <PackageSearch className="h-7 w-7 text-muted" />
        <p className="text-sm font-medium">
          {dateField === "trialDate" ? "No outfits in trial stage" : "No outfits ready for delivery"}
        </p>
      </div>
    );
  }

  const columns: DataTableColumn<any>[] = [
    {
      id: "outfit",
      header: "Outfit",
      isRowHeader: true,
      cellClassName: "max-w-[220px]",
      renderCell: (outfit) => <span className="block truncate font-medium">{outfit.name}</span>,
    },
    {
      id: "customer",
      header: "Customer",
      cellClassName: "max-w-[220px]",
      renderCell: (outfit) => (
        <div className="min-w-0">
          <span className="block truncate">{outfit.customerName || "—"}</span>
          {outfit.orderNumber && (
            <span className="mt-0.5 block truncate text-xs text-muted">{outfit.orderNumber}</span>
          )}
        </div>
      ),
    },
    {
      id: "date",
      header: dateLabel,
      cellClassName: "whitespace-nowrap",
      renderCell: (outfit) => {
        const date = outfit[dateField];
        return (
          <span className={`text-xs ${dateColor(date)}`}>
            {date ? appointmentDateText(date) : "Not scheduled"}
            {date && isPast(new Date(date)) && !isToday(new Date(date)) && (
              <AlertTriangle className="ml-1 inline h-3 w-3" />
            )}
          </span>
        );
      },
    },
    {
      id: "status",
      header: "Status",
      renderCell: (outfit) => <OutfitStatusBadge status={outfit.status} className="text-[10px]" />,
    },
    {
      id: "schedule",
      header: "Schedule",
      headerClassName: "text-right",
      cellClassName: "text-right",
      stopRowAction: true,
      renderCell: (outfit) => (
        <SetDateButton
          outfitId={outfit.id}
          currentDate={outfit[dateField]}
          field={dateField}
          label={dateLabel}
        />
      ),
    },
  ];

  return (
    <div className="hidden md:block">
      {undatedCount > 0 && (
        <div className="mb-2 flex items-start gap-1 text-xs text-amber-600">
          <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
          {undatedCount} {dateField === "trialDate" ? "trial(s) have no date set." : "outfit(s) have no delivery date."}
        </div>
      )}
      <DataTable
        ariaLabel={`${dateLabel} appointments`}
        rows={outfits}
        columns={columns}
        getRowKey={(outfit) => outfit.id}
        tableClassName="min-w-[700px] text-xs"
        rowClassName="cursor-pointer transition-colors hover:bg-surface-secondary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus"
        onRowAction={(outfit) => onOpenOutfit(outfit.id)}
        renderEmptyState={renderEmptyState}
        pagination="client"
        defaultPageSize={25}
      />
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────
export default function AppointmentsPage() {
  const router = useRouter();

  const { data: trials, isLoading: trialsLoading, error: trialsError } = useQuery({
    queryKey: ["appointments-trials"],
    queryFn: async () => {
      const res = await fetch("/api/outfits?status=TRIAL&limit=100");
      if (!res.ok) throw new Error("Failed to fetch");
      const d = await res.json();
      return d.outfits || [];
    },
  });

  const { data: deliveries, isLoading: deliveriesLoading, error: deliveriesError } = useQuery({
    queryKey: ["appointments-deliveries"],
    queryFn: async () => {
      const res = await fetch("/api/outfits?status=READY_FOR_DELIVERY&limit=100");
      if (!res.ok) throw new Error("Failed to fetch");
      const d = await res.json();
      return d.outfits || [];
    },
  });

  const trialsCount = trials?.length ?? 0;
  const deliveriesCount = deliveries?.length ?? 0;

  // Sort: overdue first, then by date asc, then undated last
  function sortByDate(list: any[], field: string) {
    return [...(list ?? [])].sort((a, b) => {
      if (!a[field] && !b[field]) return 0;
      if (!a[field]) return 1;
      if (!b[field]) return -1;
      return new Date(a[field]).getTime() - new Date(b[field]).getTime();
    });
  }

  return (
    <div className="min-w-0 space-y-4">
      <DashboardHeader>
        <h1 className="text-xl font-bold sm:text-2xl">Appointments</h1>
        <p className="text-xs text-muted">
          Schedule trials and deliveries · {trialsCount + deliveriesCount} pending
        </p>
      </DashboardHeader>

      <Tabs
        ariaLabel="Appointments"
        className="w-full min-w-0 [&_[data-slot=tabs-tab]]:w-auto [&_[data-slot=tabs-tab]]:shrink-0"
        defaultSelectedKey="trials"
        tabs={[
          {
            key: "trials",
            label: (
              <>
                <Calendar className="h-3.5 w-3.5" />
                Trials
                {trialsCount > 0 && (
                  <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">{trialsCount}</Badge>
                )}
              </>
            ),
            content: (
              <>
                <AppointmentDesktopTable
                  outfits={sortByDate(trials ?? [], "trialDate")}
                  isLoading={trialsLoading}
                  error={trialsError}
                  dateField="trialDate"
                  dateLabel="Trial Date"
                  onOpenOutfit={(outfitId) => router.push(`/dashboard/outfits/${outfitId}?from=appointments`)}
                />
                {trialsLoading ? (
                  <div className="space-y-2 md:hidden" role="status" aria-label="Loading trials">
                    {[1, 2, 3].map((i) => <AppointmentCardSkeleton key={i} />)}
                  </div>
                ) : trialsCount === 0 ? (
                  <Card className="md:hidden">
                    <CardContent className="py-12 text-center text-sm text-muted">
                      No outfits in trial stage
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-2 md:hidden">
                    {(trials ?? []).filter((o: any) => !o.trialDate).length > 0 && (
                      <div className="mb-1 flex items-start gap-1 text-xs text-amber-600">
                        <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                        {(trials ?? []).filter((o: any) => !o.trialDate).length} trial(s) have no date set — tap "Set Trial Date" to schedule.
                      </div>
                    )}
                    {sortByDate(trials ?? [], "trialDate").map((outfit: any) => (
                      <AppointmentCard
                        key={outfit.id}
                        outfit={outfit}
                        dateField="trialDate"
                        dateLabel="Trial Date"
                      />
                    ))}
                  </div>
                )}
              </>
            ),
          },
          {
            key: "deliveries",
            label: (
              <>
                <Package className="h-3.5 w-3.5" />
                Deliveries
                {deliveriesCount > 0 && (
                  <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">{deliveriesCount}</Badge>
                )}
              </>
            ),
            content: (
              <>
                <AppointmentDesktopTable
                  outfits={sortByDate(deliveries ?? [], "deliveryDate")}
                  isLoading={deliveriesLoading}
                  error={deliveriesError}
                  dateField="deliveryDate"
                  dateLabel="Delivery Date"
                  onOpenOutfit={(outfitId) => router.push(`/dashboard/outfits/${outfitId}?from=appointments`)}
                />
                {deliveriesLoading ? (
                  <div className="space-y-2 md:hidden" role="status" aria-label="Loading deliveries">
                    {[1, 2, 3].map((i) => <AppointmentCardSkeleton key={i} />)}
                  </div>
                ) : deliveriesCount === 0 ? (
                  <Card className="md:hidden">
                    <CardContent className="py-12 text-center text-sm text-muted">
                      No outfits ready for delivery
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-2 md:hidden">
                    {(deliveries ?? []).filter((o: any) => !o.deliveryDate).length > 0 && (
                      <div className="mb-1 flex items-start gap-1 text-xs text-amber-600">
                        <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                        {(deliveries ?? []).filter((o: any) => !o.deliveryDate).length} outfit(s) have no delivery date.
                      </div>
                    )}
                    {sortByDate(deliveries ?? [], "deliveryDate").map((outfit: any) => (
                      <AppointmentCard
                        key={outfit.id}
                        outfit={outfit}
                        dateField="deliveryDate"
                        dateLabel="Delivery Date"
                      />
                    ))}
                  </div>
                )}
              </>
            ),
          },
        ]}
      />
    </div>
  );
}
