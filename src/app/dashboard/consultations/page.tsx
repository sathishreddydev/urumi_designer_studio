"use client";

import { DashboardHeader } from "@/app/dashboard/dashboard-header";
import { DashboardLoading } from "@/app/dashboard/dashboard-loading";
import { Suspense } from "react";
import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FilterChip } from "@/components/filter-chip";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Plus, ShoppingBag, Shirt, User,
  ChevronRight, ClipboardList,
  CalendarIcon, Package, CalendarCheck,
} from "lucide-react";
import { formatDate } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { SearchInput } from "@/components/ui/searchInput";
import OrderForm from "@/components/order-form";

// ─── Types ────────────────────────────────────────────────────────────────────
type OutfitIdea = {
  id: string;
  type: string;
  notes: string;
  estimatedPrice: number | null;
  fabricSwatches: (string | { url: string; filename?: string })[];
};

type Consultation = {
  id: string;
  customerId: string;
  customerName: string;
  customerMobile: string;
  createdByName: string;
  status: "draft" | "converted" | "cancelled";
  notes: string | null;
  estimatedAmount: string | null;
  convertedOrderId: string | null;
  outfitIdeas: OutfitIdea[];
  consultationDate: string | null;
  expectedDeliveryDate: string | null;
  expectedTrialDate: string | null;
  createdAt: string;
  updatedAt: string;
};

const consultationShimmer = "skeleton-shimmer rounded bg-surface-secondary";

function customerPhone(customer: any): string {
  if (customer?.mobile && !customer.mobile.startsWith("no-phone_")) return customer.mobile;
  if (customer?.linkedCustomer?.mobile && !customer.linkedCustomer.mobile.startsWith("no-phone_")) {
    return `${customer.linkedCustomer.mobile} (linked customer)`;
  }
  return "No phone";
}

// ─── Consultation Card ────────────────────────────────────────────────────────
function ConsultationCard({ consultation }: { consultation: Consultation }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [confirmCancel, setConfirmCancel] = useState(false);

  const cancelMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/consultations/${consultation.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["consultations"] });
      toast({ title: "Consultation cancelled" });
    },
    onError: () => toast({ variant: "destructive", title: "Failed to cancel" }),
  });

  const totalEstimate = consultation.estimatedAmount
    ? Number(consultation.estimatedAmount)
    : consultation.outfitIdeas?.reduce((s, i) => s + (i.estimatedPrice || 0), 0) ?? 0;

  return (
    <>
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="pt-4 pb-3 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-accent shrink-0" />
                <p className="font-semibold text-sm truncate">{consultation.customerName}</p>
              </div>
              <p className="text-xs text-muted ml-5">{consultation.customerMobile}</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Badge
                variant={consultation.status === "converted" ? "default" : consultation.status === "cancelled" ? "destructive" : "secondary"}
                className="text-[10px]"
              >
                {consultation.status}
              </Badge>
              <span className="text-[10px] text-muted">{formatDate(consultation.createdAt)}</span>
            </div>
          </div>

          {consultation.notes && (
            <p className="text-xs text-muted bg-surface-secondary/40 rounded px-2.5 py-1.5 line-clamp-2">
              {consultation.notes}
            </p>
          )}

          {/* Dates row */}
          {(consultation.consultationDate || consultation.expectedTrialDate || consultation.expectedDeliveryDate) && (
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {consultation.consultationDate && (
                <span className="flex items-center gap-1 text-[11px] text-muted">
                  <CalendarIcon className="h-3 w-3" />
                  {formatDate(consultation.consultationDate)}
                </span>
              )}
              {consultation.expectedTrialDate && (
                <span className="flex items-center gap-1 text-[11px] text-blue-600">
                  <CalendarCheck className="h-3 w-3" />
                  Trial: {formatDate(consultation.expectedTrialDate)}
                </span>
              )}
              {consultation.expectedDeliveryDate && (
                <span className="flex items-center gap-1 text-[11px] text-amber-600">
                  <Package className="h-3 w-3" />
                  Delivery: {formatDate(consultation.expectedDeliveryDate)}
                </span>
              )}
            </div>
          )}

          {consultation.outfitIdeas?.length > 0 && (
            <div className="space-y-1">
              {consultation.outfitIdeas.map((idea, i) => (
                <div key={i} className="flex items-center justify-between text-xs rounded bg-surface-secondary/30 px-2.5 py-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Shirt className="h-3 w-3 text-muted shrink-0" />
                    <span className="font-medium truncate">{idea.type || "Unnamed"}</span>
                    {idea.notes && <span className="text-muted truncate hidden sm:inline">· {idea.notes}</span>}
                  </div>
                  {idea.estimatedPrice && (
                    <span className="font-medium shrink-0 ml-2">₹{idea.estimatedPrice.toLocaleString()}</span>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="text-xs text-muted">
              {consultation.outfitIdeas?.length || 0} outfit{consultation.outfitIdeas?.length !== 1 ? "s" : ""}
              {totalEstimate > 0 && <span className="ml-2 font-semibold text-foreground">· ₹{totalEstimate.toLocaleString()} est.</span>}
            </div>

            {consultation.status === "draft" && (
              <div className="flex items-center gap-1.5">
                <Button variant="ghost" size="sm" className="h-7 text-xs text-danger hover:text-danger"
                  onClick={() => setConfirmCancel(true)}>
                  Cancel
                </Button>
                <Button size="sm" className="h-7 text-xs gap-1"
                  onClick={() => router.push(`/dashboard/orders/new?consultationId=${encodeURIComponent(consultation.id)}`)}>
                  <ShoppingBag className="h-3 w-3" /> Convert to Order
                </Button>
              </div>
            )}

            {consultation.status === "converted" && consultation.convertedOrderId && (
              <Link href={`/dashboard/orders/${consultation.convertedOrderId}?from=consultations`}>
                <Button variant="outline" size="sm" className="h-7 text-xs gap-1">
                  <ChevronRight className="h-3 w-3" /> View Order
                </Button>
              </Link>
            )}
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={confirmCancel} onOpenChange={setConfirmCancel}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel consultation?</AlertDialogTitle>
            <AlertDialogDescription>Marks it as cancelled. It won't be deleted.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Go back</AlertDialogCancel>
            <AlertDialogAction className="bg-danger text-white hover:bg-danger/90"
              onClick={() => { setConfirmCancel(false); cancelMutation.mutate(); }}>
              Cancel consultation
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function ConsultationsPage() {
  return (
    <Suspense fallback={<DashboardLoading variant="list" />}>
      <ConsultationsPageContent />
    </Suspense>
  );
}

function ConsultationsPageContent() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [showForm, setShowForm] = useState(searchParams.get("newConsultation") === "1");
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "all");

  const syncToUrl = useCallback((overrides: Record<string, string> = {}) => {
    const next = {
      search: overrides.search !== undefined ? overrides.search : search,
      status: overrides.status !== undefined ? overrides.status : statusFilter,
    };
    const params = new URLSearchParams();
    if (next.search) params.set("search", next.search);
    if (next.status) params.set("status", next.status);
    const qs = params.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  }, [search, statusFilter, pathname, router]);

  const { data, isLoading } = useQuery({
    queryKey: ["consultations", statusFilter, search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      if (search) params.set("search", search);
      const res = await fetch(`/api/consultations?${params}`);
      if (!res.ok) throw new Error("Failed");
      return res.json() as Promise<Consultation[]>;
    },
  });

  const consultationList = data || [];

  function handleStatusFilter(value: string) {
    const nextStatus = statusFilter === value && value !== "all" ? "all" : value;
    setStatusFilter(nextStatus);
    syncToUrl({ status: nextStatus });
  }

  function closeForm() {
    setShowForm(false);
    const params = new URLSearchParams(searchParams.toString());
    params.delete("newConsultation");
    params.delete("customerId");
    const query = params.toString();
    router.replace(`${pathname}${query ? `?${query}` : ""}`, { scroll: false });
  }

  // ── When form is open, show only the form ────────────────────────────
  if (showForm) {
    return (
      <div className="mx-auto w-full max-w-5xl">
        <Card>
          <CardContent className="p-4 sm:p-6">
            <OrderForm
              mode="consultation"
              onCancel={closeForm}
              onSaved={() => {
                queryClient.invalidateQueries({ queryKey: ["consultations"] });
                closeForm();
              }}
              initialCustomerId={searchParams.get("customerId")}
            />
          </CardContent>
        </Card>
      </div>
    );
  }
  const hasFilters = search || statusFilter;
  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    router.replace(pathname, { scroll: false });
  }
  // ── List view ─────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      <DashboardHeader className="flex items-center justify-between gap-5">
        <div className="shrink-0">
          <h1 className="text-xl font-bold leading-tight sm:text-2xl">Consultations</h1>
        </div>
        <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
          <SearchInput
            placeholder="Search consultations..."
            value={search}
            onChange={(value) => { setSearch(value); syncToUrl({ search: value }); }}
          />
          <Button aria-label="New consultation" className="h-9 w-9 shrink-0 p-0 sm:h-9 sm:w-auto sm:px-4" onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4 sm:mr-1" />
            <span className="hidden sm:inline">New Consultation</span>
          </Button>
        </div>
      </DashboardHeader>

      <div className="-mx-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:overflow-visible sm:px-0">
        <div className="flex w-max min-w-full flex-nowrap items-center gap-2 sm:w-full sm:min-w-0 sm:flex-wrap">
          {[
            { value: "all", label: "All" },
            { value: "draft", label: "Draft" },
            { value: "converted", label: "Converted" },
            { value: "cancelled", label: "Cancelled" },
          ].map((filter) => (
            <FilterChip
              key={filter.value}
              active={statusFilter === filter.value}
              showClearIcon={filter.value !== "all"}
              onClick={() => handleStatusFilter(filter.value)}
            >
              {filter.label}
            </FilterChip>
          ))}
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="shrink-0 text-xs text-muted underline underline-offset-2">
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="space-y-3" role="status" aria-label="Loading consultations">
          {[0, 1, 2].map((row) => (
            <Card key={row} aria-hidden="true">
              <CardContent className="space-y-3 pt-4 pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className={`${consultationShimmer} h-4 w-40 max-w-full`} />
                    <div className={`${consultationShimmer} h-3 w-32`} />
                  </div>
                  <div className="flex gap-2">
                    <div className={`${consultationShimmer} h-5 w-20 rounded-full`} />
                    <div className={`${consultationShimmer} h-3 w-16`} />
                  </div>
                </div>
                <div className={`${consultationShimmer} h-10 w-full`} />
                <div className="flex flex-wrap gap-2">
                  <div className={`${consultationShimmer} h-3 w-24`} />
                  <div className={`${consultationShimmer} h-3 w-28`} />
                  <div className={`${consultationShimmer} h-3 w-24`} />
                </div>
                <div className={`${consultationShimmer} h-8 w-full`} />
                <div className="flex items-center justify-between border-t pt-3">
                  <div className={`${consultationShimmer} h-4 w-36`} />
                  <div className={`${consultationShimmer} h-7 w-32`} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : consultationList.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-2">
            <ClipboardList className="h-8 w-8 mx-auto text-muted/40" />
            <p className="text-sm text-muted">
              No consultations found
            </p>
            <Button size="sm" variant="outline" className="mt-2" onClick={() => setShowForm(true)}>
              <Plus className="h-3.5 w-3.5 mr-1.5" /> New Consultation
            </Button>

          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {consultationList.map((c) => <ConsultationCard key={c.id} consultation={c} />)}
        </div>
      )}
    </div>
  );
}
