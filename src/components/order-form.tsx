"use client";

import { DashboardHeader } from "@/app/dashboard/dashboard-header";
import { DashboardLoading } from "@/app/dashboard/dashboard-loading";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { toast } from "@/hooks/use-toast";
import { ArrowLeft, Plus, Trash2, Shirt, Calendar, UserCheck, Loader as Loader2, CreditCard, X, Save, Calendar as CalendarIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SelectField } from "@/components/ui/select-field";
import { Separator } from "@/components/ui/separator";
import { usePermissions } from "@/hooks/use-permissions";
import { compressImage } from "@/lib/compress-image";
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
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
import {
  OutfitFormFields,
  OutfitFormValue,
  emptyOutfitFormValue,
} from "@/components/outfit-form-fields";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";

// Statuses where outfit fields are still editable
const EDITABLE_STATUSES = [
  "DRAFT",
  "DESIGN_IN_PROGRESS",
  "WAITING_FOR_REFERENCES",
  "WAITING_FOR_DEPENDENCIES",
  "PRODUCTION_READY",
  "PATTERN_DRAFTING",
  "MAGGAM_WORK",
  "MAGGAM_REVIEW",
  "MAGGAM_REVIEWED",
  "FABRIC_CUTTING",
  "STITCHING",
  "PRODUCTION_COMPLETED",
  "TRIAL",
  "ALTERATION",
  "QC",
  "READY_FOR_DELIVERY",
];

// ─── Types ────────────────────────────────────────────────────────────────────

interface OutfitEntry extends OutfitFormValue {
  id?: string;
  status?: string;
  isNew?: boolean;
  isDeleted?: boolean;
  consultationFabricSwatches?: { url: string; filename?: string }[];
}

function emptyOutfit(isNew = true): OutfitEntry {
  return { ...emptyOutfitFormValue(), isNew };
}

function customerContact(customer: any) {
  const mobile = customer?.mobile && !customer.mobile.startsWith("no-phone_")
    ? customer.mobile
    : customer?.linkedCustomer?.mobile && !customer.linkedCustomer.mobile.startsWith("no-phone_")
      ? `${customer.linkedCustomer.mobile} (linked customer)`
      : null;
  return mobile || customer?.email || "No phone";
}

async function uploadConsultationImages(files: File[]) {
  const uploadedImages: { url: string; filename: string }[] = [];

  for (const file of files) {
    if (file.size > 20 * 1024 * 1024) {
      throw new Error(`"${file.name}" is over 20MB and cannot be uploaded.`);
    }

    const formData = new FormData();
    formData.append("file", await compressImage(file));
    const response = await fetch("/api/upload", { method: "POST", body: formData });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || `Could not upload "${file.name}".`);
    }

    uploadedImages.push(await response.json());
  }

  return uploadedImages;
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface OrderFormProps {
  /** When provided the form operates in edit mode */
  orderId?: string;
  mode?: "order" | "consultation";
  initialCustomerId?: string | null;
  onCancel?: () => void;
  onSaved?: () => void;
}

// ─── Helper: build API payload from an OutfitEntry ───────────────────────────

function outfitPayload(outfit: OutfitEntry) {
  return {
    name: outfit.name,
    type: outfit.type,
    occasion: outfit.occasion || undefined,
    price: outfit.price !== "" ? Number(outfit.price) : 0,
    priority: outfit.priority ?? 0,
    maggamRequired: outfit.maggamRequired,
    designerId: outfit.designerId || undefined,
    masterId: outfit.masterId || undefined,
    addOns: (outfit.addOns || [])
      .filter((a) => a.name && a.price)
      .map((a) => ({
        id: a.id,
        name: a.name,
        price: Number(a.price),
        notes: a.notes || undefined,
      })),
  };
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function OrderForm({
  orderId,
  mode = "order",
  initialCustomerId,
  onCancel,
  onSaved,
}: OrderFormProps) {
  const isEditMode = Boolean(orderId);
  const isConsultationMode = mode === "consultation";
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedCustomerId = searchParams.get("customerId") || initialCustomerId || "";
  const consultationId = searchParams.get("consultationId") || "";
  const queryClient = useQueryClient();
  const { isAdminOrStoreManager } = usePermissions();
  const createdOrderIdRef = useRef<string | null>(null);

  // ── Form State ───────────────────────────────────────────────────────────────
  const [customerId, setCustomerId] = useState(preselectedCustomerId);
  const [trialDate, setTrialDate] = useState<Date | undefined>(undefined);
  const [deliveryDate, setDeliveryDate] = useState<Date | undefined>(undefined);
  const [advanceAmount, setAdvanceAmount] = useState("");
  const [advanceMethod, setAdvanceMethod] = useState("UPI");
  const [notes, setNotes] = useState("");
  const [outfits, setOutfits] = useState<OutfitEntry[]>([emptyOutfit()]);
  const [deleteOutfitId, setDeleteOutfitId] = useState<string | null>(null);

  useEffect(() => {
    if (initialCustomerId) setCustomerId(initialCustomerId);
  }, [initialCustomerId]);

  // ── Queries ──────────────────────────────────────────────────────────────────
  const { data: customersData, isLoading: isLoadingCustomers } = useQuery({
    queryKey: ["customers-list"],
    queryFn: async () => {
      const res = await fetch("/api/customers?limit=100");
      if (!res.ok) throw new Error("Failed to fetch customers");
      return res.json();
    },
    enabled: !isEditMode,
  });

  const { data: order, isPending: isOrderPending } = useQuery({
    queryKey: ["order", orderId],
    queryFn: async () => {
      const res = await fetch(`/api/orders/${orderId}`);
      if (!res.ok) throw new Error("Failed to fetch order");
      return res.json();
    },
    enabled: isEditMode,
  });

  const {
    data: consultation,
    isPending: isConsultationPending,
    error: consultationError,
  } = useQuery({
    queryKey: ["consultation", consultationId],
    queryFn: async () => {
      const res = await fetch(`/api/consultations/${consultationId}`);
      if (!res.ok) throw new Error("Failed to fetch consultation");
      return res.json();
    },
    enabled: !!consultationId && !isEditMode && !isConsultationMode,
  });

  const { data: staff } = useQuery({
    queryKey: ["staff"],
    queryFn: async () => {
      const res = await fetch("/api/users");
      if (!res.ok) return [];
      return res.json();
    },
    enabled: isAdminOrStoreManager,
  });

  const customers = customersData?.customers || [];
  const assignedDesignerIds = new Set(outfits.map((o) => o.designerId).filter(Boolean));
  const assignedMasterIds = new Set(outfits.map((o) => o.masterId).filter(Boolean));
  const designers = (staff || []).filter(
    (u: any) => u.role === "DESIGNER" && (u.active || assignedDesignerIds.has(u.id)),
  );
  const masters = (staff || []).filter(
    (u: any) => u.role === "MASTER" && (u.active || assignedMasterIds.has(u.id)),
  );
  const selectedCustomer =
    customers.find((c: any) => c.id === customerId) ||
    (consultation?.customer?.id === customerId ? consultation.customer : null);

  // ── Auto-select single designer / master on new outfits ──────────────────────
  useEffect(() => {
    if (!isAdminOrStoreManager) return;
    setOutfits((prev) =>
      prev.map((o) => {
        if (!o.isNew) return o;
        const updated = { ...o };
        if (!updated.designerId && designers.length === 1) {
          updated.designerId = designers[0].id;
        }
        if (!updated.masterId && masters.length === 1) {
          updated.masterId = masters[0].id;
        }
        return updated;
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [designers.length, masters.length, isAdminOrStoreManager]);

  // ── Populate form in edit mode ───────────────────────────────────────────────
  useEffect(() => {
    if (!order) return;

    setTrialDate(order.trialDate ? new Date(order.trialDate) : undefined);
    setDeliveryDate(order.deliveryDate ? new Date(order.deliveryDate) : undefined);
    setNotes(order.notes || "");

    const existing: OutfitEntry[] = (order.outfits || []).map((o: any) => ({
      id: o.id,
      name: o.name || "",
      type: o.type || "",
      occasion: o.occasion || "",
      price: o.price ? String(Number(o.price)) : "",
      maggamRequired: o.maggamRequired || false,
      priority: o.priority ?? 0,
      designerId: o.designerId || "",
      masterId: o.masterId || "",
      fabricImages: [],
      existingFabricRefs: (o.references || []).filter((r: any) => r.type === "FABRIC"),
      addOns: (o.addOns || []).map((a: any) => ({
        id: a.id || crypto.randomUUID(),
        name: a.name || "",
        price: String(a.price ?? ""),
        notes: a.notes || "",
      })),
      status: o.status || "DRAFT",
      isNew: false,
      isDeleted: false,
    }));

    setOutfits(existing.length > 0 ? existing : [emptyOutfit()]);
  }, [order]);

  useEffect(() => {
    if (!consultation || isEditMode || isConsultationMode) return;

    setCustomerId(consultation.customerId);
    setTrialDate(consultation.expectedTrialDate ? new Date(consultation.expectedTrialDate) : undefined);
    setDeliveryDate(consultation.expectedDeliveryDate ? new Date(consultation.expectedDeliveryDate) : undefined);
    setNotes(consultation.notes || "");

    const consultationOutfits: OutfitEntry[] = (consultation.outfitIdeas || [])
      .filter((idea: any) => idea.type)
      .map((idea: any) => ({
        ...emptyOutfitFormValue(),
        name: idea.name || idea.type,
        type: idea.type,
        occasion: idea.occasion || "",
        price: idea.estimatedPrice != null ? String(idea.estimatedPrice) : "",
        priority: idea.priority ?? 0,
        maggamRequired: Boolean(idea.maggamRequired),
        designerId: idea.designerId || "",
        masterId: idea.masterId || "",
        consultationFabricSwatches: (idea.fabricSwatches || [])
          .map((swatch: any) => typeof swatch === "string" ? { url: swatch } : swatch)
          .filter((swatch: any) => swatch?.url),
        existingFabricRefs: (idea.fabricSwatches || [])
          .map((swatch: any, index: number) => {
            const image = typeof swatch === "string" ? { url: swatch } : swatch;
            return image?.url
              ? { id: `consultation-${index}`, url: image.url, filename: image.filename }
              : null;
          })
          .filter(Boolean),
        addOns: (idea.addOns || []).map((addOn: any) => ({
          id: addOn.id || crypto.randomUUID(),
          name: addOn.name || "",
          price: String(addOn.price ?? ""),
          notes: addOn.notes || "",
        })),
        isNew: true,
      }));

    setOutfits(consultationOutfits.length > 0 ? consultationOutfits : [emptyOutfit()]);
  }, [consultation, isEditMode, isConsultationMode]);

  // ── Derived values ───────────────────────────────────────────────────────────
  const activeOutfits = outfits.filter((o) => !o.isDeleted);
  const estimatedTotal = activeOutfits.reduce((s, o) => {
    const outfitPrice = Number(o.price) || 0;
    const addOnsTotal = (o.addOns || []).reduce((as, a) => as + (Number(a.price) || 0), 0);
    return s + outfitPrice + addOnsTotal;
  }, 0);
  const advance = Number(advanceAmount) || 0;
  const alreadyPaid = isEditMode
    ? (order?.payments || [])
      .filter((p: any) => p.status === "SETTLED" || !p.status)
      .reduce((s: number, p: any) => s + Number(p.amount), 0)
    : 0;
  const totalPaid = alreadyPaid + advance;
  const remainingBalance = estimatedTotal - alreadyPaid;
  const isFullyPaid = isEditMode && (estimatedTotal > 0 || alreadyPaid > 0) && remainingBalance <= 0;
  const balanceDue = estimatedTotal - totalPaid;

  // ── Upload helper ────────────────────────────────────────────────────────────
  async function uploadFabricImages(outfitId: string, files: File[]) {
    for (const file of files) {
      // Reject files that are too large to compress down to the 10MB limit
      if (file.size > 20 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: `"${file.name}" is over 20MB and cannot be uploaded. Please use a smaller image.`,
          variant: "destructive",
        });
        continue;
      }
      const compressed = await compressImage(file);
      const formData = new FormData();
      formData.append("file", compressed);
      formData.append("outfitId", outfitId);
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
      const referenceRes = await fetch(`/api/outfits/${outfitId}/references`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "FABRIC", url, filename }),
      });
      if (!referenceRes.ok) {
        const err = await referenceRes.json().catch(() => ({}));
        toast({
          title: "Upload failed",
          description: err?.error ?? `Could not save "${file.name}". Please try again.`,
          variant: "destructive",
        });
      }
    }
  }

  // ── Create mutation ──────────────────────────────────────────────────────────
  const createMutation = useMutation({
    mutationFn: async () => {
      createdOrderIdRef.current = null;
      const validOutfits = outfits.filter((o) => o.name && o.type);
      const calculatedTotal = validOutfits.reduce((s, o) => {
        return (
          s +
          (Number(o.price) || 0) +
          (o.addOns || []).reduce((as, a) => as + (Number(a.price) || 0), 0)
        );
      }, 0);

      if (isConsultationMode) {
        const outfitIdeas = await Promise.all(validOutfits.map(async (outfit) => ({
          id: outfit.id || crypto.randomUUID(),
          name: outfit.name,
          type: outfit.type,
          notes: "",
          estimatedPrice: Number(outfit.price) || null,
          fabricSwatches: await uploadConsultationImages(outfit.fabricImages),
          occasion: outfit.occasion || "",
          priority: outfit.priority,
          maggamRequired: outfit.maggamRequired,
          designerId: outfit.designerId || null,
          masterId: outfit.masterId || null,
          addOns: (outfit.addOns || [])
            .filter((addOn) => addOn.name && addOn.price)
            .map((addOn) => ({
              id: addOn.id,
              name: addOn.name,
              price: Number(addOn.price),
              notes: addOn.notes || "",
            })),
        })));

        const consultationRes = await fetch("/api/consultations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerId,
            notes: notes || null,
            estimatedAmount: calculatedTotal > 0 ? calculatedTotal : null,
            consultationDate: new Date().toISOString(),
            expectedTrialDate: trialDate?.toISOString() ?? null,
            expectedDeliveryDate: deliveryDate?.toISOString() ?? null,
            outfitIdeas,
          }),
        });
        if (!consultationRes.ok) {
          const error = await consultationRes.json().catch(() => ({}));
          throw new Error(error.error || "Failed to save consultation");
        }
        return { kind: "consultation" as const, record: await consultationRes.json() };
      }

      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId,
          trialDate: trialDate?.toISOString() || undefined,
          deliveryDate: deliveryDate?.toISOString() || undefined,
          estimatedAmount: calculatedTotal > 0 ? calculatedTotal : undefined,
          advanceAmount: advanceAmount ? Number(advanceAmount) : undefined,
          notes: notes || undefined,
        }),
      });
      if (!orderRes.ok) throw new Error("Failed to create order");
      const newOrder = await orderRes.json();
      createdOrderIdRef.current = newOrder.id;

      for (const outfit of validOutfits) {
        const outfitRes = await fetch("/api/outfits", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: newOrder.id,
            deliveryDate: deliveryDate?.toISOString() || undefined,
            trialDate: trialDate?.toISOString() || undefined,
            ...outfitPayload(outfit),
          }),
        });
        if (!outfitRes.ok) {
          const error = await outfitRes.json().catch(() => ({}));
          throw new Error(error.error || "Order created but an outfit could not be saved.");
        }
        const created = await outfitRes.json();
        for (const [index, image] of (outfit.consultationFabricSwatches || []).entries()) {
          const referenceRes = await fetch(`/api/outfits/${created.id}/references`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: "FABRIC",
              url: image.url,
              filename: image.filename || `Consultation fabric ${index + 1}`,
            }),
          });
          if (!referenceRes.ok) {
            const error = await referenceRes.json().catch(() => ({}));
            throw new Error(error.error || "Order created but a consultation fabric image could not be attached.");
          }
        }
        if (outfit.fabricImages.length > 0) {
          await uploadFabricImages(created.id, outfit.fabricImages);
        }
      }

      if (consultationId) {
        const conversionRes = await fetch(`/api/consultations/${consultationId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: newOrder.id }),
        });
        if (!conversionRes.ok) {
          const error = await conversionRes.json().catch(() => ({}));
          throw new Error(error.error || "Order created but the consultation could not be marked converted.");
        }
      }

      if (advanceAmount && Number(advanceAmount) > 0) {
        const paymentRes = await fetch("/api/payments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: newOrder.id,
            amount: Number(advanceAmount),
            method: advanceMethod,
            notes: "Advance payment at order creation",
          }),
        });
        if (!paymentRes.ok) {
          const err = await paymentRes.json().catch(() => ({}));
          throw new Error(
            err.error ||
            "Order created but advance payment failed — please add it manually from the order page.",
          );
        }
      }

      return { kind: "order" as const, record: newOrder };
    },
    onSuccess: (result) => {
      createdOrderIdRef.current = null;
      if (result.kind === "consultation") {
        queryClient.invalidateQueries({ queryKey: ["consultations"] });
        toast({ title: "Consultation saved" });
        if (onSaved) onSaved();
        else router.push("/dashboard/consultations");
        return;
      }

      const newOrder = result.record;
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      if (consultationId) {
        queryClient.invalidateQueries({ queryKey: ["consultations"] });
      }
      router.push(`/dashboard/orders/${newOrder.id}`);
    },
    onError: (err: Error) => {
      const createdOrderId = createdOrderIdRef.current;
      createdOrderIdRef.current = null;
      if (createdOrderId && consultationId) {
        toast({
          variant: "destructive",
          title: "Order created, but a follow-up step failed",
          description: err.message,
        });
        router.push(`/dashboard/orders/${createdOrderId}`);
        return;
      }
      toast({
        variant: "destructive",
        title: isConsultationMode ? "Consultation save failed" : "Order creation failed",
        description: err.message,
      });
    },
  });

  // ── Save (edit) mutation ─────────────────────────────────────────────────────
  const saveMutation = useMutation({
    mutationFn: async () => {
      const orderRes = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trialDate: trialDate?.toISOString() || undefined,
          deliveryDate: deliveryDate?.toISOString() || undefined,
          estimatedAmount: estimatedTotal,
          notes,
        }),
      });
      if (!orderRes.ok) {
        const err = await orderRes.json().catch(() => ({}));
        throw new Error(err.error || "Failed to save order details");
      }

      if (advanceAmount && Number(advanceAmount) > 0) {
        const paymentRes = await fetch("/api/payments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId,
            amount: Number(advanceAmount),
            method: advanceMethod,
            notes: "Payment recorded via order edit",
          }),
        });
        if (!paymentRes.ok) {
          const err = await paymentRes.json().catch(() => ({}));
          throw new Error(
            err.error ||
            "Order saved but payment failed — please add it manually from the order page.",
          );
        }
      }

      for (const outfit of outfits) {
        const isEditable =
          outfit.isNew || EDITABLE_STATUSES.includes(outfit.status || "DRAFT");

        if (outfit.isDeleted && outfit.id && isEditable) {
          await fetch(`/api/outfits/${outfit.id}`, { method: "DELETE" });
        } else if (outfit.isNew && outfit.name && outfit.type) {
          const outfitRes = await fetch("/api/outfits", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId,
              deliveryDate: deliveryDate?.toISOString() || undefined,
              trialDate: trialDate?.toISOString() || undefined,
              ...outfitPayload(outfit),
            }),
          });
          if (outfitRes.ok && outfit.fabricImages.length > 0) {
            const created = await outfitRes.json();
            await uploadFabricImages(created.id, outfit.fabricImages);
          }
        } else if (!outfit.isNew && !outfit.isDeleted && outfit.id && isEditable) {
          const outfitRes = await fetch(`/api/outfits/${outfit.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              deliveryDate: deliveryDate?.toISOString() || undefined,
              trialDate: trialDate?.toISOString() || undefined,
              ...outfitPayload(outfit),
            }),
          });
          if (!outfitRes.ok) {
            const error = await outfitRes.json().catch(() => ({}));
            throw new Error(error.error || "Could not update outfit");
          }
          if (outfit.fabricImages.length > 0) {
            await uploadFabricImages(outfit.id, outfit.fabricImages);
          }
        } else if (
          !outfit.isNew &&
          !outfit.isDeleted &&
          outfit.id &&
          !isEditable &&
          outfit.status !== "DELIVERED"
        ) {
          // Non-delivered locked outfits only allow add-on changes.
          const outfitRes = await fetch(`/api/outfits/${outfit.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              addOns: (outfit.addOns || [])
                .filter((a) => a.name && a.price)
                .map((a) => ({
                  id: a.id,
                  name: a.name,
                  price: Number(a.price),
                  notes: a.notes || undefined,
                })),
            }),
          });
          if (!outfitRes.ok) {
            const error = await outfitRes.json().catch(() => ({}));
            throw new Error(error.error || "Could not update outfit");
          }
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      setAdvanceAmount("");
      toast({ title: "Order saved", description: "Changes have been saved." });
      router.push(`/dashboard/orders/${orderId}`);
    },
    onError: (err: Error) => {
      toast({ variant: "destructive", title: "Save failed", description: err.message });
    },
  });

  // ── Outfit helpers ───────────────────────────────────────────────────────────
  function addOutfit() {
    const outfit = emptyOutfit();
    if (designers.length === 1) outfit.designerId = designers[0].id;
    if (masters.length === 1) outfit.masterId = masters[0].id;
    setOutfits((prev) => [...prev, outfit]);
  }

  function removeOutfit(index: number) {
    const outfit = outfits[index];
    if (outfit.id && !outfit.isNew) {
      setDeleteOutfitId(outfit.id);
    } else {
      setOutfits((prev) => prev.filter((_, i) => i !== index));
    }
  }

  function confirmDeleteOutfit() {
    if (!deleteOutfitId) return;
    setOutfits((prev) =>
      prev.map((o) => (o.id === deleteOutfitId ? { ...o, isDeleted: true } : o)),
    );
    setDeleteOutfitId(null);
  }

  function updateOutfit(index: number, value: OutfitFormValue) {
    setOutfits((prev) => prev.map((o, i) => (i === index ? { ...o, ...value } : o)));
  }

  // ── Guards ───────────────────────────────────────────────────────────────────
  const validOutfitCount = activeOutfits.filter((o) => o.name && o.type).length;
  const canSubmit = isEditMode
    ? validOutfitCount > 0
    : Boolean(customerId && validOutfitCount > 0);

  const isPending = isEditMode ? saveMutation.isPending : createMutation.isPending;
  const mutationError = isEditMode ? saveMutation.error : createMutation.error;

  const backUrl = isEditMode
    ? `/dashboard/orders/${orderId}`
    : isConsultationMode
      ? "/dashboard/consultations?newConsultation=1"
      : consultationId
        ? "/dashboard/consultations"
        : preselectedCustomerId
          ? `/dashboard/customers/${preselectedCustomerId}`
          : "/dashboard/orders";

  // ── Loading state (edit only) ────────────────────────────────────────────────
  if (isEditMode && isOrderPending) {
    return <DashboardLoading />;
  }

  if (!isConsultationMode && consultationId && isConsultationPending) {
    return <DashboardLoading />;
  }

  if (!isConsultationMode && consultationId && consultationError) {
    return <p className="text-sm text-danger">Failed to load consultation. Please go back and try again.</p>;
  }

  if (!isConsultationMode && consultationId && !consultation) return <p>Consultation not found</p>;

  if (isEditMode && !order) return <p>Order not found</p>;

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <DashboardHeader className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {onCancel ? (
            <Button variant="outline" size="icon" className="h-8 w-8 shrink-0" onClick={onCancel}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
          ) : (
            <Link href={backUrl}>
              <Button variant="outline" size="icon" className="h-8 w-8 shrink-0">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
          )}
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-tight sm:text-2xl truncate">
              {isEditMode ? "Edit Order" : isConsultationMode ? "New Consultation" : "Create New Order"}
            </h1>
            <p className="text-xs text-muted truncate">
              {isEditMode
                ? `${order.orderNumber} · ${order.customer?.name}`
                : isConsultationMode
                  ? "Capture customer and outfit details for a future order."
                  : consultationId
                    ? "Review consultation details and configure the order."
                    : "Configure garments, schedules, and payment details."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onCancel ? (
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex" onClick={onCancel}>Cancel</Button>
          ) : (
            <Link href={backUrl} className="hidden sm:block">
              <Button variant="ghost" size="sm">Cancel</Button>
            </Link>
          )}
          <Button
            size="sm"
            onClick={() => (isEditMode ? saveMutation.mutate() : createMutation.mutate())}
            disabled={!canSubmit || isPending}
          >
            {isPending && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
            {isConsultationMode ? "Save Consultation" : isEditMode ? (
              <>
                <Save className="mr-1 h-4 w-4" />
                <span className="hidden sm:inline">Save Changes</span>
                <span className="sm:hidden">Save</span>
              </>
            ) : (
              <>
                <span className="hidden sm:inline">Save Order</span>
                <span className="sm:hidden">Save</span>
              </>
            )}
          </Button>
        </div>
      </DashboardHeader>

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Outfits (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Shirt className="h-5 w-5 text-accent" />
                {isConsultationMode ? "Outfit Ideas" : "Outfit Items"} ({activeOutfits.length})
              </h2>
              <p className="text-xs text-muted">
                {isEditMode
                  ? "Edit existing items or add new ones to this order."
                  : isConsultationMode
                    ? "Add outfit ideas and estimated details for this consultation."
                    : "Add one or multiple items to this customer order."}
              </p>
            </div>
            <Button size="sm" onClick={addOutfit} className="gap-1">
              <Plus className="h-4 w-4" /> Add Outfit
            </Button>
          </div>

          <div className="space-y-4">
            {outfits.map((outfit, index) => {
              if (outfit.isDeleted) return null;

              const isEditable =
                !isEditMode ||
                outfit.isNew ||
                EDITABLE_STATUSES.includes(outfit.status || "DRAFT");

              const displayIndex = activeOutfits.indexOf(outfit) + 1;
              const outfitTotal =
                (Number(outfit.price) || 0) +
                (outfit.addOns || []).reduce(
                  (sum, addOn) => sum + (Number(addOn.price) || 0),
                  0,
                );

              return (
                <Card
                  key={outfit.id || `new-${index}`}
                  className={`relative overflow-hidden border ${!isEditable ? "opacity-80" : ""}`}
                >
                  <CardHeader className="flex flex-row items-center justify-between space-y-0">
                    <div className="flex min-w-0 items-center gap-2">
                      <Badge variant="outline" className="font-medium bg-background">
                        #{displayIndex}
                      </Badge>
                      {isEditMode && outfit.isNew && (
                        <Badge variant="secondary" className="text-xs">New</Badge>
                      )}
                      {isEditMode && !isEditable && (
                        <OutfitStatusBadge status={outfit.status || "DRAFT"} className="text-xs" />
                      )}
                      <CardTitle className="font-bold text-slate-900 truncate">
                        {outfit.name || `Outfit Item ${displayIndex}`}
                      </CardTitle>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-xs font-semibold text-slate-700 sm:text-sm">
                        Total: ₹{outfitTotal.toLocaleString("en-IN")}
                      </span>
                      {activeOutfits.length > 1 && isEditable && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted hover:text-danger"
                          onClick={() => removeOutfit(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent >
                    <OutfitFormFields
                      value={outfit}
                      onChange={(val) => updateOutfit(index, val)}
                      showStaffAssignment={isAdminOrStoreManager}
                      designers={designers}
                      masters={masters}
                      status={outfit.status}
                      coreFieldsLocked={isEditMode && !isEditable}
                      isEditMode={isEditMode}
                    />
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Right Column: Customer & Payment Sidebar (5 cols) */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-4">
          {/* Customer Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-accent" />
                {isEditMode || isConsultationMode ? "Customer" : "Customer Assignment"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {isEditMode ? (
                <div className="rounded-lg border p-3 bg-surface-secondary/40 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{order.customer?.name}</p>
                    <p className="text-xs text-muted">
                      {customerContact(order.customer)}
                    </p>
                  </div>
                  <Badge variant="secondary">{order.orderNumber}</Badge>
                </div>
                
              ) : (preselectedCustomerId || consultationId) && selectedCustomer ? (
                <div className="rounded-lg border p-3 bg-surface-secondary/40 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{selectedCustomer.name}</p>
                    <p className="text-xs text-muted">
                      {customerContact(selectedCustomer)}
                    </p>
                  </div>
                  <Badge variant="secondary">Preselected</Badge>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Select Customer *</Label>
                  <SelectField
                    variant='secondary'
                    value={customerId}
                    onChange={setCustomerId}
                    placeholder="Search or select customer..."
                    emptyContent={isLoadingCustomers ? (
                      <div className="flex items-center justify-center p-2 text-xs text-muted">
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Loading...
                      </div>
                    ) : null}
                    options={customers.map((customer: any) => ({
                      id: customer.id,
                      textValue: `${customer.name} (${customerContact(customer)})`,
                      content: `${customer.name} (${customerContact(customer)})`,
                    }))}
                  />
                </div>
              )}
              {isConsultationMode && (
                <Link
                  href="/dashboard/customers/new?from=consultation"
                  className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add new customer
                </Link>
              )}
            </CardContent>
          </Card>

          {/* Schedule & Payment Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Calendar className="h-4 w-4 text-accent" />
                {isConsultationMode ? "Schedule & Estimate" : "Schedule & Payment"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Dates */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Trial Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={`inline-flex h-9 w-full flex-row items-center justify-start gap-2 overflow-hidden whitespace-nowrap text-left text-xs font-normal ${!trialDate && "text-muted"}`}
                      >
                        <CalendarIcon className="h-3.5 w-3.5 shrink-0" />
                        <span className="min-w-0 flex-1 truncate whitespace-nowrap">
                          {trialDate ? format(trialDate, "dd MMM yyyy") : "Pick a date"}
                        </span>
                        {trialDate && (
                          <span
                            role="button"
                            aria-label="Clear trial date"
                            className="ml-auto opacity-50 hover:opacity-100"
                            onClick={(e) => { e.stopPropagation(); setTrialDate(undefined); }}
                          >
                            <X className="h-3 w-3" />
                          </span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto overflow-hidden rounded-xl p-0" align="start">
                      <CalendarPicker
                        mode="single"
                        selected={trialDate}
                        onSelect={setTrialDate}
                        disabled={isEditMode ? undefined : { before: new Date() }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Delivery Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={`inline-flex h-9 w-full flex-row items-center justify-start gap-2 overflow-hidden whitespace-nowrap text-left text-xs font-normal ${!deliveryDate && "text-muted"}`}
                      >
                        <CalendarIcon className="h-3.5 w-3.5 shrink-0" />
                        <span className="min-w-0 flex-1 truncate whitespace-nowrap">
                          {deliveryDate ? format(deliveryDate, "dd MMM yyyy") : "Pick a date"}
                        </span>
                        {deliveryDate && (
                          <span
                            role="button"
                            aria-label="Clear delivery date"
                            className="ml-auto opacity-50 hover:opacity-100"
                            onClick={(e) => { e.stopPropagation(); setDeliveryDate(undefined); }}
                          >
                            <X className="h-3 w-3" />
                          </span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto overflow-hidden rounded-xl p-0" align="start">
                      <CalendarPicker
                        mode="single"
                        selected={deliveryDate}
                        onSelect={setDeliveryDate}
                        disabled={isEditMode ? undefined : { before: new Date() }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>


              {/* Financial Summary */}
              <div className="space-y-3 p-3 rounded-lg border">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted">Estimated Total</span>
                  <span className="font-semibold text-sm">₹{estimatedTotal.toLocaleString()}</span>
                </div>

                {!isConsultationMode && (
                  <>
                    {isEditMode && (
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-muted">Already Paid</span>
                        <span className="font-semibold text-sm text-green-600">
                          ₹{alreadyPaid.toLocaleString()}
                        </span>
                      </div>
                    )}

                    {isFullyPaid ? (
                      <div className="flex items-center justify-between rounded-md bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-700 font-medium">
                        <span>Payment complete</span>
                        <span className="font-bold">Fully Paid ✓</span>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold flex items-center justify-between">
                          <span>{isEditMode ? "Add Payment (₹)" : "Advance Payment (₹)"}</span>
                          <CreditCard className="h-3 w-3 text-muted" />
                        </Label>
                        {isEditMode && (
                          <p className="text-[10px] text-muted">
                            Enter an amount to record a new payment. Leave blank to keep the balance unchanged.
                          </p>
                        )}
                        <div className="grid min-w-0 grid-cols-[7rem_minmax(0,1fr)] gap-2">
                          <SelectField
                            variant="secondary"
                            value={advanceMethod}
                            onChange={setAdvanceMethod}
                            placeholder="Method"
                            triggerClassName="h-9 min-w-0 px-2 text-xs"
                            options={[
                              { id: "CASH", textValue: "Cash", content: "Cash" },
                              { id: "UPI", textValue: "UPI", content: "UPI" },
                              { id: "CARD", textValue: "Card", content: "Card" },
                              { id: "BANK_TRANSFER", textValue: "Bank Transfer", content: "Bank Transfer" },
                            ]}
                          />

                          <Input
                            type="number"
                            value={advanceAmount}
                            onChange={(e) => setAdvanceAmount(e.target.value)}
                            placeholder="0.00"
                            min={0}
                            max={isEditMode ? remainingBalance : undefined}
                            className="min-w-0 w-full"
                            variant="secondary"
                          />
                        </div>
                      </div>
                    )}

                    <Separator />

                    <div className="flex justify-between items-center text-xs pt-1">
                      <span className="font-medium text-muted">Balance Due</span>
                      <span className={`font-bold text-sm ${balanceDue > 0 ? "text-red-600" : "text-emerald-600"}`}>
                        ₹{Math.max(0, balanceDue).toLocaleString()}
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* Notes */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">
                  {isConsultationMode ? "Consultation Notes" : "Order Notes"}
                </Label>
                <Textarea
                  variant="secondary"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Special instructions, design requests, etc."
                  rows={3}
                  className="resize-none"
                />
              </div>

              {/* Submit Button */}
              <Button
                onClick={() => (isEditMode ? saveMutation.mutate() : createMutation.mutate())}
                disabled={!canSubmit || isPending}
                className="w-full"
                size="lg"
              >
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {isEditMode
                      ? "Saving Changes..."
                      : isConsultationMode
                        ? "Saving Consultation..."
                        : "Creating Order..."}
                  </>
                ) : isEditMode ? (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save Changes ({validOutfitCount} Item{validOutfitCount !== 1 ? "s" : ""})
                  </>
                ) : (
                  isConsultationMode
                    ? `Save Consultation (${validOutfitCount} Item${validOutfitCount !== 1 ? "s" : ""})`
                    : `Create Order (${validOutfitCount} Item${validOutfitCount !== 1 ? "s" : ""})`
                )}
              </Button>

              {mutationError && (
                <p className="text-xs font-medium text-danger text-center">
                  {(mutationError as Error).message}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Delete Outfit Confirmation (edit mode) */}
      <AlertDialog open={!!deleteOutfitId} onOpenChange={() => setDeleteOutfitId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Outfit</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this outfit and all its related data
              (reference images, production logs, etc.) when you save. Are you sure?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-danger text-danger-foreground hover:bg-danger/90"
              onClick={confirmDeleteOutfit}
            >
              Remove Outfit
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
