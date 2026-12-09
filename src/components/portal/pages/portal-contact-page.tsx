"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  CreditCard,
  Copy,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Palette,
  Phone,
  Ruler,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { usePortalContext } from "@/components/portal/portal-context";
import { toast } from "@/hooks/use-toast";

const CONTACT_TOPICS = [
  {
    id: "order",
    title: "Order progress & delivery",
    description: "Timeline updates & dispatch",
    icon: Package,
  },
  {
    id: "design",
    title: "Design references & approvals",
    description: "Embroidery, fabric & swatches",
    icon: Palette,
  },
  {
    id: "measurements",
    title: "Measurements & fit",
    description: "Alterations & trial bookings",
    icon: Ruler,
  },
  {
    id: "payments",
    title: "Payments & invoices",
    description: "Receipts, balance & billing",
    icon: CreditCard,
  },
] as const;

export function PortalContactPage() {
  const { data } = usePortalContext();
  const studio = data?.studio;
  const orders = Array.isArray(data?.orders) ? data.orders : [];
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(
    orders[0]?.id ?? null,
  );
  const [selectedTopicId, setSelectedTopicId] = useState<string>("order");
  const studioAddresses = Array.isArray(studio?.addresses)
    ? studio.addresses.filter((address: string) => address.trim())
    : [];
  const [copiedContact, setCopiedContact] = useState<string | null>(null);
  const studioName = studio?.name ?? "the studio";
  const whatsappNumber = studio?.whatsapp?.replace(/\D/g, "") ?? "";
  const selectedOrder = orders.find(
    (order: { id: string }) => order.id === selectedOrderId,
  );
  const selectedOutfit = selectedOrder?.outfits?.[0];
  const selectedTopic =
    CONTACT_TOPICS.find((topic) => topic.id === selectedTopicId) ??
    CONTACT_TOPICS[0];
  const whatsappMessage = selectedOrder
    ? `Hi ${studioName}! Reaching out regarding #${selectedOrder.orderNumber}${selectedOutfit?.name ? ` (${selectedOutfit.name})` : ""}. Topic: ${selectedTopic.title}.`
    : `Hi ${studioName}! I have a question. Topic: ${selectedTopic.title}.`;
  const whatsappHref = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`;
  const instagramHandle = studio?.instagramHandle?.replace(/^@/, "");
  const hasWhatsapp = Boolean(whatsappNumber);
  const hasContact = studio?.phone || studio?.email || instagramHandle;
  const phoneCopied = copiedContact === "phone";
  const emailCopied = copiedContact === "email";
  const instagramCopied = copiedContact === "instagram";

  const copyContact = async (key: string, label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedContact(key);
      toast({ title: `${label} copied` });
      window.setTimeout(() => setCopiedContact(null), 1800);
    } catch {
      toast({
        title: "Couldn't copy contact",
        description: "Please select and copy it manually.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {hasWhatsapp && (
        <>
          <Card className="rounded-2xl shadow-sm">
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div>
                <CardTitle>
                  Attach order context{" "}
                  <span className="font-normal text-muted">(Optional)</span>
                </CardTitle>
                <p className="mt-1 text-xs text-muted">
                  Tap an order to include it in your WhatsApp message.
                </p>
              </div>
              <Button
                variant="secondary"
                size="xs"
                disabled={!selectedOrder}
                onClick={() =>
                  selectedOrder &&
                  copyContact(
                    "order-id",
                    "Order ID",
                    `#${selectedOrder.orderNumber}`,
                  )
                }
              >
                {copiedContact === "order-id" ? (
                  <Check className="mr-1.5 h-4 w-4 text-emerald-600" />
                ) : (
                  <Copy className="mr-1.5 h-4 w-4" />
                )}
                {copiedContact === "order-id" ? "Copied" : "Copy ID"}
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {orders.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {orders.map(
                    (order: {
                      id: string;
                      orderNumber: string;
                      outfits?: { name?: string }[];
                    }) => {
                      const isSelected = order.id === selectedOrderId;
                      const outfitName = order.outfits?.[0]?.name;

                      return (
                        <button
                          key={order.id}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() =>
                            setSelectedOrderId(isSelected ? null : order.id)
                          }
                          className={`inline-flex max-w-full items-center gap-2 rounded-xl border px-3 py-2 text-xs transition-colors ${
                            isSelected
                              ? "border-purple-700 bg-purple-700 text-white"
                              : "border-border bg-surface hover:bg-surface-secondary/50"
                          }`}
                        >
                          <span className="font-semibold">
                            #{order.orderNumber}
                          </span>
                          {outfitName && (
                            <span
                              className={`max-w-40 truncate rounded-lg px-2 py-1 text-xs ${
                                isSelected
                                  ? "bg-white/15 text-white"
                                  : "bg-surface-secondary text-muted"
                              }`}
                            >
                              {outfitName}
                            </span>
                          )}
                        </button>
                      );
                    },
                  )}
                </div>
              ) : (
                <p className="rounded-xl border bg-surface-secondary/20 px-3 py-2 text-xs text-muted">
                  No orders are available to attach.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-2xl shadow-sm">
            <CardHeader>
              <CardTitle>What can we help you with?</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {CONTACT_TOPICS.map((topic) => {
                const Icon = topic.icon;
                const isSelected = topic.id === selectedTopicId;

                return (
                  <button
                    key={topic.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedTopicId(topic.id)}
                    className={`flex min-w-0 items-center gap-3 rounded-2xl border p-3 text-left transition-colors sm:p-4 ${
                      isSelected
                        ? "border-purple-500 bg-purple-50 ring-1 ring-purple-300"
                        : "border-border bg-surface hover:bg-surface-secondary/40"
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                        isSelected
                          ? "bg-purple-700 text-white"
                          : "bg-surface-secondary text-muted"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-semibold">
                        {topic.title}
                      </span>
                      <span className="mt-1 block truncate text-xs text-muted">
                        {topic.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          <Card className="rounded-2xl shadow-sm">
            <CardHeader>
              <CardTitle>Reach out directly</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                      <MessageCircle className="h-6 w-6" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-foreground">
                          Message on WhatsApp
                        </h3>
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          Fastest
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        {studio.whatsapp} · Instant order and photo sharing
                      </p>
                    </div>
                  </div>
                  <Button
                    asChild
                    className="h-11 shrink-0 bg-emerald-500 px-5 font-semibold text-white hover:bg-emerald-600"
                  >
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Start Chat <ArrowUpRight className="ml-1 h-4 w-4" />
                    </a>
                  </Button>
                </div>
                <div className="mt-4 rounded-xl border border-emerald-200 bg-white/80 px-4 py-3 text-xs">
                  <span className="font-semibold text-xs text-emerald-700">
                    Pre-filled:{" "}
                  </span>
                  <span className="italic text-xs text-muted">{whatsappMessage}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <Card className="rounded-2xl shadow-sm">
        <CardHeader>
          <CardTitle>Other ways to reach us</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {hasContact ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {studio?.phone && (
                <div className="flex min-w-0 items-center gap-3 rounded-2xl border bg-surface-secondary/10 p-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
                    <Phone className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-foreground">
                      Call Studio
                    </span>
                    <div className="flex min-w-0 items-center justify-between gap-1">
                      <a
                        href={`tel:${studio.phone}`}
                        className="min-w-0 break-words text-sm font-semibold text-foreground"
                      >
                        {studio.phone}
                      </a>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Copy studio phone number"
                        title="Copy phone number"
                        onClick={() =>
                          copyContact("phone", "Phone number", studio.phone)
                        }
                      >
                        {phoneCopied ? (
                          <Check className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <Copy className="h-4 w-4 text-muted" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
              {studio?.email && (
                <div className="flex min-w-0 items-center gap-3 rounded-2xl border bg-surface-secondary/10 p-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
                    <Mail className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-foreground">
                      Email Support
                    </span>
                    <div className="flex min-w-0 items-center justify-between gap-1">
                      <a
                        href={`mailto:${studio.email}`}
                        className="min-w-0 break-all text-sm font-semibold text-foreground"
                      >
                        {studio.email}
                      </a>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Copy studio email"
                        title="Copy email"
                        onClick={() =>
                          copyContact("email", "Email address", studio.email)
                        }
                      >
                        {emailCopied ? (
                          <Check className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <Copy className="h-4 w-4 text-muted" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
              {instagramHandle && (
                <div className="flex min-w-0 items-center gap-3 rounded-2xl border bg-surface-secondary/10 p-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-pink-100 text-pink-600">
                    <Instagram className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-foreground">
                      Instagram DM
                    </span>
                    <div className="flex min-w-0 items-center justify-between gap-1">
                      <a
                        href={`https://instagram.com/${instagramHandle}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-w-0 break-words text-sm font-semibold text-foreground"
                      >
                        @{instagramHandle}
                      </a>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Copy Instagram handle"
                        title="Copy Instagram handle"
                        onClick={() =>
                          copyContact(
                            "instagram",
                            "Instagram handle",
                            `@${instagramHandle}`,
                          )
                        }
                      >
                        {instagramCopied ? (
                          <Check className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <Copy className="h-4 w-4 text-muted" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="rounded-xl border bg-surface-secondary/30 p-4 text-xs text-muted">
              Please contact the studio directly for assistance or visit one of
              its locations below.
            </p>
          )}

          {studioAddresses.length > 0 && (
            <div className="space-y-3 border-t pt-4">
              <h3 className="flex items-center gap-2 text-xs font-semibold">
                <MapPin className="h-4 w-4 text-muted" />
                Studio locations
              </h3>
              <ul className="grid gap-4">
                {studioAddresses.map((address: string, index: number) => {
                  const addressParts = address
                    .replace(/https?:\/\/\S+/gi, "")
                    .split(/[\r\n,]+/)
                    .map((line) => line.trim())
                    .filter(Boolean);
                  const displayAddress = addressParts.join(", ");
                  const mapLink = address
                    .match(/https?:\/\/[^\s]+/i)?.[0]
                    .replace(/[.,;!?)]+$/, "");
                  const isGoogleMapsLink = mapLink
                    ? /^https?:\/\/(share\.google|maps\.app\.goo\.gl|maps\.google\.com|goo\.gl\/maps|(?:www\.)?google\.com\/maps)(\/|$)/i.test(
                        mapLink,
                      )
                    : false;
                  const copyKey = `address-${index}`;
                  const mapsUrl =
                    (isGoogleMapsLink && mapLink) ||
                    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(displayAddress)}`;

                  return (
                    <li key={`${address}-${index}`}>
                      <Card className="overflow-hidden rounded-2xl border shadow-sm">
                        <div
                          aria-hidden="true"
                          className="relative h-32 overflow-hidden bg-[#edf4ee]"
                        >
                          <svg
                            className="absolute inset-0 h-full w-full"
                            viewBox="0 0 600 180"
                            preserveAspectRatio="xMidYMid slice"
                          >
                            <path
                              d="M-30 128C78 128 90 37 214 48s145 107 260 65 104-50 160-40"
                              fill="none"
                              stroke="#d9e7da"
                              strokeWidth="34"
                            />
                            <path
                              d="M-30 128C78 128 90 37 214 48s145 107 260 65 104-50 160-40"
                              fill="none"
                              stroke="#fff"
                              strokeWidth="22"
                            />
                            <path
                              d="M93-20c30 48 45 85 32 131s-3 64 17 89M365-20c-10 48-5 72 26 97s44 61 39 103M520-20c-24 47-49 61-81 70"
                              fill="none"
                              stroke="#fff"
                              strokeWidth="10"
                            />
                            <path
                              d="M40 25h75M286 20h60M484 147h68M216 148h64"
                              stroke="#c6d9c8"
                              strokeLinecap="round"
                              strokeWidth="5"
                            />
                            <circle cx="92" cy="72" r="13" fill="#d9e8d9" />
                            <circle cx="470" cy="38" r="18" fill="#d9e8d9" />
                          </svg>
                          <span className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-purple-700 shadow-md">
                            <MapPin className="h-6 w-6" />
                          </span>
                          <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted shadow-sm">
                            Studio location
                          </span>
                        </div>
                        <CardContent className="space-y-4 p-4">
                          <div>
                            <h4 className="text-xs font-semibold">
                              Location {index + 1}
                            </h4>
                            <address className="mt-2 not-italic">
                              {addressParts.length > 1 ? (
                                <>
                                  <p className="text-xs font-medium text-foreground">
                                    {addressParts[0]}
                                  </p>
                                  <p className="mt-1 break-words text-xs text-muted">
                                    {addressParts.slice(1).join(", ")}
                                  </p>
                                </>
                              ) : (
                                <p className="break-words text-xs text-foreground">
                                  {displayAddress}
                                </p>
                              )}
                            </address>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                copyContact(
                                  copyKey,
                                  `Location ${index + 1} address`,
                                  displayAddress,
                                )
                              }
                            >
                              {copiedContact === copyKey ? (
                                <Check className="mr-1.5 h-4 w-4 text-emerald-600" />
                              ) : (
                                <Copy className="mr-1.5 h-4 w-4" />
                              )}
                              {copiedContact === copyKey ? "Copied" : "Copy"}
                            </Button>
                            <Button
                              asChild
                              size="sm"
                              className="bg-purple-700 text-white hover:bg-purple-800"
                            >
                              <a
                                href={mapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Open in Google Maps
                                <ArrowUpRight className="ml-1 h-4 w-4" />
                              </a>
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
