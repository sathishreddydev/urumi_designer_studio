"use client";

import { CircleHelp } from "lucide-react";
import { usePortalContext } from "@/components/portal/portal-context";

export function PortalOrderHelpLink({
  orderNumber,
  outfitName,
}: {
  orderNumber: string | number;
  outfitName?: string;
}) {
  const { data } = usePortalContext();
  const studio = data?.studio;
  const phoneNumber = (studio?.whatsapp || studio?.phone || "").replace(
    /\D/g,
    "",
  );
  const orderLabel = `#${orderNumber}`;

  if (!phoneNumber) {
    return (
      <span
        title="Studio WhatsApp contact is unavailable"
        aria-label={`WhatsApp help is unavailable for order ${orderLabel}`}
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted/50"
      >
        <CircleHelp className="h-5 w-5" />
      </span>
    );
  }

  const studioName = studio?.name ?? "the studio";
  const itemContext = outfitName
    ? ` about ${outfitName} in order ${orderLabel}`
    : ` about order ${orderLabel}`;
  const message = `Hi ${studioName}, I have a question${itemContext}. Could you please help me?`;
  const href = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
  const helpLabel = outfitName
    ? `Ask about ${outfitName} in order ${orderLabel} on WhatsApp`
    : `Ask about order ${orderLabel} on WhatsApp`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={helpLabel}
      aria-label={helpLabel}
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <CircleHelp className="h-5 w-5" />
    </a>
  );
}
