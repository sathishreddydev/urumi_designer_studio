"use client";

import { useState } from "react";
import { useParams, usePathname } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ChevronLeft, Scissors } from "lucide-react";
import { DashboardHeader } from "@/app/dashboard/dashboard-header";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import { usePortalData } from "@/components/portal/hooks/use-portal-data";
import { PortalSidebar } from "@/components/portal/layout/portal-sidebar";
import { PortalContextProvider } from "@/components/portal/portal-context";
import { usePortalTheme } from "@/components/portal/portal-theme-provider";
import { fmtPrice, outfitTotals } from "@/components/portal/shared/portal-utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SearchInput } from "@/components/ui/searchInput";

export function PortalShell({ children }: { children: React.ReactNode }) {
  const { token } = useParams<{ token: string }>();
  const pathname = usePathname();
  const { data, loading, error } = usePortalData(token);
  const { theme } = usePortalTheme();
  const [searchQuery, setSearchQuery] = useState("");
  const isMeasurements = pathname.endsWith("/measurements");
  const isOutfitDetail = /\/orders\/[^/]+\/?$/.test(pathname);
  const activeView = isMeasurements ? "measurements" : "orders";
  const outfitId = isOutfitDetail
    ? pathname.split("/").filter(Boolean).pop()
    : undefined;
  const currentOutfit = outfitId
    ? data?.orders
      ?.flatMap((order: any) => order.outfits ?? [])
      .find((outfit: any) => outfit.id === outfitId)
    : undefined;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-surface-secondary/50 to-background px-4">
        <div className="space-y-4 text-center">
          <Scissors className="mx-auto h-10 w-10 text-accent" />
          <p className="text-sm font-medium text-muted">
            Fetching your custom order details...
          </p>
        </div>
      </div>
    );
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
        />
        <main className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden pt-14 font-sans text-sm leading-5 scrollbar-hide lg:pt-0">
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
                </div>
              ) : (
                <div className="flex w-full items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h1 className="truncate text-lg font-bold tracking-tight sm:text-xl">
                      {isMeasurements ? "Measurements" : "Orders"}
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
  );
}
