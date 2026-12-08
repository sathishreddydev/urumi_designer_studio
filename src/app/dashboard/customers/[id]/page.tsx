"use client";

import { DashboardHeader } from "@/app/dashboard/dashboard-header";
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
import { Badge } from "@/components/ui/badge";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { SelectField } from "@/components/ui/select-field";
import { usePermissions } from "@/hooks/use-permissions";
import { toast } from "@/hooks/use-toast";
import { formatDate, formatStatus, getStatusColor } from "@/lib/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  ChevronUp,
  FileText,
  History,
  Link2,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Ruler,
  Search,
  Share2,
  Shirt,
  ShoppingBag,
  Trash2,
  X,
  Camera,
  Upload,
  ZoomIn,
  ClipboardPaste,
} from "lucide-react";
import { ImageViewer } from "@/components/image-viewer";
import { OutfitAttachmentChips } from "@/components/outfit-attachment-chips";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import { MeasurementVoiceInput } from "@/components/measurement-voice-input";
import { CameraCaptureModal } from "@/components/camera-capture-modal";
import { MeasurementZoomModal } from "@/components/measurement-zoom-modal";
// Body measurements grouped into sections.
// Each section has a number, title, and ordered fields.
const BODY_MEASUREMENT_SECTIONS = [
  {
    num: "01",
    title: "UPPER BODY",
    fields: [
      "Shoulder",
      "Upper Bust",
      "Bust",
      "Lower Bust",
      "Waist",
      "Lower Waist",
      "Hip",
    ],
  },
  {
    num: "02",
    title: "APEX & SLEEVES",
    fields: [
      "Apex Point",
      "Apex Down",
      "Apex Gap",
      "Sleeve Length",
      "Sleeve Loose",
      "Armhole",
      "Neck Front",
      "Neck Back",
    ],
  },
  {
    num: "03",
    title: "BOTTOM (PANT)",
    fields: [
      "Pant Length",
      "Pant Waist",
      "Hip / Seat",
      "Crotch (Rise)",
      "Thigh",
      "Knee",
      "Ankle",
      "Bottom Loose",
    ],
  },
] as const;

// Flat map of all body fields for default values & snapshot lookup
const ALL_BODY_FIELDS: string[] = BODY_MEASUREMENT_SECTIONS.flatMap(
  (s) => s.fields as unknown as string[]
);

// Keep for "Copy Previous" backfill only
const BODY_MEASUREMENT_FIELDS: Record<string, string> = Object.fromEntries(
  ALL_BODY_FIELDS.map((f) => [f, ""])
);

type MeasurementExtractionInput =
  | { text: string; fields: string[] }
  | { file: File; fields: string[] };

async function extractMeasurements(input: MeasurementExtractionInput): Promise<Record<string, string>> {
  let response: Response;

  if ("text" in input) {
    response = await fetch("/api/ai/scan-measurements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: input.text, fields: input.fields }),
    });
  } else {
    const formData = new FormData();
    formData.append("image", input.file);
    formData.append("fields", JSON.stringify(input.fields));
    response = await fetch("/api/ai/scan-measurements", {
      method: "POST",
      body: formData,
    });
  }

  const data: unknown = await response.json();
  if (!response.ok) {
    const message = data && typeof data === "object" && "error" in data && typeof data.error === "string"
      ? data.error
      : "Could not extract measurements.";
    throw new Error(message);
  }

  if (!data || typeof data !== "object" || !("measurements" in data)) {
    throw new Error("AI returned an invalid measurement response.");
  }

  const measurements = data.measurements;
  if (!measurements || typeof measurements !== "object" || Array.isArray(measurements)) {
    throw new Error("AI returned an invalid measurement response.");
  }

  const values: Record<string, string> = {};
  for (const [field, value] of Object.entries(measurements)) {
    if ((typeof value === "string" || typeof value === "number") && String(value).trim()) {
      values[field] = String(value);
    }
  }
  return values;
}


export default function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: customerId } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { can } = usePermissions();

  const [measurementValues, setMeasurementValues] = useState<Record<string, string>>({});
  const [newField, setNewField] = useState("");
  const [showMeasurementForm, setShowMeasurementForm] = useState(false);
  const [showPrevVersions, setShowPrevVersions] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [measurementAiProcessing, setMeasurementAiProcessing] = useState(false);
  const [measurementCameraOpen, setMeasurementCameraOpen] = useState(false);
  const [showMeasurementZoom, setShowMeasurementZoom] = useState(false);
  const [showPasteDialog, setShowPasteDialog] = useState(false);
  const [pasteText, setPasteText] = useState("");

  // Image viewer state (for fabric reference thumbnails on outfit rows)
  const [viewerImages, setViewerImages] = useState<{ id: string; url: string }[]>([]);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);

  const applyExtractedMeasurements = useCallback((values: Record<string, string>, source: string) => {
    if (Object.keys(values).length === 0) {
      throw new Error("No measurements were found in the input.");
    }
    setMeasurementValues((previous) => ({ ...previous, ...values }));
    toast({
      title: "Measurements extracted",
      description: `${Object.keys(values).length} value${Object.keys(values).length === 1 ? "" : "s"} from ${source}. Review before saving.`,
    });
  }, []);

  const voiceOnResult = useCallback(async (transcript: string) => {
    setMeasurementAiProcessing(true);
    try {
      const values = await extractMeasurements({ text: transcript, fields: ALL_BODY_FIELDS });
      applyExtractedMeasurements(values, "voice input");
    } finally {
      setMeasurementAiProcessing(false);
    }
  }, [applyExtractedMeasurements]);

  const { data: customer, isLoading } = useQuery({
    queryKey: ["customer", customerId],
    queryFn: async () => {
      const res = await fetch(`/api/customers/${customerId}`);
      if (!res.ok) throw new Error("Failed to fetch customer");
      return res.json();
    },
  });

  useEffect(() => {
    if (customer && customer.measurements?.length === 0 && !showMeasurementForm) {
      setMeasurementValues({ ...BODY_MEASUREMENT_FIELDS });
    }
    // showMeasurementForm intentionally excluded — only run when customer loads
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customer]);
  const addMeasurementMutation = useMutation({
    mutationFn: async (data: {
      values: Record<string, string>;
      template?: string;
      notes?: string;
    }) => {
      const res = await fetch(`/api/customers/${customerId}/measurements`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to save measurements");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customer", customerId] });
      setMeasurementValues({});
      setShowMeasurementForm(false);
      toast({
        title: "Saved",
        description: "Measurements recorded successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Failed",
        description: error.message,
      });
    },
  });

  async function readMeasurementFile(file: File) {
    setMeasurementAiProcessing(true);
    try {
      const isTextFile = file.type.startsWith("text/") || /\.(txt|csv)$/i.test(file.name);
      const values = isTextFile
        ? await extractMeasurements({ text: await file.text(), fields: ALL_BODY_FIELDS })
        : await extractMeasurements({ file, fields: ALL_BODY_FIELDS });
      applyExtractedMeasurements(values, file.name);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Could not read measurements",
        description: error instanceof Error ? error.message : "The file could not be read",
      });
    } finally {
      setMeasurementAiProcessing(false);
    }
  }

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/customers/${customerId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to delete");
      }
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Deleted",
        description: "Customer deleted successfully.",
      });
      router.push("/dashboard/customers");
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Delete failed",
        description: error.message,
      });
    },
  });

  const filteredOrders = useMemo(() => {
    if (!customer?.orders) return [];
    let orders = customer.orders;

    if (orderStatusFilter !== "all") {
      orders = orders.filter((o: any) => o.status === orderStatusFilter);
    }

    if (orderSearch.trim()) {
      const q = orderSearch.toLowerCase();
      orders = orders.filter(
        (o: any) =>
          o.orderNumber?.toLowerCase().includes(q) ||
          (o.outfits || []).some(
            (outfit: any) =>
              outfit.name?.toLowerCase().includes(q) ||
              outfit.type?.toLowerCase().includes(q),
          ),
      );
    }

    return orders;
  }, [customer, orderSearch, orderStatusFilter]);

  const orderStatuses = useMemo(() => {
    if (!customer?.orders) return [];
    return [
      ...new Set<string>(customer.orders.map((o: any) => o.status)),
    ].sort();
  }, [customer]);

  if (isLoading) {
    const shimmer = "skeleton-shimmer rounded bg-surface-secondary";

    return (
      <div className="space-y-4" role="status" aria-label="Loading customer">
        <DashboardHeader>
          <div aria-hidden="true" className="flex items-center gap-2">
            <div className={`${shimmer} h-8 w-8`} />
            <div className={`${shimmer} h-4 w-24`} />
          </div>
        </DashboardHeader>
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="order-2 space-y-4 lg:order-1 lg:col-span-7" aria-hidden="true">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <div className="flex items-center gap-2">
                  <div className={`${shimmer} h-5 w-5`} />
                  <div className={`${shimmer} h-5 w-32`} />
                </div>
                <div className="flex gap-2">
                  <div className={`${shimmer} h-8 w-20`} />
                  <div className={`${shimmer} h-8 w-24`} />
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className={`${shimmer} h-9 w-full`} />
                {[0, 1, 2].map((row) => (
                  <div key={row} className="space-y-3 rounded-lg border p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className={`${shimmer} h-4 w-32`} />
                      <div className={`${shimmer} h-5 w-24 rounded-full`} />
                    </div>
                    <div className={`${shimmer} h-12 w-full`} />
                    <div className="flex justify-between border-t pt-3">
                      <div className={`${shimmer} h-4 w-28`} />
                      <div className={`${shimmer} h-4 w-20`} />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
          <div className="order-1 space-y-4 lg:sticky lg:top-4 lg:order-2 lg:col-span-5" aria-hidden="true">
            <Card>
              <CardHeader className="pb-3">
                <div className={`${shimmer} h-6 w-40`} />
                <div className={`${shimmer} mt-2 h-3 w-24`} />
              </CardHeader>
              <CardContent className="space-y-4">
                {[0, 1, 2, 3].map((row) => (
                  <div key={row} className="flex items-center justify-between gap-3">
                    <div className={`${shimmer} h-4 w-24`} />
                    <div className={`${shimmer} h-4 w-36 max-w-full`} />
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <div className={`${shimmer} h-5 w-40`} />
                <div className={`${shimmer} h-8 w-20`} />
              </CardHeader>
              <CardContent className="space-y-3">
                {[0, 1, 2, 3].map((row) => (
                  <div key={row} className="flex items-center justify-between border-b pb-2 last:border-0">
                    <div className={`${shimmer} h-3 w-24`} />
                    <div className={`${shimmer} h-3 w-12`} />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
        <span className="sr-only">Loading customer…</span>
      </div>
    );
  }

  if (!customer) {
    return <p className="text-muted">Customer not found</p>;
  }

  const totalOrders = customer.orders?.length || 0;

  const totalPaid =
    customer.orders?.reduce(
      (sum: number, o: any) =>
        sum +
        (o.payments || [])
          .filter((p: any) => p.status === "SETTLED" || !p.status)
          .reduce((s: number, p: any) => s + Number(p.amount), 0),
      0,
    ) || 0;
  const totalEstimated =
    customer.orders?.reduce((sum: number, o: any) => {
      const liveTotal = (o.outfits || []).reduce((s: number, outfit: any) => {
        const outfitPrice = Number(outfit.price) || 0;
        const addOnsTotal = (outfit.addOns || []).reduce(
          (as: number, a: any) => as + (Number(a.price) || 0),
          0,
        );
        return s + outfitPrice + addOnsTotal;
      }, 0);
      return sum + (liveTotal > 0 ? liveTotal : Number(o.estimatedAmount) || 0);
    }, 0) || 0;
  const balance = totalEstimated - totalPaid;

  const handleAddField = () => {
    if (!newField.trim()) return;
    setMeasurementValues((prev) => ({
      ...prev,
      [newField.trim()]: "",
    }));
    setNewField("");
  };

  const handleRemoveField = (fieldKey: string) => {
    setMeasurementValues((prev) => {
      const copy = { ...prev };
      delete copy[fieldKey];
      return copy;
    });
  };

  const cleanMobile = (customer.mobile && !customer.mobile.startsWith("no-phone_"))
    ? customer.mobile.replace(/\D/g, "")
    : "";
  // If this customer has no phone but is linked, fall back to the linked customer's phone
  const linkedPhone = !cleanMobile && customer.linkedCustomer?.mobile &&
    !customer.linkedCustomer.mobile.startsWith("no-phone_")
    ? customer.linkedCustomer.mobile
    : null;
  const displayPhone = cleanMobile ? customer.mobile : linkedPhone;
  const cleanDisplayPhone = displayPhone ? displayPhone.replace(/\D/g, "") : "";
  const cleanWhatsapp = customer.whatsapp
    ? customer.whatsapp.replace(/\D/g, "")
    : cleanDisplayPhone;

  return (
    <div className="space-y-4">
      <DashboardHeader className="flex items-center justify-between">
        <Link href="/dashboard/customers">
          <Button variant="ghost" size="sm" className="gap-1 -ml-2">
            <ArrowLeft className="h-4 w-4" /> Customers
          </Button>
        </Link>
      </DashboardHeader>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ========================================================= */}
        {/* LEFT COLUMN: ORDERS & TRACKING                            */}
        {/* ========================================================= */}
        <div className="lg:col-span-7 space-y-4 lg:overflow-y-auto order-2 lg:order-1">
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-lg font-semibold flex items-center gap-2 truncate pr-2">
                <ShoppingBag className="h-5 w-5 shrink-0" /> <span className="truncate">Orders ({totalOrders})</span>
              </CardTitle>
              <div className="flex items-center gap-1.5 shrink-0">
                {customer.portalToken && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs px-2 h-8"
                    onClick={() => {
                      const url = `${window.location.origin}/portal/${customer.portalToken}`;
                      const message = `Hi ${customer.name}! Track your outfit progress here: ${url}`;
                      window.open(
                        `https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
                          message,
                        )}`,
                        "_blank",
                      );
                    }}
                  >
                    <Share2 className="h-3.5 w-3.5 sm:mr-1" />
                    <span className="hidden sm:inline">Share Portal</span>
                  </Button>
                )}
                <Link href={`/dashboard/orders/new?customerId=${customer.id}`}>
                  <Button size="sm" className="text-xs px-2 h-8">
                    <Plus className="h-3.5 w-3.5 sm:mr-1" />
                    <span className="hidden sm:inline">New Order</span>
                  </Button>
                </Link>
              </div>
            </CardHeader>
            {totalOrders > 0 && (
              <CardContent className="pt-0 space-y-3">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted pointer-events-none" />
                    <Input
                      variant="secondary"
                      placeholder="Search orders or outfits..."
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  {/* {orderStatuses.length > 1 && (
                    <SelectField
                      value={orderStatusFilter}
                      onChange={setOrderStatusFilter}
                      variant="secondary"
                      className="sm:w-[160px] shrink-0"
                      triggerClassName="px-3"
                      placeholder="All Statuses"
                      options={[
                        { id: "all", textValue: "All Statuses", content: "All Statuses" },
                        ...orderStatuses.map((status: string) => ({
                          id: status,
                          textValue: status,
                          content: status,
                        })),
                      ]}
                    />
                  )} */}
                </div>
              </CardContent>
            )}
          </Card>

          {totalOrders === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Shirt className="h-10 w-10 mx-auto text-muted/40 mb-3" />
                <p className="text-sm font-medium">No orders found</p>
                <p className="text-xs text-muted mt-1 mb-4">
                  Create an order to track stitching, outfits, and payments.
                </p>
                <Link href={`/dashboard/orders/new?customerId=${customer.id}`}>
                  <Button size="sm">Create First Order</Button>
                </Link>
              </CardContent>
            </Card>
          ) : filteredOrders.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-sm text-muted">
                No orders match your search filters.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order: any) => {
                const orderPaid = (order.payments || [])
                  .filter((p: any) => p.status === "SETTLED" || !p.status)
                  .reduce((s: number, p: any) => s + Number(p.amount), 0);
                const liveOrderTotal = (order.outfits || []).reduce(
                  (s: number, outfit: any) => {
                    const outfitPrice = Number(outfit.price) || 0;
                    const addOnsTotal = (outfit.addOns || []).reduce(
                      (as: number, a: any) => as + (Number(a.price) || 0),
                      0,
                    );
                    return s + outfitPrice + addOnsTotal;
                  },
                  0,
                );
                const orderTotal =
                  liveOrderTotal > 0
                    ? liveOrderTotal
                    : Number(order.estimatedAmount) || 0;
                const orderBalance = orderTotal - orderPaid;

                return (
                  <Link
                    key={order.id}
                    href={`/dashboard/orders/${order.id}?from=customer&customerId=${customerId}`}
                    className="block focus:outline-none"
                  >
                    <Card className="cursor-pointer transition-all hover:border-accent/50 hover:shadow-sm">
                      <CardContent className="pt-4 pb-4 space-y-3">
                        {/* Order header: number + badge + date */}
                        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex items-center gap-2 flex-wrap min-w-0">
                            <span className="font-semibold text-sm truncate">
                              {order.orderNumber}
                            </span>
                            <OutfitStatusBadge status={order.status} responsive={false} className="text-[10px] shrink-0" />
                          </div>
                          {order.deliveryDate && (
                            <span className="text-xs text-muted flex items-center gap-1 shrink-0">
                              <Calendar className="h-3.5 w-3.5" />
                              {formatDate(order.deliveryDate)}
                            </span>
                          )}
                        </div>

                        {order.outfits?.length > 0 ? (
                          <div className="space-y-1.5">
                            {order.outfits.map((outfit: any) => (
                              <div
                                key={outfit.id}
                                className="flex items-start justify-between rounded-md bg-surface-secondary/40 px-3 py-2 text-xs gap-2"
                              >
                                <div className="flex items-start gap-2 min-w-0 flex-1">
                                  <Shirt className="h-3.5 w-3.5 text-muted shrink-0 mt-0.5" />
                                  <div className="min-w-0">
                                    <span className="font-medium block truncate">{outfit.name}</span>
                                    <span className="text-muted">{outfit.type}</span>
                                    {/* Attachment type chips */}
                                    <OutfitAttachmentChips
                                      references={outfit.references || []}
                                      compact
                                      onOpen={(images) => {
                                        setViewerImages(images);
                                        setViewerIndex(0);
                                        setViewerOpen(true);
                                      }}
                                    />
                                  </div>
                                </div>
                                <OutfitStatusBadge status={outfit.status} className="text-[10px] shrink-0" />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-muted">
                            No outfits attached
                          </p>
                        )}

                        <div className="pt-2 border-t space-y-1.5 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                            <div className="flex flex-wrap items-center gap-3">
                              <span className="text-muted whitespace-nowrap">
                                Paid:{" "}
                                <strong className="text-green-600 font-semibold">
                                  ₹{orderPaid.toLocaleString()}
                                </strong>
                              </span>
                              {orderTotal > 0 && orderBalance > 0 && (
                                <span className="text-danger font-medium whitespace-nowrap">
                                  Bal: ₹{orderBalance.toLocaleString()}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  router.push(`/dashboard/orders/${order.id}/invoice?from=customer&customerId=${customerId}`);
                                }}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline focus:outline-none shrink-0"
                              >
                                <FileText className="h-3 w-3" />
                                Invoice
                              </button>
                              <span className="text-muted whitespace-nowrap">
                                {formatDate(order.orderDate)}
                              </span>
                            </div>
                          </div>
                          {(order.payments || []).length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {(order.payments || []).map((p: any, idx: number) => (
                                <span key={idx} className="inline-flex items-center gap-1 text-[10px] bg-surface-secondary px-1.5 py-0.5 rounded whitespace-nowrap">
                                  {p.method} · ₹{Number(p.amount).toLocaleString()}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* RIGHT COLUMN: CUSTOMER INFO & MEASUREMENTS                */}
        {/* ========================================================= */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-4 order-1 lg:order-2">
          <Card>
            <CardHeader className="pb-3 flex flex-row items-start justify-between space-y-0">
              <div className="min-w-0 flex-1 pr-2">
                <CardTitle className="text-base font-bold flex flex-wrap items-center gap-2 sm:text-xl">
                  <span className="truncate">{customer.name}</span>
                  {customer.occasion && (
                    <Badge variant="outline" className="text-xs font-normal shrink-0">
                      {customer.occasion}
                    </Badge>
                  )}
                </CardTitle>
                <p className="text-xs text-muted mt-1">
                  ID: {customer.id.slice(0, 8)}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Link href={`/dashboard/customers/${customer.id}/edit`}>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <Pencil className="h-4 w-4" />
                  </Button>
                </Link>
                {can("delete", "customer") && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-danger hover:text-danger"
                    onClick={() => setShowDeleteConfirm(true)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-muted min-w-0">
                    <Phone className="h-4 w-4 shrink-0" />
                    {displayPhone ? (
                      <span className="truncate">
                        {displayPhone}
                        {!cleanMobile && linkedPhone && (
                          <span className="text-xs ml-1 opacity-60">
                            (via {customer.linkedCustomer.name.split(" ")[0]})
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="italic">No phone</span>
                    )}
                  </span>
                  {cleanDisplayPhone && (
                    <a href={`tel:${cleanDisplayPhone}`} className="shrink-0">
                      <Button variant="outline" size="xs" className="h-7 text-xs">
                        Call
                      </Button>
                    </a>
                  )}
                </div>

                {customer.whatsapp && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-muted min-w-0">
                      <MessageCircle className="h-4 w-4 shrink-0" />
                      <span className="truncate">{customer.whatsapp}</span>
                    </span>
                    <a
                      href={`https://wa.me/${cleanWhatsapp}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0"
                    >
                      <Button variant="outline" size="xs" className="h-7 text-xs whitespace-nowrap">
                        WhatsApp
                      </Button>
                    </a>
                  </div>
                )}

                {customer.email && (
                  <div className="flex items-center gap-2 text-muted">
                    <Mail className="h-4 w-4 shrink-0" />
                    <span className="truncate">{customer.email}</span>
                  </div>
                )}

                {customer.address && (
                  <div className="flex items-start gap-2 text-muted">
                    <MapPin className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{customer.address}</span>
                  </div>
                )}

                {/* Linked family member */}
                {customer.linkedCustomer && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-muted min-w-0">
                      <Link2 className="h-4 w-4 shrink-0" />
                      <span className="truncate">
                        Linked to{" "}
                        <Link
                          href={`/dashboard/customers/${customer.linkedCustomer.id}`}
                          className="font-medium text-foreground hover:underline"
                        >
                          {customer.linkedCustomer.name}
                        </Link>
                        {customer.linkedCustomer.mobile && !customer.linkedCustomer.mobile.startsWith("no-phone_") && (
                          <span className="text-xs ml-1">({customer.linkedCustomer.mobile})</span>
                        )}
                      </span>
                    </span>
                  </div>
                )}
              </div>

              {customer.notes && (
                <>
                  <Separator />
                  <div>
                    <p className="text-xs font-medium mb-1">Notes</p>
                    <p className="text-xs text-muted italic">
                      {customer.notes}
                    </p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Ruler className="h-4 w-4" /> Body Measurements
                {customer.measurements?.length > 0 && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-6 w-6 ml-1"
                    onClick={() => setShowMeasurementZoom(true)}
                    title="View with calculator"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </Button>
                )}
              </CardTitle>
              {can("create", "measurement") && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (!showMeasurementForm) {
                      const latest = customer.measurements?.[0]?.values || {};
                      const prefilled: Record<string, string> = {};
                      ALL_BODY_FIELDS.forEach((k) => {
                        prefilled[k] = latest[k] || "";
                      });
                      Object.entries(latest).forEach(([k, v]) => {
                        if (!(k in prefilled)) prefilled[k] = v as string;
                      });
                      setMeasurementValues(prefilled);
                    }
                    setShowMeasurementForm(!showMeasurementForm);
                  }}
                >
                  {showMeasurementForm ? (
                    <><X className="h-3.5 w-3.5 mr-1" /> Cancel</>
                  ) : customer.measurements?.length > 0 ? (
                    <><Pencil className="h-3.5 w-3.5 mr-1" /> Update</>
                  ) : (
                    <><Plus className="h-3.5 w-3.5 mr-1" /> Add</>
                  )}
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-[11px] text-muted rounded px-2 py-1.5">
                Body dimensions only. Garment-specific lengths &amp; neck depths are entered on each outfit. <strong>All values in inches.</strong>
              </p>

              {(showMeasurementForm) ? (
                <div className="space-y-5">

                  {/* ── VOICE INPUT ── */}
                  <MeasurementVoiceInput
                    onResult={voiceOnResult}
                    disabled={measurementAiProcessing}
                  />

                  <div className="rounded-md border border-dashed p-3 space-y-2">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-xs font-medium">Measurement chart or photo</p>
                        <p className="text-[11px] text-muted">AI reads values from an image, PDF, or text file into this form.</p>
                      </div>
                      <div className="flex flex-wrap justify-end gap-2">
                        <label>
                          <Button type="button" size="sm" variant="outline" asChild disabled={measurementAiProcessing} className="shrink-0">
                            <span><Upload className="mr-1 h-3.5 w-3.5" /> Read File</span>
                          </Button>
                          <input
                            type="file"
                            className="hidden"
                            accept="image/*,application/pdf,.pdf,.txt,.csv"
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              if (file) readMeasurementFile(file);
                              event.target.value = "";
                            }}
                          />
                        </label>
                        <Button type="button" size="sm" variant="outline" onClick={() => setMeasurementCameraOpen(true)} disabled={measurementAiProcessing} className="shrink-0">
                          <Camera className="mr-1 h-3.5 w-3.5" /> Read Photo
                        </Button>
                        <Button type="button" size="sm" variant="outline" onClick={() => { setPasteText(""); setShowPasteDialog(true); }} disabled={measurementAiProcessing} className="shrink-0">
                          <ClipboardPaste className="mr-1 h-3.5 w-3.5" /> Paste Text
                        </Button>
                      </div>
                    </div>
                    {measurementAiProcessing && <p className="text-xs text-muted">AI is extracting measurements...</p>}
                    <CameraCaptureModal
                      open={measurementCameraOpen}
                      onClose={() => setMeasurementCameraOpen(false)}
                      onCapture={readMeasurementFile}
                    />

                    {/* ── Paste Text Dialog ── */}
                    <Dialog open={showPasteDialog} onOpenChange={setShowPasteDialog}>
                      <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                          <DialogTitle className="flex items-center gap-2 text-base">
                            <ClipboardPaste className="h-4 w-4 text-accent" />
                            Paste Measurements
                          </DialogTitle>
                        </DialogHeader>
                        <div className="space-y-2">
                          <p className="text-[11px] text-muted">
                            Paste a table, CSV, or plain text. AI will match labels to the form fields;
                            unfamiliar labels are kept as custom fields. Review the values before saving.
                          </p>
                          <Textarea
                            autoFocus
                            rows={10}
                            placeholder={`Bust, 36\nWaist, 28\nHip, 40\n\nor multi-column:\nBust, Waist, Hip\n36, 28, 40`}
                            value={pasteText}
                            onChange={(e) => setPasteText(e.target.value)}
                            className="font-mono text-xs resize-none"
                          />
                        </div>
                        <DialogFooter className="gap-2">
                          <Button variant="outline" size="sm" onClick={() => setShowPasteDialog(false)}>
                            Cancel
                          </Button>
                          <Button
                            size="sm"
                            disabled={!pasteText.trim() || measurementAiProcessing}
                            onClick={async () => {
                              setMeasurementAiProcessing(true);
                              try {
                                const values = await extractMeasurements({
                                  text: pasteText,
                                  fields: ALL_BODY_FIELDS,
                                });
                                applyExtractedMeasurements(values, "pasted text");
                                setShowPasteDialog(false);
                                setPasteText("");
                              } catch (error) {
                                toast({
                                  variant: "destructive",
                                  title: "Could not read measurements",
                                  description: error instanceof Error ? error.message : "The pasted text could not be read.",
                                });
                              } finally {
                                setMeasurementAiProcessing(false);
                              }
                            }}
                          >
                            <ClipboardPaste className="mr-1.5 h-3.5 w-3.5" />
                            {measurementAiProcessing ? "Analyzing..." : "Analyze & Fill"}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>

                  {BODY_MEASUREMENT_SECTIONS.map((section) => (
                    <div key={section.num} className="space-y-2">
                      {/* Section header */}
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-accent/70 tabular-nums">{section.num}</span>
                        <span className="text-[10px] font-bold tracking-widest uppercase text-muted">{section.title}</span>
                        <div className="flex-1 h-px bg-border" />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {(section.fields as unknown as string[]).map((field) => (
                          <div key={field} className="space-y-1">
                            <Label className="text-xs text-muted">{field}</Label>
                            <div className="relative">
                              <Input
                                variant="secondary"
                                value={measurementValues[field] ?? ""}
                                onChange={(e) =>
                                  setMeasurementValues((prev) => ({ ...prev, [field]: e.target.value }))
                                }
                                placeholder='0.0"'
                                inputMode="decimal"
                                className="h-10 text-sm pr-7"
                              />
                              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted pointer-events-none">"</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}

                  {/* ── CUSTOM FIELDS (extra fields not in standard sections) ── */}
                  {Object.entries(measurementValues)
                    .filter(([key]) => !ALL_BODY_FIELDS.includes(key))
                    .map(([key, value]) => (
                      <div key={key} className="flex items-end gap-2">
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center justify-between">
                            <Label className="text-xs">{key}</Label>
                            <button
                              type="button"
                              onClick={() => handleRemoveField(key)}
                              className="text-muted hover:text-danger"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="relative">
                            <Input
                              variant="secondary"
                              value={value}
                              onChange={(e) =>
                                setMeasurementValues((prev) => ({ ...prev, [key]: e.target.value }))
                              }
                              placeholder='0.0"'
                              inputMode="decimal"
                              className="h-10 text-sm pr-7"
                            />
                            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted pointer-events-none">"</span>
                          </div>
                        </div>
                      </div>
                    ))}

                  {/* Add custom field */}
                  <div className="flex gap-2 pt-1">
                    <Input
                      value={newField}
                      onChange={(e) => setNewField(e.target.value)}
                      placeholder="Custom field (e.g. Bicep)"
                      className="h-10 text-sm"
                      variant="secondary"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") { e.preventDefault(); handleAddField(); }
                      }}
                    />
                    <Button size="sm" variant="outline" type="button" className="h-10 px-3 shrink-0" onClick={handleAddField}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Button
                      size="sm"
                      className="flex-1 h-10 text-sm"
                      disabled={addMeasurementMutation.isPending || measurementAiProcessing}
                      onClick={() => addMeasurementMutation.mutate({ values: measurementValues })}
                    >
                      {addMeasurementMutation.isPending ? "Saving..." : "Save Measurements"}
                    </Button>
                    {customer.measurements?.length > 0 && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-10"
                        onClick={() => { setShowMeasurementForm(false); setMeasurementValues({}); }}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
              ) : customer.measurements?.length > 0 ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-muted border-b pb-1">
                    <span>Version {customer.measurements[0].version}</span>
                    <span>{formatDate(customer.measurements[0].createdAt)}</span>
                  </div>

                  {/* Read-only sectioned display */}
                  {BODY_MEASUREMENT_SECTIONS.map((section) => {
                    const saved = customer.measurements[0].values as Record<string, string>;
                    const hasAny = (section.fields as unknown as string[]).some((f) => saved[f]);
                    if (!hasAny) return null;
                    return (
                      <div key={section.num} className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold text-accent/70 tabular-nums">{section.num}</span>
                          <span className="text-[10px] font-bold tracking-widest uppercase text-muted">{section.title}</span>
                          <div className="flex-1 h-px bg-border" />
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1">
                          {(section.fields as unknown as string[]).map((field) => (
                            saved[field] ? (
                              <div key={field} className="flex items-center justify-between text-xs border-b border-surface-secondary/40 py-0.5">
                                <span className="text-muted truncate mr-1">{field}</span>
                                <span className="font-semibold shrink-0">{saved[field]}"</span>
                              </div>
                            ) : null
                          ))}
                        </div>
                      </div>
                    );
                  })}

                  {/* Any extra custom fields */}
                  {(() => {
                    const saved = customer.measurements[0].values as Record<string, string>;
                    const extras = Object.entries(saved).filter(([k]) => !ALL_BODY_FIELDS.includes(k) && saved[k]);
                    if (!extras.length) return null;
                    return (
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold tracking-widest uppercase text-muted">CUSTOM</p>
                        <div className="grid grid-cols-3 gap-x-4 gap-y-1">
                          {extras.map(([k, v]) => (
                            <div key={k} className="flex items-center justify-between text-xs border-b border-surface-secondary/40 py-0.5">
                              <span className="text-muted">{k}</span>
                              <span className="font-semibold">{v}"</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                  {customer.measurements.length > 1 && (
                    <div className="pt-1 border-t">
                      <button
                        type="button"
                        onClick={() => setShowPrevVersions((v) => !v)}
                        className="flex items-center gap-1.5 text-[11px] text-muted hover:text-foreground transition-colors w-full"
                      >
                        <History className="h-3 w-3" />
                        {showPrevVersions ? "Hide" : "Show"} {customer.measurements.length - 1} previous version{customer.measurements.length - 1 > 1 ? "s" : ""}
                        {showPrevVersions
                          ? <ChevronUp className="h-3 w-3 ml-auto" />
                          : <ChevronDown className="h-3 w-3 ml-auto" />}
                      </button>

                      {showPrevVersions && (
                        <div className="mt-3 space-y-4">
                          {customer.measurements.slice(1).map((m: any) => (
                            <div key={m.id} className="space-y-3 border rounded-md p-3 bg-surface-secondary/20">
                              {/* Version header */}
                              <div className="flex items-center justify-between text-xs text-muted">
                                <span className="font-medium text-foreground">Version {m.version}</span>
                                <span>{formatDate(m.createdAt)}</span>
                              </div>

                              {/* Sectioned read-only */}
                              {BODY_MEASUREMENT_SECTIONS.map((section) => {
                                const vals = m.values as Record<string, string>;
                                const entries = (section.fields as unknown as string[]).filter((f) => vals[f]);
                                if (!entries.length) return null;
                                return (
                                  <div key={section.num} className="space-y-1">
                                    <div className="flex items-center gap-2">
                                      <span className="text-[9px] font-bold text-accent/60 tabular-nums">{section.num}</span>
                                      <span className="text-[9px] font-bold tracking-widest uppercase text-muted">{section.title}</span>
                                      <div className="flex-1 h-px bg-border" />
                                    </div>
                                    <div className="grid grid-cols-3 gap-x-3 gap-y-0.5">
                                      {entries.map((field) => (
                                        <div key={field} className="flex items-center justify-between text-xs border-b border-surface-secondary/40 py-0.5">
                                          <span className="text-muted text-[11px]">{field}</span>
                                          <span className="font-semibold text-[11px]">{vals[field]}"</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                );
                              })}

                              {/* Custom fields for this version */}
                              {(() => {
                                const vals = m.values as Record<string, string>;
                                const extras = Object.entries(vals).filter(([k, v]) => !ALL_BODY_FIELDS.includes(k) && v);
                                if (!extras.length) return null;
                                return (
                                  <div className="grid grid-cols-3 gap-x-3 gap-y-0.5">
                                    {extras.map(([k, v]) => (
                                      <div key={k} className="flex items-center justify-between text-xs border-b border-surface-secondary/40 py-0.5">
                                        <span className="text-muted text-[11px]">{k}</span>
                                        <span className="font-semibold text-[11px]">{v}"</span>
                                      </div>
                                    ))}
                                  </div>
                                );
                              })()}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-6 text-center border border-dashed rounded-lg">
                  <Ruler className="h-8 w-8 mx-auto text-muted/40 mb-2" />
                  <p className="text-sm font-medium text-muted">No measurements yet</p>
                  {can("create", "measurement") && (
                    <p className="text-xs text-muted mt-1">
                      Click <strong>Add</strong> above to enter body measurements.
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Customer</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {customer.name}? This action
              cannot be undone.
              {totalOrders > 0 &&
                " Note: Delete their associated orders before removing this record."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-danger text-danger-foreground hover:bg-danger/90"
              onClick={() => deleteMutation.mutate()}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ImageViewer
        images={viewerImages}
        initialIndex={viewerIndex}
        open={viewerOpen}
        onClose={() => setViewerOpen(false)}
      />

      {/* Measurement Zoom Modal with Calculator */}
      {customer.measurements?.length > 0 && (
        <MeasurementZoomModal
          open={showMeasurementZoom}
          onClose={() => setShowMeasurementZoom(false)}
          customer={{ name: customer.name, id: customer.id }}
          customerMeasurements={customer.measurements[0]}
          garmentMeasurements={{}}
          onGarmentMeasurementsChange={() => { }}
        />
      )}
    </div>
  );
}
