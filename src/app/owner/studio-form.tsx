"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OwnerPageHeader } from "./owner-page-header";
import { OwnerSessionExpiryWarning } from "./session-expiry-warning";
import {
  Building2,
  Globe,
  ImageIcon,
  Database,
  Cloud,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  CalendarClock,
  X,
  Phone,
  Mail,
  MessageCircle,
  Instagram,
  MapPin,
} from "lucide-react";
import { compressImageForUpload } from "@/lib/compress-image";

interface Studio {
  name: string;
  domain: string;
  logoUrl: string;
  faviconUrl: string | null;
  active: boolean;
  deactivateAt: string | null;
  notes: string;
  whatsapp: string | null;
  phone: string | null;
  email: string | null;
  instagramHandle: string | null;
  addresses: string[];
}

interface StudioFormProps {
  studioId?: string;
}

const MAX_IMAGE_SIZE_BYTES = 4 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

function getImageUploadError(file: File): string | null {
  if (file.size === 0) return "This image is empty. Choose another file.";
  if (file.size > MAX_IMAGE_SIZE_BYTES) return "Images must be 4 MB or smaller.";
  if (file.type && !ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return "Choose a PNG, JPEG, or WebP image.";
  }
  return null;
}

function formatLocalDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getLocalDateTime(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function ImagePickerBox({
  label,
  badge,
  previewSrc,
  previewAlt,
  fileName,
  fileSize,
  hint,
  error,
  disabled,
  onChoose,
  onRemove,
  size = "lg",
}: {
  label: string;
  badge?: string;
  previewSrc: string | null | undefined;
  previewAlt: string;
  fileName?: string;
  fileSize?: number;
  hint: string;
  error?: string;
  disabled?: boolean;
  onChoose: () => void;
  onRemove?: () => void;
  size?: "sm" | "lg";
}) {
  const boxSize = size === "lg" ? "h-20 w-20" : "h-16 w-16";
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <ImageIcon className="h-4 w-4 text-muted" />
        <Label className="text-sm font-medium">{label}</Label>
        {badge && (
          <span className="rounded-full bg-surface-secondary px-2 py-0.5 text-xs text-muted">
            {badge}
          </span>
        )}
      </div>
      <div
        className={`flex items-center gap-4 rounded-xl border bg-surface-secondary/30 p-4 transition-colors ${error ? "border-danger/60" : "border-border"}`}
      >
        <div
          className={`${boxSize} shrink-0 overflow-hidden rounded-lg border bg-background shadow-sm`}
        >
          {previewSrc ? (
            <img
              src={previewSrc}
              alt={previewAlt}
              className="h-full w-full object-contain p-1"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <ImageIcon className="h-6 w-6 text-muted/40" />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="text-sm font-medium leading-tight">
            {fileName ? (
              <span className="text-foreground">{fileName}</span>
            ) : previewSrc ? (
              <span className="text-muted">Current image saved</span>
            ) : (
              <span className="text-muted">No image selected</span>
            )}
          </p>
          {fileSize !== undefined && (
            <p className="text-xs text-muted">
              {Math.max(1, Math.ceil(fileSize / 1024))} KB
            </p>
          )}
          <div className="flex flex-wrap gap-2 pt-0.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={onChoose}
              className="h-7 text-xs"
            >
              {previewSrc ? "Change" : "Choose file"}
            </Button>
            {onRemove && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled}
                onClick={onRemove}
                className="h-7 text-xs text-muted"
              >
                Remove
              </Button>
            )}
          </div>
          <p className="text-xs text-muted/70">{hint}</p>
        </div>
      </div>
      {error && (
        <div className="flex items-center gap-1.5 text-sm text-danger">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

export function StudioForm({ studioId }: StudioFormProps) {
  const router = useRouter();
  const editing = Boolean(studioId);
  const [studio, setStudio] = useState<Studio>({
    name: "",
    domain: "",
    logoUrl: "",
    faviconUrl: null,
    active: true,
    deactivateAt: null,
    notes: "",
    whatsapp: null,
    phone: null,
    email: null,
    instagramHandle: null,
    addresses: [""],
  });
  // Track the original loaded deactivateAt so we can tell if the user changed it
  const [savedDeactivateAt, setSavedDeactivateAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoError, setLogoError] = useState("");
  const [faviconFile, setFaviconFile] = useState<File | null>(null);
  const [faviconPreview, setFaviconPreview] = useState<string | null>(null);
  const [faviconError, setFaviconError] = useState("");
  const [useLogoAsFavicon, setUseLogoAsFavicon] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const faviconInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!logoFile) { setLogoPreview(null); return; }
    const url = URL.createObjectURL(logoFile);
    setLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [logoFile]);

  useEffect(() => {
    if (!faviconFile) { setFaviconPreview(null); return; }
    const url = URL.createObjectURL(faviconFile);
    setFaviconPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [faviconFile]);

  useEffect(() => {
    if (!studioId) return;
    fetch(`/api/owner/studios/${encodeURIComponent(studioId)}`, { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) { router.replace("/owner/login"); return null; }
        const result = await res.json();
        if (!res.ok) throw new Error(result.error || "Could not load studio");
        return result.studio as Studio;
      })
      .then((result) => {
        if (result) {
          setStudio({
            ...result,
            addresses: result.addresses?.length ? result.addresses : [""],
          });
          setSavedDeactivateAt(result.deactivateAt);
          setUseLogoAsFavicon(false);
        }
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not load studio"))
      .finally(() => setLoading(false));
  }, [router, studioId]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccessMessage("");
    if (logoError || faviconError) return;
    if (!editing && !logoFile) {
      setLogoError("Choose a logo image to register this studio.");
      return;
    }

    setSaving(true);
    const formData = new FormData(event.currentTarget);
    formData.delete("logo");
    formData.delete("favicon");
    if (logoFile) formData.set("logo", logoFile);
    if (faviconFile && !useLogoAsFavicon) formData.set("favicon", faviconFile);
    if (editing) {
      formData.set("active", String(studio.active));
      formData.set("clearFavicon", String(useLogoAsFavicon));
      // Only send deactivateAt if the user changed it from the saved value
      if (studio.deactivateAt !== savedDeactivateAt) {
        formData.set("deactivateAt", studio.deactivateAt ?? "clear");
      }
    } else {
      formData.set("deactivateAt", studio.deactivateAt ?? "");
    }
    formData.set("notes", studio.notes);
    formData.set("addresses", JSON.stringify(studio.addresses));
    if (studio.whatsapp !== null && studio.whatsapp !== undefined) formData.set("whatsapp", studio.whatsapp);
    if (studio.phone !== null && studio.phone !== undefined) formData.set("phone", studio.phone);
    if (studio.email !== null && studio.email !== undefined) formData.set("email", studio.email);
    if (studio.instagramHandle !== null && studio.instagramHandle !== undefined) formData.set("instagramHandle", studio.instagramHandle);

    try {
      const response = await fetch(
        editing ? `/api/owner/studios/${encodeURIComponent(studioId!)}` : "/api/owner/studios",
        { method: editing ? "PATCH" : "POST", body: formData }
      );
      const result = await response.json();
      if (!response.ok) {
        const message = result.error || (editing ? "Could not update studio" : "Could not register studio");
        setError(result.diagnosticCode ? `${message} (${result.diagnosticCode})` : message);
        return;
      }
      if (editing) {
        // Sync state from server response so displayed values are accurate
        if (result.studio) {
          setStudio((s) => ({
            ...s,
            ...result.studio,
            addresses: result.studio.addresses?.length
              ? result.studio.addresses
              : [""],
          }));
          setSavedDeactivateAt(result.studio.deactivateAt ?? null);
        }
        setSuccessMessage("Studio updated successfully.");
        setTimeout(() => setSuccessMessage(""), 4000);
      } else {
        router.push("/owner");
        router.refresh();
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not save studio");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    const bone = "skeleton-shimmer rounded bg-surface-secondary";
    return (
      <main
        className="mx-auto w-full max-w-2xl space-y-6"
        role="status"
        aria-label="Loading studio"
      >
        {/* Back link + title */}
        <OwnerPageHeader className="space-y-1">
          <div aria-hidden="true" className={`${bone} h-3 w-24`} />
          <div aria-hidden="true" className={`${bone} h-8 w-48`} />
          <div aria-hidden="true" className={`${bone} h-4 w-72 max-w-full`} />
        </OwnerPageHeader>

        {/* Studio identity card */}
        <div className="rounded-xl border bg-surface p-5 space-y-4">
          <div aria-hidden="true" className={`${bone} h-5 w-36`} />
          {/* Name + Domain row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <div aria-hidden="true" className={`${bone} h-3 w-20`} />
              <div aria-hidden="true" className={`${bone} h-10 w-full rounded-lg`} />
            </div>
            <div className="space-y-1.5">
              <div aria-hidden="true" className={`${bone} h-3 w-16`} />
              <div aria-hidden="true" className={`${bone} h-10 w-full rounded-lg`} />
            </div>
          </div>
          {/* Active checkbox */}
          <div aria-hidden="true" className={`${bone} h-12 w-full rounded-lg`} />
          {/* Date field */}
          <div className="space-y-1.5">
            <div aria-hidden="true" className={`${bone} h-3 w-28`} />
            <div aria-hidden="true" className={`${bone} h-10 w-full rounded-lg`} />
          </div>
          {/* Notes */}
          <div className="space-y-1.5">
            <div aria-hidden="true" className={`${bone} h-3 w-24`} />
            <div aria-hidden="true" className={`${bone} h-24 w-full rounded-lg`} />
          </div>
        </div>

        {/* Branding card */}
        <div className="rounded-xl border bg-surface p-5 space-y-4">
          <div aria-hidden="true" className={`${bone} h-5 w-24`} />
          {/* Logo picker */}
          <div className="flex items-center gap-4 rounded-xl border bg-surface-secondary/30 p-4">
            <div aria-hidden="true" className={`${bone} h-20 w-20 shrink-0 rounded-lg`} />
            <div className="flex-1 space-y-2">
              <div aria-hidden="true" className={`${bone} h-4 w-32`} />
              <div aria-hidden="true" className={`${bone} h-7 w-24 rounded`} />
            </div>
          </div>
          {/* Favicon picker */}
          <div className="flex items-center gap-4 rounded-xl border bg-surface-secondary/30 p-4">
            <div aria-hidden="true" className={`${bone} h-16 w-16 shrink-0 rounded-lg`} />
            <div className="flex-1 space-y-2">
              <div aria-hidden="true" className={`${bone} h-4 w-28`} />
              <div aria-hidden="true" className={`${bone} h-7 w-24 rounded`} />
            </div>
          </div>
        </div>

        {/* Submit button */}
        <div className="flex justify-end">
          <div aria-hidden="true" className={`${bone} h-10 w-32 rounded-lg`} />
        </div>

        <span className="sr-only">Loading studio…</span>
      </main>
    );
  }

  /* favicon preview src resolution */
  const faviconDisplaySrc =
    faviconPreview ||
    (useLogoAsFavicon
      ? logoPreview || studio.logoUrl || null
      : studio.faviconUrl || logoPreview || studio.logoUrl || null);

  return (
    <main className="mx-auto w-full max-w-2xl space-y-6">
      {/* Header */}
      <OwnerPageHeader className="space-y-1">
        <Link href="/owner" className="text-xs text-muted hover:underline">
          ← Back to studios
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">
          {editing ? "Edit studio" : "Register studio"}
        </h1>
        <p className="text-sm text-muted">
          {editing
            ? "Update the studio's details, branding, and credentials."
            : "Fill in the details to register a new studio."}
        </p>
      </OwnerPageHeader>

      {/* <OwnerSessionExpiryWarning /> */}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* ── Studio Identity ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="h-4 w-4 text-muted" />
              Studio identity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Name + Domain side by side */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="name" className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted">
                  <Building2 className="h-3 w-3" /> Studio name
                </Label>
                <Input
                  id="name"
                  name="name"
                  maxLength={120}
                  required
                  placeholder="e.g. Urumi by Mounika"
                  value={studio.name}
                  onChange={(e) => setStudio((s) => ({ ...s, name: e.target.value }))}
                  className="h-10"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="domain" className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted">
                  <Globe className="h-3 w-3" /> Domain
                </Label>
                <Input
                  id="domain"
                  name="domain"
                  placeholder="studio.example.com"
                  required
                  value={studio.domain}
                  onChange={(e) => setStudio((s) => ({ ...s, domain: e.target.value }))}
                  className="h-10"
                />
              </div>
            </div>

            {editing && (
              <>
                <Checkbox
                  className="flex cursor-pointer items-center gap-2 rounded-lg border bg-surface-secondary/30 px-4 py-3 text-sm transition-colors hover:bg-surface-secondary/50"
                    checked={studio.active}
                    onCheckedChange={(checked) => setStudio((s) => ({ ...s, active: checked }))}
                >
                  <span className="font-medium">Studio is active</span>
                  <span className="ml-auto text-xs text-muted">
                    {studio.active ? "Visible to users" : "Hidden from users"}
                  </span>
                </Checkbox>

              </>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="deactivateAt" className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted">
                <CalendarClock className="h-3 w-3" /> Auto-deactivate on
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="deactivateAt"
                  type="date"
                  className="h-10 flex-1"
                  value={
                    studio.deactivateAt
                      ? formatLocalDateInput(new Date(studio.deactivateAt))
                      : ""
                  }
                  min={(() => {
                    const tomorrow = new Date();
                    tomorrow.setDate(tomorrow.getDate() + 1);
                    return formatLocalDateInput(tomorrow);
                  })()}
                  onChange={(e) =>
                    setStudio((s) => ({
                      ...s,
                      deactivateAt: e.target.value
                        ? getLocalDateTime(e.target.value).toISOString()
                        : null,
                    }))
                  }
                />
                {studio.deactivateAt && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-10 px-3 text-muted"
                    onClick={() => setStudio((s) => ({ ...s, deactivateAt: null }))}
                    title="Clear scheduled date"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted">
                {studio.deactivateAt
                  ? `Will automatically deactivate at 12:00 AM on ${new Date(studio.deactivateAt).toLocaleDateString()}`
                  : "Leave blank to keep the studio active indefinitely"}
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notes" className="text-xs font-medium uppercase tracking-wide text-muted">
                Internal notes
              </Label>
              <Textarea
                id="notes"
                name="notes"
                maxLength={5000}
                rows={4}
                placeholder="Trial expiry, client contact, payment reminders…"
                value={studio.notes}
                onChange={(e) => setStudio((s) => ({ ...s, notes: e.target.value }))}
                className="w-full"
              />
              <p className="text-xs text-muted">Visible only in the owner panel.</p>
            </div>
          </CardContent>
        </Card>

        {/* ── Contact ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Phone className="h-4 w-4 text-muted" />
              Contact details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="rounded-lg bg-surface-secondary/40 px-3 py-2 text-xs text-muted">
              Shown on the customer portal page. Leave blank to hide a button.
            </p>
            {/* WhatsApp + Phone */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="whatsapp" className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted">
                  <MessageCircle className="h-3 w-3" /> WhatsApp number
                </Label>
                <Input
                  id="whatsapp"
                  placeholder="e.g. 919876543210"
                  value={studio.whatsapp ?? ""}
                  onChange={(e) => setStudio((s) => ({ ...s, whatsapp: e.target.value.trim() || null }))}
                  className="h-10"
                />
                <p className="text-xs text-muted">Country code + number, no spaces or +</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone" className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted">
                  <Phone className="h-3 w-3" /> Phone number
                </Label>
                <Input
                  id="phone"
                  placeholder="e.g. +91 98765 43210"
                  value={studio.phone ?? ""}
                  onChange={(e) => setStudio((s) => ({ ...s, phone: e.target.value.trim() || null }))}
                  className="h-10"
                />
              </div>
            </div>
            {/* Email + Instagram */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted">
                  <Mail className="h-3 w-3" /> Email address
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="e.g. hello@studio.com"
                  value={studio.email ?? ""}
                  onChange={(e) => setStudio((s) => ({ ...s, email: e.target.value.trim() || null }))}
                  className="h-10"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="instagramHandle" className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted">
                  <Instagram className="h-3 w-3" /> Instagram username
                </Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">@</span>
                  <Input
                    id="instagramHandle"
                    placeholder="yourhandle"
                    value={studio.instagramHandle ?? ""}
                    onChange={(e) =>
                      setStudio((s) => ({
                        ...s,
                        instagramHandle: e.target.value.replace(/^@/, "").trim() || null,
                      }))
                    }
                    className="h-10 pl-7"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Studio addresses ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <MapPin className="h-4 w-4 text-muted" />
              Studio addresses
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-muted">
              Add one or more studio locations. These addresses are shown to
              customers on the portal.
            </p>
            <div className="space-y-4">
              {studio.addresses.map((address, index) => (
                <div
                  key={index}
                  className="space-y-2 rounded-lg border p-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <Label
                      htmlFor={`studio-address-${index}`}
                      className="text-xs font-medium uppercase tracking-wide text-muted"
                    >
                      Address {index + 1}
                    </Label>
                    {studio.addresses.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={saving}
                        aria-label={`Remove address ${index + 1}`}
                        onClick={() =>
                          setStudio((current) => ({
                            ...current,
                            addresses: current.addresses.filter(
                              (_, addressIndex) => addressIndex !== index,
                            ),
                          }))
                        }
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  <Textarea
                    id={`studio-address-${index}`}
                    maxLength={500}
                    rows={3}
                    placeholder="Street, city, state, postal code"
                    value={address}
                    disabled={saving}
                    onChange={(event) =>
                      setStudio((current) => ({
                        ...current,
                        addresses: current.addresses.map((value, addressIndex) =>
                          addressIndex === index ? event.target.value : value,
                        ),
                      }))
                    }
                  />
                </div>
              ))}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saving}
              onClick={() =>
                setStudio((current) => ({
                  ...current,
                  addresses: [...current.addresses, ""],
                }))
              }
            >
              Add another address
            </Button>
          </CardContent>
        </Card>

        {/* ── Branding ── */}
        <Card>          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <ImageIcon className="h-4 w-4 text-muted" />
              Branding
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Hidden file inputs */}
            <input
              ref={logoInputRef}
              type="file"
              className="hidden"
              accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
              disabled={saving}
              onChange={async (e) => {
                const file = e.currentTarget.files?.[0];
                if (!file) return;
                const err = getImageUploadError(file);
                if (err) { setLogoFile(null); setLogoError(err); e.currentTarget.value = ""; return; }
                setLogoError("");
                // Compress in browser: resize to 512px max, encode as WebP — mirrors what sharp used to do
                const compressed = await compressImageForUpload(file, {
                  maxDimension: 512,
                  mimeType: "image/webp",
                  quality: 0.82,
                  outputFileName: file.name.replace(/\.[^.]+$/, ".webp"),
                });
                setLogoFile(compressed);
              }}
            />
            <input
              ref={faviconInputRef}
              type="file"
              className="hidden"
              accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
              disabled={saving}
              onChange={async (e) => {
                const file = e.currentTarget.files?.[0];
                if (!file) return;
                const err = getImageUploadError(file);
                if (err) { setFaviconFile(null); setFaviconError(err); e.currentTarget.value = ""; return; }
                setFaviconError("");
                // Compress in browser: resize to 64px max, encode as PNG — mirrors what sharp used to do
                const compressed = await compressImageForUpload(file, {
                  maxDimension: 64,
                  mimeType: "image/png",
                  quality: 1,
                  outputFileName: file.name.replace(/\.[^.]+$/, ".png"),
                });
                setFaviconFile(compressed);
                setUseLogoAsFavicon(false);
              }}
            />

            {/* Logo + Favicon side by side */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <ImagePickerBox
                label="Logo image"
                previewSrc={logoPreview || studio.logoUrl || null}
                previewAlt={logoFile ? "New logo preview" : "Current studio logo"}
                fileName={logoFile?.name}
                fileSize={logoFile?.size}
                hint="PNG, JPEG or WebP · max 4 MB · resized to 512px & compressed"
                error={logoError}
                disabled={saving}
                onChoose={() => logoInputRef.current?.click()}
                onRemove={
                  logoFile
                    ? () => { setLogoFile(null); setLogoError(""); if (logoInputRef.current) logoInputRef.current.value = ""; }
                    : undefined
                }
                size="lg"
              />
              <ImagePickerBox
                label="Favicon image"
                badge="optional"
                previewSrc={faviconDisplaySrc}
                previewAlt={faviconFile ? "New favicon preview" : "Favicon preview"}
                fileName={faviconFile?.name}
                fileSize={faviconFile?.size}
                hint={editing ? "Resized to 64px · leave unchanged to keep saved" : "Resized to 64px · uses logo if not set"}
                error={faviconError}
                disabled={saving}
                onChoose={() => faviconInputRef.current?.click()}
                onRemove={
                  faviconFile
                    ? () => { setFaviconFile(null); setFaviconError(""); setUseLogoAsFavicon(false); if (faviconInputRef.current) faviconInputRef.current.value = ""; }
                    : undefined
                }
                size="sm"
              />
            </div>

            {editing && studio.faviconUrl && (
              <Checkbox
                className="flex cursor-pointer items-center gap-2 rounded-lg border bg-surface-secondary/30 px-4 py-3 text-sm transition-colors hover:bg-surface-secondary/50"
                  checked={useLogoAsFavicon}
                  disabled={saving}
                  onCheckedChange={(checked) => {
                    setUseLogoAsFavicon(checked);
                    if (checked) { setFaviconFile(null); setFaviconError(""); if (faviconInputRef.current) faviconInputRef.current.value = ""; }
                  }}
              >
                <span className="font-medium">Use logo as favicon</span>
                <span className="ml-auto text-xs text-muted">Replaces the saved favicon</span>
              </Checkbox>
            )}
          </CardContent>
        </Card>

        {/* ── Credentials ── */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Database className="h-4 w-4 text-muted" />
              Credentials
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
              Credentials are encrypted before storage and are never shown after saving.
            </p>
            {!editing && (
              <p className="rounded-lg bg-surface-secondary px-3 py-2 text-xs text-muted">
                Create an empty PostgreSQL database with your database provider first. Studio
                registration creates the app schema automatically and will not use a database
                that already contains tables or data.
              </p>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="databaseUrl" className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted">
                <Database className="h-3 w-3" /> PostgreSQL URL
              </Label>
              <Input
                id="databaseUrl"
                name="databaseUrl"
                type="password"
                autoComplete="new-password"
                placeholder={editing ? "Leave blank to keep the current URL" : "postgresql://user:pass@host/db"}
                required={!editing}
                className="h-10 font-mono text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cloudinaryUrl" className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted">
                <Cloud className="h-3 w-3" /> Cloudinary URL
              </Label>
              <Input
                id="cloudinaryUrl"
                name="cloudinaryUrl"
                type="password"
                autoComplete="new-password"
                placeholder={editing ? "Leave blank to keep the current URL" : "cloudinary://key:secret@cloud-name"}
                required={!editing}
                className="h-10 font-mono text-sm"
              />
            </div>
          </CardContent>
        </Card>

        {/* ── Status messages ── */}
        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {successMessage && (
          <div className="flex items-center gap-2.5 rounded-xl border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-800 dark:bg-green-950/40 dark:text-green-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* ── Actions ── */}
        <div className="flex gap-2">
          <Button type="submit" disabled={saving} className="min-w-[130px]">
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {editing ? "Saving…" : "Setting up…"}
              </>
            ) : editing ? (
              "Save changes"
            ) : (
              "Register studio"
            )}
          </Button>
          <Button asChild type="button" variant="outline">
            <Link href="/owner">Cancel</Link>
          </Button>
        </div>
      </form>
    </main>
  );
}
