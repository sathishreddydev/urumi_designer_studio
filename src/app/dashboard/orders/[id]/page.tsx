"use client";

import { DashboardHeader } from "@/app/dashboard/dashboard-header";
import { DashboardLoading } from "@/app/dashboard/dashboard-loading";

import { Suspense } from "react";
import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import { SelectField } from "@/components/ui/select-field";
import {
  ArrowLeft,
  CreditCard,
  Shirt,
  Trash2,
  ImageIcon,
  X,
  Calendar,
  ExternalLink,
  Plus,
  AlertTriangle,
  ChevronUp,
} from "lucide-react";

import { formatStatus, getStatusColor } from "@/lib/utils";
import { usePermissions } from "@/hooks/use-permissions";
import { LoadingButton } from "@/components/ui/loading-button";
import { toast } from "@/hooks/use-toast";
import { ImageViewer } from "@/components/image-viewer";
import { OutfitAttachmentChips } from "@/components/outfit-attachment-chips";
import { compressImage } from "@/lib/compress-image";
import {
  OutfitFormFields,
  OutfitFormValue,
  emptyOutfitFormValue,
} from "@/components/outfit-form-fields";
import {
  OutfitTransitionButtons,
  type OutfitTransition,
} from "@/components/outfit-transition-buttons";
import {
  WhatsAppNotificationDialog,
  WHATSAPP_NOTIFICATIONS_ENABLED,
  type WhatsAppNotificationPrompt,
} from "@/components/whatsapp-notification-dialog";
import { OrderDetailLoading } from "./order-detail-loading";

// ─── Per-Outfit Status Updater ───────────────────────────────────────────────

function OutfitStatusUpdater({
  outfitId,
  orderId,
  disabled,
}: {
  outfitId: string;
  orderId: string;
  disabled?: boolean;
}) {
  const queryClient = useQueryClient();
  const [whatsappPrompt, setWhatsappPrompt] = useState<WhatsAppNotificationPrompt | null>(null);

  const {
    data: transitions,
    isLoading: isTransitionsLoading,
    error: transitionsError,
  } = useQuery({
    queryKey: ["outfit-transitions", outfitId],
    queryFn: async () => {
      const res = await fetch(`/api/outfits/${outfitId}/transition`);
      if (!res.ok) {
        throw new Error(`Failed to load status updates (${res.status})`);
      }
      return res.json();
    },
    enabled: !disabled,
  });

  const transitionMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      const res = await fetch(`/api/outfits/${outfitId}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newStatus }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Transition failed");
      }
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      queryClient.invalidateQueries({
        queryKey: ["outfit-transitions", outfitId],
      });
      // Refresh the customer page so the updated outfit status shows on
      // navigate-back instead of the stale cached data.
      queryClient.invalidateQueries({ queryKey: ["customer"] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      toast({ title: "Status updated" });
      if (WHATSAPP_NOTIFICATIONS_ENABLED && data.notifyCustomer?.whatsappUrl) {
        setWhatsappPrompt({
          customerName: data.notifyCustomer.customerName,
          url: data.notifyCustomer.whatsappUrl,
        });
      }
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Failed",
        description: error.message,
      });
    },
  });

  const available: OutfitTransition[] = transitions?.availableTransitions ?? [];
  const blockedDelivery = available.find(
    (transition) => transition.status === "DELIVERED" && transition.blocked
  );

  return (
    <div className="contents">
      {!disabled && (
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-md bg-surface-secondary/50 px-2 py-2">
          <span className="text-[11px] font-medium text-muted shrink-0">
            Update Status
          </span>
          {isTransitionsLoading ? (
            <span className="text-xs text-muted">Loading…</span>
          ) : transitionsError ? (
            <span className="text-xs text-danger" role="alert">
              {transitionsError.message}
            </span>
          ) : available.length > 0 ? (
            <OutfitTransitionButtons
              transitions={available}
              onTransition={(status) => transitionMutation.mutate(status)}
              pendingStatus={transitionMutation.isPending ? (transitionMutation.variables ?? null) : null}
              containerClassName="min-w-0 flex-1 flex-wrap"
            />
          ) : (
            <span className="text-xs text-muted">No status updates available</span>
          )}
        </div>
      )}
      {!disabled && blockedDelivery?.reason && (
        <p
          className="flex items-start gap-1.5 rounded-md bg-amber-50/70 px-2 py-1.5 text-[11px] text-amber-800 dark:bg-amber-950/20 dark:text-amber-300"
          role="status"
          aria-live="polite"
        >
          <AlertTriangle aria-hidden="true" className="mt-0.5 h-3 w-3 shrink-0" />
          <span>Cannot mark as delivered: {blockedDelivery.reason}.</span>
        </p>
      )}
      <WhatsAppNotificationDialog
        prompt={whatsappPrompt}
        onClose={() => setWhatsappPrompt(null)}
      />
    </div>
  );
}

function customerPhone(customer: any) {
  if (customer?.mobile && !customer.mobile.startsWith("no-phone_")) {
    return customer.mobile;
  }
  if (customer?.linkedCustomer?.mobile && !customer.linkedCustomer.mobile.startsWith("no-phone_")) {
    return `${customer.linkedCustomer.mobile} (linked customer)`;
  }
  return "No phone";
}

function formatOrderDate(date: Date | string | null) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

// ────────────────────────────────────────────────────────────────────────────

export default function OrderDetailPage() {
  return (
    <Suspense fallback={<DashboardLoading variant="detail" />}>
      <OrderDetailPageContent />
    </Suspense>
  );
}

function OrderDetailPageContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { can, isAdminOrStoreManager } = usePermissions();

  // Resolve back destination from ?from= param
  const from = searchParams.get("from");
  const customerIdParam = searchParams.get("customerId");
  const returnTo = searchParams.get("returnTo");
  // from=orders        → /dashboard/orders (or returnTo if present)
  // from=customer      → /dashboard/customers/[id]
  // from=consultations → /dashboard/consultations
  // default            → customer detail if available, else /dashboard/orders

  // Inline Section Expansion States (No Modals)
  const [showAddOutfit, setShowAddOutfit] = useState(false);
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Image Viewer State
  const [viewerImages, setViewerImages] = useState<any[]>([]);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);

  // Validation & Form Reset Keys
  const [paymentAmountError, setPaymentAmountError] = useState("");
  const [outfitFormKey, setOutfitFormKey] = useState(0);
  const [paymentFormKey, setPaymentFormKey] = useState(0);
  const [newOutfitValue, setNewOutfitValue] = useState<OutfitFormValue>(emptyOutfitFormValue());

  const { data: order, isPending: isOrderPending } = useQuery({
    queryKey: ["order", params.id],
    queryFn: async () => {
      const res = await fetch(`/api/orders/${params.id}`);
      if (!res.ok) throw new Error("Failed to fetch order details");
      return res.json();
    },
  });

  const { data: staff = [] } = useQuery({
    queryKey: ["staff"],
    queryFn: async () => {
      const res = await fetch("/api/users");
      if (!res.ok) return [];
      return res.json();
    },
    enabled: isAdminOrStoreManager,
  });

  const assignedDesignerIds = useMemo(
    () => new Set((order?.outfits || []).map((o: any) => o.designerId).filter(Boolean)),
    [order],
  );
  const assignedMasterIds = useMemo(
    () => new Set((order?.outfits || []).map((o: any) => o.masterId).filter(Boolean)),
    [order],
  );
  const designers = useMemo(
    () => staff.filter((u: any) => u.role === "DESIGNER" && (u.active || assignedDesignerIds.has(u.id))),
    [staff, assignedDesignerIds],
  );
  const masters = useMemo(
    () => staff.filter((u: any) => u.role === "MASTER" && (u.active || assignedMasterIds.has(u.id))),
    [staff, assignedMasterIds],
  );

  // Derived Calculations
  const { totalPaid, orderTotal, balance, missingPriceOutfits } =
    useMemo(() => {
      if (!order)
        return {
          totalPaid: 0,
          orderTotal: 0,
          balance: 0,
          missingPriceOutfits: [],
        };

      const paid = (order.payments || [])
        .filter((p: any) => p.status === "SETTLED" || !p.status)
        .reduce((s: number, p: any) => s + Number(p.amount), 0);

      const calculatedTotal = (order.outfits || []).reduce(
        (s: number, o: any) => {
          const outfitPrice = Number(o.price) || 0;
          const addOnsTotal = (o.addOns || []).reduce((as: number, a: any) => as + (Number(a.price) || 0), 0);
          return s + outfitPrice + addOnsTotal;
        },
        0,
      );

      // Use live outfit+addOns sum as source of truth.
      // Fall back to order.estimatedAmount only when no outfit prices are set yet.
      const estimated = calculatedTotal > 0 ? calculatedTotal : (Number(order.estimatedAmount) || 0);
      // Outfits with no price AND no addOns = truly unpriced
      const unpriced = (order.outfits || []).filter(
        (o: any) => {
          const hasOutfitPrice = o.price !== null && o.price !== undefined && String(o.price).trim() !== "";
          const hasAddOns = (o.addOns || []).length > 0;
          return !hasOutfitPrice && !hasAddOns;
        }
      );

      return {
        totalPaid: paid,
        orderTotal: calculatedTotal,
        balance: estimated - paid,
        missingPriceOutfits: unpriced,
      };
    }, [order]);

  // Mutations
  const addOutfitMutation = useMutation({
    mutationFn: async (value: OutfitFormValue) => {
      const res = await fetch("/api/outfits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: params.id,
          name: value.name,
          type: value.type,
          occasion: value.occasion || undefined,
          price: value.price ? Number(value.price) : undefined,
          maggamRequired: value.maggamRequired,
          designerId: value.designerId || undefined,
          masterId: value.masterId || undefined,
          addOns: (value.addOns || [])
            .filter((a) => a.name && a.price)
            .map((a) => ({
              id: a.id,
              name: a.name,
              price: Number(a.price),
              notes: a.notes || undefined,
            })),
        }),
      });
      if (!res.ok) throw new Error("Failed to add outfit");
      const createdOutfit = await res.json();

      for (const file of value.fabricImages) {
        if (file.size > 20 * 1024 * 1024) {
          toast({
            title: "File too large",
            description: `"${file.name}" is over 20MB. Please use a smaller image.`,
            variant: "destructive",
          });
          continue;
        }
        const compressed = await compressImage(file);
        const formData = new FormData();
        formData.append("file", compressed);
        formData.append("outfitId", createdOutfit.id);
        const uploadRes = await fetch("/api/upload", { method: "POST", body: formData });
        if (!uploadRes.ok) {
          const err = await uploadRes.json().catch(() => ({}));
          toast({
            title: "Upload failed",
            description: err?.error ?? `Could not upload "${file.name}". Please try again.`,
            variant: "destructive",
          });
          continue;
        }
        const { url, filename } = await uploadRes.json();
        await fetch(`/api/outfits/${createdOutfit.id}/references`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "FABRIC", url, filename }),
        });
      }

      return createdOutfit;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["order", params.id] });
      setShowAddOutfit(false);
      setOutfitFormKey((prev) => prev + 1);
      setNewOutfitValue(emptyOutfitFormValue());
      toast({ title: "Outfit Added", description: "New item added to order." });
    },
    onError: (err: Error) => {
      toast({ variant: "destructive", title: "Failed to add outfit", description: err.message });
    },
  });

  const assignMutation = useMutation({
    mutationFn: async ({
      outfitId,
      designerId,
      masterId,
    }: {
      outfitId: string;
      designerId?: string;
      masterId?: string;
    }) => {
      const res = await fetch(`/api/outfits/${outfitId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ designerId, masterId }),
      });
      if (!res.ok) throw new Error("Failed to assign staff");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["order", params.id] });
      toast({ title: "Assignment Updated" });
    },
  });

  const addPaymentMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, orderId: params.id }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to add payment");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["order", params.id] });
      // Invalidate outfit transitions so "Delivered" button unblocks if now fully paid
      queryClient.invalidateQueries({ queryKey: ["outfit-transitions"] });
      setShowAddPayment(false);
      setPaymentFormKey((prev) => prev + 1);
      setPaymentAmountError("");
      toast({
        title: "Payment Recorded",
        description: "Payment status updated.",
      });
    },
    onError: (err: Error) => {
      toast({
        variant: "destructive",
        title: "Failed",
        description: err.message,
      });
    },
  });

  const deletePaymentMutation = useMutation({
    mutationFn: async (paymentId: string) => {
      const res = await fetch(`/api/payments/${paymentId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to void payment");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["order", params.id] });
      // Invalidate outfit transitions so "Delivered" button re-checks payment status
      queryClient.invalidateQueries({ queryKey: ["outfit-transitions"] });
      toast({ title: "Payment Voided" });
    },
  });

  const deleteOrderMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/orders/${params.id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to delete order");
      }
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Order Deleted",
        description: "Order and related records removed.",
      });
      const deleteBackHref =
        from === "orders"
          ? returnTo ?? "/dashboard/orders"
          : from === "consultations"
            ? "/dashboard/consultations"
            : from === "customer" && (customerIdParam || order?.customer?.id)
              ? `/dashboard/customers/${customerIdParam || order?.customer?.id}`
              : "/dashboard/orders";
      router.push(deleteBackHref);
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Delete Failed",
        description: error.message,
      });
    },
  });

  if (isOrderPending) {
    return <OrderDetailLoading />;
  }

  if (!order) {
    return (
      <div className="p-8 text-center">
        <p className="text-muted">Order not found.</p>
        <Button variant="link" onClick={() => router.push(from === "customer" && customerIdParam ? `/dashboard/customers/${customerIdParam}` : "/dashboard/orders")}>
          Back to Orders
        </Button>
      </div>
    );
  }

  const isCompleted = order.status === "Completed";
  const portalUrl = order.portalToken
    ? `/portal/${order.portalToken}`
    : null;

  return (
    <div className="font-sans space-y-6 max-w-7xl mx-auto pb-10">
      {/* Top Header */}
      <DashboardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href={
              from === "orders"
                ? returnTo ?? "/dashboard/orders"
                : from === "consultations"
                  ? "/dashboard/consultations"
                  : from === "customer" && (customerIdParam || order.customer?.id)
                    ? `/dashboard/customers/${customerIdParam || order.customer?.id}`
                    : order.customer?.id
                      ? `/dashboard/customers/${order.customer.id}`
                      : "/dashboard/orders"
            }
          >
            <Button variant="outline" size="icon" className="h-9 w-9">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold leading-6 tracking-tight sm:text-xl">
                {order.orderNumber}
              </h1>
              <OutfitStatusBadge status={order.status} responsive={false} className="text-xs leading-4" />
            </div>
            <p className="mt-1 text-xs leading-4 text-muted">
              Customer:{" "}
              <span className="font-medium text-foreground">
                {order.customer?.name}
              </span>{" "}
              ({customerPhone(order.customer)})
            </p>
          </div>
        </div>

        {/* Top Header Actions */}
        {can("update", "order") && !isCompleted && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="text-xs"
              onClick={() => {
                if (missingPriceOutfits.length > 0) {
                  toast({
                    variant: "destructive",
                    title: "Cannot generate invoice",
                    description: `Missing pricing on: ${missingPriceOutfits.map((o: any) => o.name).join(", ")}`,
                  });
                  return;
                }
                router.push(`/dashboard/orders/${params.id}/invoice`);
              }}
            >
              Invoice
            </Button>
            <Link href={`/dashboard/orders/${params.id}/edit`}>
              <Button variant="outline" size="sm" className="text-xs">
                Edit
              </Button>
            </Link>
            {can("delete", "order") && (
              <Button
                variant="outline"
                size="sm"
                className="text-xs text-danger border-danger/20 hover:bg-danger/10"
                onClick={() => setShowDeleteConfirm((prev) => !prev)}
              >
                <Trash2 className="h-4 w-4 sm:mr-1" />
                <span className="hidden sm:inline">Delete</span>
              </Button>
            )}
          </div>
        )}
      </DashboardHeader>

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Confirm Deletion of Order {order.orderNumber}
            </AlertDialogTitle>
            <AlertDialogDescription>
              This operation cannot be undone. All outfits, attachments,
              assignments, and payments will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteOrderMutation.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteOrderMutation.isPending}
              className="bg-danger text-danger-foreground hover:bg-danger/90"
              onClick={() => deleteOrderMutation.mutate()}
            >
              {deleteOrderMutation.isPending ? "Deleting..." : "Confirm & Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Outfits Workspace */}
        <div className="font-sans text-sm lg:col-span-7 space-y-4 lg:overflow-y-auto order-2 lg:order-1">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-sm font-semibold leading-5 flex items-center gap-2">
                <Shirt className="h-4 w-4 text-accent" />
                Outfits ({order.outfits?.length || 0})
              </CardTitle>
              {!isCompleted && can("create", "outfit") && (
                <Button
                  size="sm"
                  variant={showAddOutfit ? "secondary" : "default"}
                  className="gap-1"
                  onClick={() => setShowAddOutfit(!showAddOutfit)}
                >
                  {showAddOutfit ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  {showAddOutfit ? "Close Form" : "Add Outfit"}
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-4 pt-0">
              {/* Inline Add Outfit Form Panel */}
              {showAddOutfit && (
                <div
                  key={outfitFormKey}
                  className="bg-surface-secondary/40 p-4 border rounded-lg space-y-4 my-2"
                >
                  <p className="text-sm font-semibold leading-5 border-b pb-2">
                    New Outfit Details
                  </p>
                  <OutfitFormFields
                    value={newOutfitValue}
                    onChange={setNewOutfitValue}
                    showStaffAssignment={isAdminOrStoreManager}
                    designers={designers}
                    masters={masters}
                  />
                  <div className="flex justify-end gap-2 pt-1 border-t">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setShowAddOutfit(false);
                        setOutfitFormKey((prev) => prev + 1);
                        setNewOutfitValue(emptyOutfitFormValue());
                      }}
                    >
                      Cancel
                    </Button>
                    <LoadingButton
                      size="sm"
                      loading={addOutfitMutation.isPending}
                      disabled={!newOutfitValue.name || !newOutfitValue.type}
                      onClick={() => addOutfitMutation.mutate(newOutfitValue)}
                    >
                      Save Outfit Item
                    </LoadingButton>
                  </div>
                </div>
              )}

              {/* Outfits List */}
              {(order.outfits || []).length === 0 ? (
                <div className="py-8 text-center text-sm text-muted border-2 border-dashed rounded-lg">
                  No outfits added to this order yet.
                </div>
              ) : (
                (order.outfits || []).map((outfit: any) => (
                  <div
                    key={outfit.id}
                    className="border rounded-lg p-4 space-y-3 bg-surface hover:border-accent transition-colors"
                  >
                    {/* Card header: name left, price + status right */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          href={`/dashboard/outfits/${outfit.id}?from=order&orderId=${params.id}`}
                          className="text-sm font-semibold leading-5 hover:underline flex items-center gap-1.5"
                        >
                          {outfit.name}
                        </Link>
                        <p className="text-xs text-muted mt-0.5">
                          {outfit.type}{" "}
                          {outfit.maggamRequired ? "• Maggam Work" : ""}
                        </p>
                        {outfit.occasion && (
                          <p className="text-xs text-muted mt-0.5">
                            Occasion: {outfit.occasion}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-shrink-0 flex-col items-end gap-1">
                        <OutfitStatusBadge status={outfit.status} />
                      </div>
                    </div>

                    {/* Status transition row — full width, visually separate */}
                    <OutfitStatusUpdater
                      outfitId={outfit.id}
                      orderId={params.id as string}
                      disabled={isCompleted || !can("update", "outfit")}
                    />

                    {/* Price Summary */}
                    {(() => {
                      const outfitPrice = Number(outfit.price) || 0;
                      const addOns = outfit.addOns || [];
                      const addOnsTotal = addOns.reduce((s: number, a: any) => s + (Number(a.price) || 0), 0);
                      const total = outfitPrice + addOnsTotal;
                      const hasAnyPrice = outfitPrice > 0 || addOnsTotal > 0;

                      return (
                        <div className="text-xs space-y-1.5 border-t pt-2">
                          {!hasAnyPrice ? (
                            <div className="rounded-lg border border-violet-100 bg-violet-50/80 px-3 py-2 dark:border-violet-900/50 dark:bg-violet-950/20">
                              <span className="text-muted italic">Price not set</span>
                            </div>
                          ) : (
                            <div className="space-y-1.5 rounded-lg border border-violet-100 bg-violet-50/80 px-3 py-2 dark:border-violet-900/50 dark:bg-violet-950/20">
                              {outfitPrice > 0 && (
                                <div className="flex justify-between">
                                  <span className="text-muted">Outfit Price</span>
                                  <span className="font-medium">₹{outfitPrice.toLocaleString("en-IN")}</span>
                                </div>
                              )}
                              {addOns.map((a: any) => (
                                <div key={a.id} className="flex justify-between">
                                  <span className="text-muted">{a.name}</span>
                                  <span className="font-medium">₹{Number(a.price).toLocaleString("en-IN")}</span>
                                </div>
                              ))}
                              <div className="flex justify-between border-t border-violet-200 pt-1.5 font-semibold dark:border-violet-800">
                                <span>Outfit Total</span>
                                <span>₹{total.toLocaleString("en-IN")}</span>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Attachment type chips */}
                    <OutfitAttachmentChips
                      references={outfit.references || []}
                      onOpen={(images) => {
                        setViewerImages(images);
                        setViewerIndex(0);
                        setViewerOpen(true);
                      }}
                    />

                    {/* Admin Staff Assignments */}
                    {isAdminOrStoreManager && !isCompleted && (
                      <div className="grid grid-cols-2 gap-3 pt-2 border-t text-xs">
                        <div className="space-y-1">
                          <SelectField
                            label="Assigned Designer"
                            labelClassName="text-[11px] leading-4 text-muted"
                            value={outfit.designerId || "none"}
                            onChange={(key) => assignMutation.mutate({
                              outfitId: outfit.id,
                              designerId: key === "none" ? undefined : key,
                            })}
                            size="compact"
                            placeholder="Unassigned"
                            options={[
                              { id: "none", textValue: "Unassigned", content: "Unassigned" },
                              ...designers.map((d: any) => ({
                                id: d.id,
                                textValue: d.name,
                                content: <>{d.name}{!d.active && " (Inactive)"}</>,
                              })),
                            ]}
                            variant="secondary"
                          />
                        </div>
                        <div className="space-y-1">
                          <SelectField 
                            variant="secondary"
                            label="Assigned Master"
                            labelClassName="text-[11px] leading-4 text-muted"
                            value={outfit.masterId || "none"}
                            onChange={(key) => assignMutation.mutate({
                              outfitId: outfit.id,
                              masterId: key === "none" ? undefined : key,
                            })}
                            size="compact"
                            placeholder="Unassigned"
                            options={[
                              { id: "none", textValue: "Unassigned", content: "Unassigned" },
                              ...masters.map((m: any) => ({
                                id: m.id,
                                textValue: m.name,
                                content: <>{m.name}{!m.active && " (Inactive)"}</>,
                              })),
                            ]}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Key Schedule & Financials */}
        <div className="font-sans text-sm lg:col-span-5 space-y-4 lg:sticky lg:top-20 order-1 lg:order-2">
          {/* Order Details & Dates */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold leading-5 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-accent" /> Key Dates
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-5">
              <div className="flex justify-between items-center pb-2 border-b">
                <span className="text-xs text-muted">
                  Ordered Date
                </span>
                <span className="text-sm font-medium">
                  {formatOrderDate(order.orderDate)}
                </span>
              </div>
              <div className="flex justify-between items-center pb-2 border-b">
                <span className="text-xs text-muted">
                  Trial Date
                </span>
                <span className="text-sm font-medium text-amber-700">
                  {formatOrderDate(order.trialDate)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-muted">
                  Target Delivery
                </span>
                <span className="text-sm font-semibold text-accent">
                  {formatOrderDate(order.deliveryDate)}
                </span>
              </div>

              {portalUrl && (
                <div className="pt-2">
                  <a
                    href={portalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-accent hover:underline inline-flex items-center gap-1"
                  >
                    Client Tracking Portal <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Payment & Financial Card */}
          {can("read", "payment") && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-sm font-semibold leading-5 flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-accent" /> Payment
                  Summary
                </CardTitle>
                {!isCompleted && can("create", "payment") && balance > 0 && (
                  <Button
                    size="sm"
                    variant={showAddPayment ? "secondary" : "outline"}
                    className="h-8 text-xs gap-1"
                    onClick={() => {
                      setShowAddPayment(!showAddPayment);
                      setPaymentAmountError("");
                    }}
                  >
                    {showAddPayment ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                    {showAddPayment ? "Close" : "Payment"}
                  </Button>
                )}
              </CardHeader>
              <CardContent className="space-y-4 text-sm leading-5">
                {/* Visual Financial Summary Bar */}
                <div className="grid grid-cols-3 gap-2 bg-surface-secondary/50 p-3 rounded-lg text-center">
                  <div>
                    <span className="text-[11px] leading-4 text-muted uppercase tracking-wider">
                      Total
                    </span>
                    <p className="font-bold text-sm">
                      {orderTotal > 0
                        ? `₹${orderTotal.toLocaleString("en-IN")}`
                        : Number(order.estimatedAmount) > 0
                          ? `₹${Number(order.estimatedAmount).toLocaleString("en-IN")}`
                          : <span className="text-muted text-xs">Not set</span>
                      }
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] leading-4 text-muted uppercase tracking-wider">
                      Paid
                    </span>
                    <p className="font-bold text-sm text-green-600">
                      ₹{totalPaid.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] leading-4 text-muted uppercase tracking-wider">
                      Balance
                    </span>
                    <p
                      className={`font-bold text-sm ${balance > 0 ? "text-danger" : "text-green-600"}`}
                    >
                      {balance < 0
                        ? `₹${Math.abs(balance).toLocaleString("en-IN")} over`
                        : `₹${balance.toLocaleString("en-IN")}`}
                    </p>
                  </div>
                </div>

                {/* Inline Add Payment Form Panel */}
                {showAddPayment && (
                  <form
                    key={paymentFormKey}
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = new FormData(e.currentTarget);
                      const amount = Number(form.get("amount"));

                      if (!Number.isFinite(amount) || amount <= 0) {
                        setPaymentAmountError("Please enter a valid amount.");
                        return;
                      }
                      if (balance > 0 && amount > balance) {
                        setPaymentAmountError(
                          `Amount exceeds total balance (₹${balance.toLocaleString("en-IN")})`,
                        );
                        return;
                      }

                      setPaymentAmountError("");
                      addPaymentMutation.mutate({
                        amount,
                        method: form.get("method"),
                        notes: form.get("notes"),
                        outfitId:
                          form.get("outfitId") === "none"
                            ? undefined
                            : form.get("outfitId"),
                        transactionRef: form.get("transactionRef") || undefined,
                      });
                    }}
                    className="p-3.5 border rounded-lg space-y-3 transition-all"
                  >
                    <p className="text-xs font-semibold border-b pb-1.5">
                      Record New Payment
                    </p>
                    <div className="space-y-1">
                      <SelectField
                        variant="secondary"
                        label="Allocation"
                        labelClassName="text-xs"
                        name="outfitId"
                        defaultValue="none"
                        size="compact"
                        placeholder="Whole Order"
                        options={[
                          { id: "none", textValue: "Whole Order", content: "Whole Order" },
                          ...(order.outfits || []).map((o: any) => {
                              const outfitPrice = Number(o.price) || 0;
                              const addOnsTotal = (o.addOns || []).reduce((s: number, a: any) => s + (Number(a.price) || 0), 0);
                              const total = outfitPrice + addOnsTotal;
                              return {
                                id: o.id,
                                textValue: o.name,
                                content: `${o.name}${total > 0 ? ` (₹${total.toLocaleString("en-IN")})` : ""}`,
                              };
                            }),
                        ]}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label htmlFor="amount" className="text-xs">
                          Amount (₹)
                        </Label>
                        <Input
                          variant="secondary"
                          id="amount"
                          name="amount"
                          type="number"
                          placeholder="5000"
                          min="1"
                          className="h-8 text-xs"
                          required
                          onChange={() =>
                            paymentAmountError && setPaymentAmountError("")
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <SelectField
                          variant="secondary"
                          label="Method"
                          labelClassName="text-xs"
                          name="method"
                          defaultValue="UPI"
                          isRequired
                          triggerId="method"
                          size="compact"
                          options={[
                            { id: "CASH", textValue: "Cash", content: "Cash" },
                            { id: "UPI", textValue: "UPI", content: "UPI" },
                            { id: "CARD", textValue: "Card", content: "Card" },
                            { id: "BANK_TRANSFER", textValue: "Bank Transfer", content: "Bank Transfer" },
                          ]}
                        />
                      </div>
                    </div>

                    {paymentAmountError && (
                      <p className="text-[11px] text-danger flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />{" "}
                        {paymentAmountError}
                      </p>
                    )}

                    <div className="space-y-1">
                      <Label htmlFor="transactionRef" className="text-xs">
                        Transaction Ref / UPI ID
                      </Label>
                      <Input
                        variant="secondary"
                        id="transactionRef"
                        name="transactionRef"
                        placeholder="Optional"
                        className="h-8 text-xs"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="notes" className="text-xs">
                        Notes
                      </Label>
                      <Input
                        variant="secondary"
                        id="notes"
                        name="notes"
                        placeholder="Optional notes"
                        className="h-8 text-xs"
                      />
                    </div>

                    <div className="flex justify-end gap-2 pt-1 border-t">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => {
                          setShowAddPayment(false);
                          setPaymentFormKey((prev) => prev + 1);
                          setPaymentAmountError("");
                        }}
                      >
                        Cancel
                      </Button>
                      <LoadingButton
                        type="submit"
                        size="sm"
                        className="h-7 text-xs"
                        loading={addPaymentMutation.isPending}
                      >
                        Save Payment
                      </LoadingButton>
                    </div>
                  </form>
                )}

                {/* Individual Payment Transactions */}
                <div className="space-y-2 pt-2">
                  {(order.payments || []).length === 0 ? (
                    <p className="text-center text-xs text-muted py-2">
                      No payments recorded.
                    </p>
                  ) : (
                    (order.payments || []).map((p: any) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between text-xs py-2 border-b last:border-0"
                      >
                        <div>
                          <div className="font-medium flex items-center gap-1.5">
                            <span>{p.method}</span>
                            {p.transactionRef && (
                              <span className="text-muted">
                                ({p.transactionRef})
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-muted">
                            {formatOrderDate(p.createdAt)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm">
                            ₹{Number(p.amount).toLocaleString("en-IN")}
                          </span>
                          {isAdminOrStoreManager && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 text-muted hover:text-danger"
                              onClick={() => deletePaymentMutation.mutate(p.id)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Global Image Viewer Component */}
      <ImageViewer
        images={viewerImages}
        initialIndex={viewerIndex}
        open={viewerOpen}
        onClose={() => setViewerOpen(false)}
      />
    </div>
  );
}
