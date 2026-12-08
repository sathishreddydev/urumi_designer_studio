"use client";

import { Scissors, Shirt, Ruler, Star, Mail, Phone, MessageCircle, Instagram, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LinkifiedAddress } from "@/components/portal/shared/linkified-address";

interface Studio {
  name: string;
  logoUrl: string;
  whatsapp: string | null;
  phone: string | null;
  email: string | null;
  instagramHandle: string | null;
  addresses: string[];
}

const features = [
  {
    icon: Shirt,
    title: "Track your orders",
    description:
      "See every outfit's status in real time — from measurement to final delivery.",
  },
  {
    icon: Ruler,
    title: "Your measurements, always handy",
    description:
      "Access your body measurements and garment details whenever you need them.",
  },
  {
    icon: Star,
    title: "Approve designs before stitching",
    description:
      "Review pattern and maggam references and give your approval before work begins.",
  },
];

const steps = [
  {
    step: "1",
    title: "Place your order",
    body: (name: string) => `Visit ${name} and place your custom outfit order.`,
  },
  {
    step: "2",
    title: "Receive your link",
    body: () => "The studio shares a unique portal link with you via WhatsApp or message.",
  },
  {
    step: "3",
    title: "Track & approve",
    body: () => "Open the link anytime to check status, view references, and approve designs.",
  },
];

export function PortalLandingPage({ studio }: { studio: Studio | null }) {
  const studioName = studio?.name ?? "the studio";
  const hasAnyContact = studio && (studio.whatsapp || studio.phone || studio.email || studio.instagramHandle);

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white font-sans text-foreground dark:from-purple-950/40 dark:to-background">

      {/* ── Sticky top bar ── */}
      <header className="sticky top-0 z-10 border-b border-purple-600 bg-gradient-to-r from-purple-700 to-purple-950">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: logo + name */}
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white/15">
              {studio?.logoUrl ? (
                <img src={studio.logoUrl} alt={studioName} className="h-full w-full object-contain" />
              ) : (
                <Scissors className="h-4 w-4 text-white" />
              )}
            </div>
            <span className="truncate text-sm font-bold text-white">{studioName}</span>
          </div>

          {/* Right: tagline pill */}
          <div className="hidden shrink-0 items-center gap-2 sm:flex">
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-purple-100">
              ✦ Custom outfits. Timeless stories.
            </span>
          </div>
        </div>
      </header>

      {/* ── Page body ── */}
      <div className="mx-auto max-w-5xl space-y-5 px-4 py-8 sm:px-6 sm:py-12">

        {/* ── Hero card ── */}
        <Card className="overflow-hidden rounded-2xl shadow-sm">
          <CardContent className="p-0">
            <div className="flex items-center gap-4 px-5 py-4 sm:gap-5 sm:px-6 sm:py-5">
              {/* Logo */}
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-purple-600 to-purple-800 shadow-md shadow-purple-500/20 sm:h-14 sm:w-14">
                {studio?.logoUrl ? (
                  <img src={studio.logoUrl} alt={studioName} className="h-full w-full object-contain" />
                ) : (
                  <Scissors className="h-6 w-6 text-white sm:h-7 sm:w-7" />
                )}
              </div>

              {/* Text + badge */}
              <div className="min-w-0 flex-1 space-y-1.5">
                <h1 className="text-lg font-extrabold tracking-tight sm:text-xl">
                  Welcome to{" "}
                  <span className="text-purple-700 dark:text-purple-400">{studioName}</span>
                </h1>
                <p className="text-xs text-muted sm:text-sm">
                  Track orders, view measurements, and approve designs — all in one place.
                </p>
                <Badge className="gap-1 rounded-full border-purple-200 bg-purple-50 px-2.5 py-1 text-[11px] font-medium text-purple-700 dark:border-purple-800 dark:bg-purple-900/30 dark:text-purple-300">
                  <Scissors className="h-3 w-3 shrink-0" />
                  Portal link shared by the studio after placing an order
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Features card ── */}
        <Card className="rounded-2xl shadow-sm">
          <CardHeader className="p-0">
            <div className="px-5 pb-2 pt-5">
              <CardTitle className="text-base font-bold">What you can do</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="grid gap-4 px-5 pb-5 sm:grid-cols-3">
              {features.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="rounded-xl border border-purple-100 bg-purple-50/50 p-4 dark:border-purple-900/40 dark:bg-purple-950/20"
                >
                  <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-900/40">
                    <Icon className="h-4 w-4 text-purple-700 dark:text-purple-300" />
                  </div>
                  <p className="mb-1 text-sm font-semibold">{title}</p>
                  <p className="text-xs leading-relaxed text-muted">{description}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* ── How it works card ── */}
        <Card className="rounded-2xl shadow-sm">
          <CardHeader className="p-0">
            <div className="px-5 pb-2 pt-5">
              <CardTitle className="text-base font-bold">How your portal works</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <ol className="grid gap-5 px-5 pb-5 sm:grid-cols-3">
              {steps.map(({ step, title, body }) => (
                <li key={step} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-purple-700 text-sm font-bold text-white">
                    {step}
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">
                      {body(studioName)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        {/* ── Contact card ── */}
        <Card className="rounded-2xl shadow-sm">
          <CardHeader className="p-0">
            <div className="px-5 pb-2 pt-5">
              <CardTitle className="text-base font-bold">Get in touch</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="px-5 pb-5">
              <p className="mb-5 text-sm text-muted">
                Ready to place an order or have a question? Reach out to{" "}
                <span className="font-medium text-foreground">{studioName}</span> directly.
              </p>
              {hasAnyContact ? (
                <div className="flex flex-wrap gap-3">
                  {studio?.whatsapp && (
                    <Button
                      asChild
                      size="sm"
                      className="gap-2 rounded-full bg-green-600 px-5 text-white hover:bg-green-700"
                    >
                      <a
                        href={`https://wa.me/${studio.whatsapp}?text=Hi%20${encodeURIComponent(studioName)}%2C%20I'd%20like%20to%20place%20an%20order`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageCircle className="h-4 w-4" />
                        WhatsApp
                      </a>
                    </Button>
                  )}
                  {studio?.phone && (
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="gap-2 rounded-full border-purple-200 text-purple-700 hover:bg-purple-50 dark:border-purple-800 dark:text-purple-300 dark:hover:bg-purple-900/30"
                    >
                      <a href={`tel:${studio.phone}`}>
                        <Phone className="h-4 w-4" />
                        Call us
                      </a>
                    </Button>
                  )}
                  {studio?.email && (
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="gap-2 rounded-full border-purple-200 text-purple-700 hover:bg-purple-50 dark:border-purple-800 dark:text-purple-300 dark:hover:bg-purple-900/30"
                    >
                      <a href={`mailto:${studio.email}`}>
                        <Mail className="h-4 w-4" />
                        Email us
                      </a>
                    </Button>
                  )}
                  {studio?.instagramHandle && (
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="gap-2 rounded-full border-pink-200 text-pink-700 hover:bg-pink-50 dark:border-pink-800 dark:text-pink-300 dark:hover:bg-pink-900/30"
                    >
                      <a
                        href={`https://instagram.com/${studio.instagramHandle}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Instagram className="h-4 w-4" />
                        Instagram
                      </a>
                    </Button>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted">
                  Visit the studio in person or ask them to share their contact details with you.
                </p>
              )}
              {studio?.addresses?.length ? (
                <div className="mt-5 space-y-3 border-t pt-4">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <MapPin className="h-4 w-4 text-purple-700 dark:text-purple-300" />
                    Studio locations
                  </h3>
                  <ul className="grid max-w-2xl gap-2 sm:grid-cols-2">
                    {studio.addresses.map((address, index) => (
                      <li
                        key={`${address}-${index}`}
                        className="whitespace-pre-line rounded-lg border bg-surface-secondary/20 px-3 py-2 text-sm"
                      >
                        <LinkifiedAddress address={address} />
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </CardContent>
        </Card>

        {/* ── Footer ── */}
        <p className="pb-4 text-center text-xs text-muted">
          © {new Date().getFullYear()} {studioName} · Custom outfits. Timeless stories.
          <br />
          <span className="text-muted/60">Powered by Urumi Designer Studio</span>
        </p>

      </div>
    </div>
  );
}
