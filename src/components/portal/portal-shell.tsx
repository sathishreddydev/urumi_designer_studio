"use client";

import { useState } from "react";
import { useParams, usePathname } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ChevronLeft } from "lucide-react";
import { DashboardHeader } from "@/app/dashboard/dashboard-header";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import { usePortalData } from "@/components/portal/hooks/use-portal-data";
import { PortalSidebar } from "@/components/portal/layout/portal-sidebar";
import { PortalContextProvider } from "@/components/portal/portal-context";
import { usePortalTheme } from "@/components/portal/portal-theme-provider";
import { fmtPrice, outfitTotals } from "@/components/portal/shared/portal-utils";
import { PortalOrderHelpLink } from "@/components/portal/shared/portal-order-help-link";
import {
  MobileHeaderVisibilityContext,
  useMobileHeaderVisibility,
} from "@/components/mobile-header-visibility";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SearchInput } from "@/components/ui/searchInput";

/* ── Portal loading skeleton ───────────────────────────── */

type PortalRoute = "orders" | "measurements" | "contact" | "detail";

function PortalLoadingSkeleton({ route }: { route: PortalRoute }) {
  const bone = "skeleton-shimmer rounded bg-white/15";
  const lightBone = "skeleton-shimmer rounded bg-surface-secondary";

  return (
    <div
      className="flex h-dvh overflow-hidden"
      role="status"
      aria-label="Loading portal"
    >
      {/* ── Desktop sidebar skeleton ─────────────────── */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-purple-600 bg-gradient-to-b from-purple-700 to-purple-950 lg:flex">
        {/* Sidebar header */}
        <div className="flex h-16 items-center gap-3 border-b border-purple-600 px-6">
          <div aria-hidden="true" className={`${bone} h-9 w-9 shrink-0 rounded-lg`} />
          <div className="space-y-1.5">
            <div aria-hidden="true" className={`${bone} h-3.5 w-28`} />
            <div aria-hidden="true" className={`${bone} h-2.5 w-20`} />
          </div>
        </div>
        {/* Nav links */}
        <div className="flex-1 space-y-1 p-3">
          <div aria-hidden="true" className={`${bone} h-9 w-full rounded-lg`} />
          <div aria-hidden="true" className={`${bone} h-9 w-full rounded-lg opacity-60`} />
        </div>
        {/* Customer footer */}
        <div className="border-t border-purple-600 p-4">
          <div className="flex items-center gap-3">
            <div aria-hidden="true" className={`${bone} h-8 w-8 shrink-0 rounded-full`} />
            <div aria-hidden="true" className={`${bone} h-3.5 w-24`} />
          </div>
        </div>
      </aside>

      {/* ── Mobile top bar skeleton ───────────────────── */}
      <div className="fixed left-0 right-0 top-0 z-50 flex h-14 items-center gap-3 border-b border-purple-700 bg-purple-800 px-3 lg:hidden">
        <div aria-hidden="true" className={`${bone} h-8 w-8 shrink-0 rounded-lg`} />
        <div aria-hidden="true" className={`${bone} h-4 w-32`} />
      </div>

      {/* ── Main content area ─────────────────────────── */}
      <main className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
        <div aria-hidden="true" className="h-14 lg:hidden" />
        <div className="max-w-full space-y-3 px-3 pb-3 pt-4 sm:px-4 sm:pb-4 lg:px-6 lg:pb-6 xl:px-8 xl:pb-8">

          {/* DashboardHeader skeleton */}
          <div className="flex w-full items-center justify-between gap-3 py-2">
            <div className="space-y-1.5">
              <div aria-hidden="true" className={`${lightBone} h-6 w-32`} />
              <div aria-hidden="true" className={`${lightBone} h-3 w-24`} />
            </div>
            {route === "orders" && (
              <div aria-hidden="true" className={`${lightBone} hidden h-9 w-56 rounded-full sm:block`} />
            )}
            {route === "detail" && (
              <div aria-hidden="true" className={`${lightBone} h-5 w-20 rounded-full`} />
            )}
          </div>

          {/* Content skeleton based on route */}
          {route === "orders" && <OrdersContentSkeleton lightBone={lightBone} />}
          {route === "measurements" && <MeasurementsContentSkeleton lightBone={lightBone} />}
          {route === "contact" && <MeasurementsContentSkeleton lightBone={lightBone} />}
          {route === "detail" && <DetailContentSkeleton lightBone={lightBone} />}
        </div>
      </main>

      <span className="sr-only">Loading your portal…</span>
    </div>
  );
}

function OrdersContentSkeleton({ lightBone }: { lightBone: string }) {
  return (
    <div className="space-y-4">
      {[0, 1, 2].map((i) => (
        <div key={i} className="overflow-hidden rounded-xl border bg-surface shadow-sm">
          {/* Order header row */}
          <div className="flex items-center justify-between gap-4 border-b px-4 py-4 sm:px-5">
            <div className="flex items-center gap-3">
              <div aria-hidden="true" className={`${lightBone} h-8 w-8 shrink-0 rounded-lg`} />
              <div className="space-y-1.5">
                <div aria-hidden="true" className={`${lightBone} h-4 w-28`} />
                <div aria-hidden="true" className={`${lightBone} h-3 w-20`} />
              </div>
            </div>
            {/* Amount pills — hidden on mobile */}
            <div className="hidden items-center gap-4 sm:flex">
              <div className="space-y-1 text-right">
                <div aria-hidden="true" className={`${lightBone} h-2.5 w-16`} />
                <div aria-hidden="true" className={`${lightBone} h-4 w-20`} />
              </div>
              <div aria-hidden="true" className={`${lightBone} h-8 w-28 rounded-lg`} />
            </div>
          </div>

          {/* Mobile payment bar */}
          <div className="flex items-center justify-between border-b bg-surface-secondary/30 px-4 py-2.5 sm:hidden">
            <div aria-hidden="true" className={`${lightBone} h-3 w-20`} />
            <div aria-hidden="true" className={`${lightBone} h-3 w-24`} />
          </div>

          {/* Outfit rows */}
          {[0, 1].map((j) => (
            <div
              key={j}
              className="grid grid-cols-[56px_1fr_auto] items-center gap-3 border-b px-3 py-3 last:border-b-0 sm:grid-cols-[80px_1fr_auto] sm:gap-4 sm:px-5 sm:py-4"
            >
              <div aria-hidden="true" className={`${lightBone} aspect-square w-14 rounded-lg sm:w-20`} />
              <div className="space-y-1.5">
                <div aria-hidden="true" className={`${lightBone} h-4 w-36 max-w-full`} />
                <div className="flex items-center gap-2">
                  <div aria-hidden="true" className={`${lightBone} h-3 w-16`} />
                  <div aria-hidden="true" className={`${lightBone} h-4 w-20 rounded-full`} />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="hidden space-y-1 text-right sm:block">
                  <div aria-hidden="true" className={`${lightBone} h-2.5 w-10`} />
                  <div aria-hidden="true" className={`${lightBone} h-4 w-16`} />
                </div>
                <div aria-hidden="true" className={`${lightBone} h-4 w-4 rounded`} />
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function MeasurementsContentSkeleton({ lightBone }: { lightBone: string }) {
  return (
    <>
      {/* Desktop card wrapper */}
      <div className="hidden rounded-2xl border bg-surface p-6 shadow-sm lg:block">
        <div className="grid grid-cols-3 gap-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="rounded-lg border bg-surface p-3 space-y-1.5">
              <div aria-hidden="true" className={`${lightBone} h-2.5 w-16`} />
              <div aria-hidden="true" className={`${lightBone} h-4 w-12`} />
            </div>
          ))}
        </div>
      </div>
      {/* Mobile */}
      <div className="px-4 py-5 lg:hidden">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-lg border bg-surface p-3 space-y-1.5">
              <div aria-hidden="true" className={`${lightBone} h-2.5 w-16`} />
              <div aria-hidden="true" className={`${lightBone} h-4 w-12`} />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function DetailContentSkeleton({ lightBone }: { lightBone: string }) {
  return (
    <div className="mx-auto max-w-6xl pb-8">
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.8fr)]">
        {/* Left col: reference cards */}
        <div className="order-2 space-y-4 lg:order-1">
          {[0, 1].map((i) => (
            <div key={i} className="rounded-xl border bg-surface p-4 shadow-sm space-y-3">
              <div aria-hidden="true" className={`${lightBone} h-4 w-36`} />
              <div className="grid grid-cols-3 gap-2">
                {[0, 1, 2].map((j) => (
                  <div
                    key={j}
                    aria-hidden="true"
                    className={`${lightBone} aspect-square w-full rounded-lg`}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Right col: details + measurements */}
        <div className="order-1 space-y-4 lg:order-2">
          {/* Outfit details card */}
          <div className="rounded-xl border bg-surface p-4 shadow-sm space-y-3">
            <div aria-hidden="true" className={`${lightBone} h-4 w-28`} />
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div aria-hidden="true" className={`${lightBone} h-2.5 w-16`} />
                <div aria-hidden="true" className={`${lightBone} h-4 w-20`} />
              </div>
              <div className="space-y-1.5">
                <div aria-hidden="true" className={`${lightBone} h-2.5 w-20`} />
                <div aria-hidden="true" className={`${lightBone} h-4 w-20`} />
              </div>
            </div>
            <div className="rounded-lg border p-3 space-y-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center justify-between gap-4">
                  <div aria-hidden="true" className={`${lightBone} h-3 w-20`} />
                  <div aria-hidden="true" className={`${lightBone} h-3 w-16`} />
                </div>
              ))}
            </div>
          </div>

          {/* Garment measurements card */}
          <div className="rounded-xl border bg-surface p-4 shadow-sm space-y-3">
            <div aria-hidden="true" className={`${lightBone} h-4 w-40`} />
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex justify-between gap-2">
                  <div aria-hidden="true" className={`${lightBone} h-3 w-16`} />
                  <div aria-hidden="true" className={`${lightBone} h-3 w-8`} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PortalShell({ children }: { children: React.ReactNode }) {
  const { token } = useParams<{ token: string }>();
  const pathname = usePathname();
  const { data, loading, error } = usePortalData(token);
  const { theme } = usePortalTheme();
  const [searchQuery, setSearchQuery] = useState("");
  const { mobileHeaderVisible, scrollContainerRef } =
    useMobileHeaderVisibility(!loading);
  const isMeasurements = pathname.endsWith("/measurements");
  const isContact = pathname.endsWith("/contactUS");
  const isOutfitDetail = /\/orders\/[^/]+\/?$/.test(pathname);
  const activeView = isMeasurements
    ? "measurements"
    : isContact
      ? "contactUS"
      : "orders";
  const outfitId = isOutfitDetail
    ? pathname.split("/").filter(Boolean).pop()
    : undefined;
  const currentOrder = outfitId
    ? data?.orders?.find((order: any) =>
        order.outfits?.some((outfit: any) => outfit.id === outfitId),
      )
    : undefined;
  const currentOutfit = currentOrder?.outfits?.find(
    (outfit: any) => outfit.id === outfitId,
  );

  if (loading) {
    const route = isMeasurements
      ? "measurements"
      : isContact
        ? "contact"
        : isOutfitDetail
          ? "detail"
          : "orders";
    return <PortalLoadingSkeleton route={route} />;
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-secondary/30 p-4">
        <Card className="w-full max-w-md space-y-4 rounded-2xl p-7 text-center shadow-sm">
          <AlertCircle className="mx-auto h-12 w-12 text-danger" />
          <h3 className="text-lg font-semibold">Access Error</h3>
          <p className="text-sm text-muted">{error}</p>
          <p className="text-xs text-muted">
            Please contact {data?.studio?.name || "the studio"} to request a
            fresh portal link.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <MobileHeaderVisibilityContext.Provider value={mobileHeaderVisible}>
      <PortalContextProvider
        value={{ data, token, searchQuery, setSearchQuery }}
      >
        <div className="flex h-dvh overflow-hidden text-foreground">
          <PortalSidebar
            studioName={data.studio?.name ?? "Studio"}
            customerName={data.customer?.name ?? "Customer"}
            logoUrl={data.studio?.logoUrl}
            token={token}
            activeView={activeView}
            mobileHeaderVisible={mobileHeaderVisible}
          />
          <main
            ref={scrollContainerRef}
            className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden font-sans text-sm leading-5 scrollbar-hide"
          >
            <div aria-hidden="true" className="h-14 shrink-0 lg:hidden" />
            <div className="max-w-full space-y-3 px-3 pb-3 pt-4 sm:px-4 sm:pb-4 lg:px-6 lg:pb-6 xl:px-8 xl:pb-8">
            <DashboardHeader theme={theme}>
              {isOutfitDetail ? (
                <div className="flex w-full items-center gap-3">
                  <Button
                    asChild
                    size="icon"
                    variant="outline"
                    className="shrink-0"
                  >
                    <Link
                      href={`/portal/${token}/orders`}
                      aria-label="Back to orders"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </Link>
                  </Button>
                  <div className="min-w-0 flex-1">
                    <h1 className="truncate text-base font-bold tracking-tight sm:text-lg">
                      {currentOutfit?.name ?? "Outfit details"}
                    </h1>
                    <div className="flex flex-wrap items-center gap-2">
                      {currentOutfit?.type && (
                        <span className="text-xs text-muted">
                          {currentOutfit.type}
                        </span>
                      )}
                      {currentOutfit?.maggamRequired && (
                        <span className="text-xs text-muted">Maggam Work</span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {currentOutfit?.status && (
                      <OutfitStatusBadge
                        status={currentOutfit.status}
                        className="text-[10px]"
                      />
                    )}
                    {currentOutfit && outfitTotals(currentOutfit).total > 0 && (
                      <span className="text-sm font-bold tabular-nums sm:text-base">
                        {fmtPrice(outfitTotals(currentOutfit).total)}
                      </span>
                    )}
                  </div>
                  {currentOrder && currentOutfit && (
                    <PortalOrderHelpLink
                      orderNumber={currentOrder.orderNumber}
                      outfitName={currentOutfit.name}
                    />
                  )}
                </div>
              ) : (
                <div className="flex w-full items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h1 className="truncate text-lg font-bold tracking-tight sm:text-xl">
                      {isMeasurements
                        ? "Measurements"
                        : isContact
                          ? "Contact Us"
                          : "Orders"}
                    </h1>
                    {data.customer?.name && (
                      <p className="mt-1 truncate text-xs text-muted">
                        {data.customer.name}
                      </p>
                    )}
                  </div>
                  {activeView === "orders" && (
                    <div className="shrink-0 sm:w-full sm:max-w-md">
                      <SearchInput
                        placeholder="Search outfits..."
                        value={searchQuery}
                        onChange={setSearchQuery}
                        className="h-9"
                      />
                    </div>
                  )}
                </div>
              )}
            </DashboardHeader>
            {children}
            </div>
          </main>
        </div>
      </PortalContextProvider>
    </MobileHeaderVisibilityContext.Provider>
  );
}
