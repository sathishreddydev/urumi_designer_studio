"use client";

import { useState } from "react";
import { useParams, usePathname } from "next/navigation";
import { AlertCircle, Scissors } from "lucide-react";
import { DashboardHeader } from "@/app/dashboard/dashboard-header";
import { usePortalData } from "@/components/portal/hooks/use-portal-data";
import { PortalSidebar } from "@/components/portal/layout/portal-sidebar";
import { PortalContextProvider } from "@/components/portal/portal-context";
import { SearchInput } from "@/components/ui/searchInput";

export function PortalShell({ children }: { children: React.ReactNode }) {
  const { token } = useParams<{ token: string }>();
  const pathname = usePathname();
  const { data, loading, error } = usePortalData(token);
  const [searchQuery, setSearchQuery] = useState("");
  const activeView = pathname.endsWith("/measurements")
    ? "measurements"
    : "orders";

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
        <div className="w-full max-w-md space-y-4 rounded-2xl border bg-surface p-7 text-center shadow-sm">
          <AlertCircle className="mx-auto h-12 w-12 text-danger" />
          <h3 className="text-lg font-semibold">Access Error</h3>
          <p className="text-sm text-muted">{error}</p>
          <p className="text-xs text-muted">
            Please contact {data?.studio?.name || "the studio"} to request a
            fresh portal link.
          </p>
        </div>
      </div>
    );
  }

  return (
    <PortalContextProvider
      value={{ data, token, searchQuery, setSearchQuery }}
    >
      <div className="flex h-dvh overflow-hidden bg-background text-foreground">
        <PortalSidebar
          studioName={data.studio?.name ?? "Studio"}
          logoUrl={data.studio?.logoUrl}
          token={token}
          activeView={activeView}
        />
        <main className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden pt-14 font-sans text-sm leading-5 scrollbar-hide lg:pt-0">
          <div className="max-w-full space-y-3 px-3 pb-3 pt-4 sm:px-4 sm:pb-4 lg:px-6 lg:pb-6 xl:px-8 xl:pb-8">
            <DashboardHeader>
              <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h1 className="truncate text-lg font-bold tracking-tight sm:text-xl">
                    {activeView === "orders" ? "Orders" : "Measurements"}
                  </h1>
                  <p className="mt-1 truncate text-xs text-muted">
                    Customer Portal
                    {data.customer?.name ? ` · ${data.customer.name}` : ""}
                  </p>
                </div>
                {activeView === "orders" && (
                  <SearchInput
                    placeholder="Search outfits..."
                    value={searchQuery}
                    onChange={setSearchQuery}
                    className="h-9"
                  />
                )}
              </div>
            </DashboardHeader>
            {children}
          </div>
        </main>
      </div>
    </PortalContextProvider>
  );
}
