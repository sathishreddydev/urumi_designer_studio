"use client";

import { Instagram, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { usePortalContext } from "@/components/portal/portal-context";
import { LinkifiedAddress } from "@/components/portal/shared/linkified-address";

export function PortalContactPage() {
  const { data } = usePortalContext();
  const studio = data?.studio;
  const orders = Array.isArray(data?.orders) ? data.orders : [];
  const studioName = studio?.name ?? "the studio";
  const hasContact =
    studio?.whatsapp ||
    studio?.phone ||
    studio?.email ||
    studio?.instagramHandle;

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl shadow-sm">
        <CardHeader>
          <CardTitle>Get in touch</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="text-sm text-muted">
            Have a question about your order? Contact {studioName} using one of
            the options below.
          </p>

          {hasContact ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {studio.whatsapp && (
                <a
                  href={`https://wa.me/${studio.whatsapp}?text=Hi%20${encodeURIComponent(studioName)}%2C%20I%20have%20a%20question%20about%20my%20order`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-xl border p-4 transition-colors hover:bg-surface-secondary/50"
                >
                  <MessageCircle className="h-5 w-5 text-green-600" />
                  <span className="font-medium">Message on WhatsApp</span>
                </a>
              )}
              {studio.phone && (
                <a
                  href={`tel:${studio.phone}`}
                  className="flex items-center gap-3 rounded-xl border p-4 transition-colors hover:bg-surface-secondary/50"
                >
                  <Phone className="h-5 w-5 text-accent" />
                  <span className="font-medium">Call {studio.phone}</span>
                </a>
              )}
              {studio.email && (
                <a
                  href={`mailto:${studio.email}`}
                  className="flex items-center gap-3 rounded-xl border p-4 transition-colors hover:bg-surface-secondary/50"
                >
                  <Mail className="h-5 w-5 text-accent" />
                  <span className="break-all font-medium">{studio.email}</span>
                </a>
              )}
              {studio.instagramHandle && (
                <a
                  href={`https://instagram.com/${studio.instagramHandle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-xl border p-4 transition-colors hover:bg-surface-secondary/50"
                >
                  <Instagram className="h-5 w-5 text-pink-600" />
                  <span className="font-medium">
                    @{studio.instagramHandle.replace(/^@/, "")}
                  </span>
                </a>
              )}
            </div>
          ) : (
            <p className="rounded-xl border bg-surface-secondary/30 p-4 text-sm text-muted">
              Please contact the studio directly for assistance or visit one of
              its locations below.
            </p>
          )}
          {studio?.addresses?.length > 0 && (
            <div className="space-y-3 border-t pt-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <MapPin className="h-4 w-4 text-muted" />
                Studio locations
              </h3>
              <ul className="grid max-w-2xl gap-2 sm:grid-cols-2">
                {studio.addresses.map((address: string, index: number) => (
                  <li
                    key={`${address}-${index}`}
                    className="whitespace-pre-line rounded-lg border bg-surface-secondary/20 px-3 py-2 text-sm"
                  >
                    <LinkifiedAddress address={address} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-2xl shadow-sm">
        <CardHeader>
          <CardTitle>How we can help</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="text-sm text-muted">
            Reach out with questions about any part of your custom outfit
            journey, including:
          </p>
          <ul className="grid gap-3 text-sm sm:grid-cols-2">
            {[
              "Order progress and delivery",
              "Design references and approvals",
              "Measurements and fit",
              "Payments and invoices",
            ].map((topic) => (
              <li
                key={topic}
                className="rounded-xl border bg-surface-secondary/20 p-4 font-medium"
              >
                {topic}
              </li>
            ))}
          </ul>

          {orders.length > 0 && (
            <div className="border-t pt-4">
              <h3 className="text-sm font-semibold">For a quicker reply</h3>
              <p className="mt-1 text-sm text-muted">
                Mention the order number and outfit name when you contact the
                studio so they can find the right details.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {orders.map((order: { id: string; orderNumber: string }) => (
                  <span
                    key={order.id}
                    className="rounded-full bg-surface-secondary px-3 py-1 text-xs font-medium"
                  >
                    Order #{order.orderNumber}
                  </span>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
