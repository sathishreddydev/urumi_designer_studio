"use client";

import { useMemo } from "react";
import { DesktopOrdersView } from "@/components/portal/desktop/desktop-orders-view";
import { MobilePortal } from "@/components/portal/mobile/mobile-portal";
import { usePortalContext } from "@/components/portal/portal-context";

function OrdersPageSkeleton() {
  const bone = "skeleton-shimmer rounded bg-surface-secondary";
  return (
    <div className="space-y-4" role="status" aria-label="Loading orders">
      {[0, 1, 2].map((i) => (
        <div key={i} className="overflow-hidden rounded-xl border bg-surface shadow-sm">
          {/* Order header */}
          <div className="flex items-center justify-between gap-4 border-b px-4 py-4 sm:px-5">
            <div className="flex items-center gap-3">
              <div aria-hidden="true" className={`${bone} h-8 w-8 shrink-0 rounded-lg`} />
              <div className="space-y-1.5">
                <div aria-hidden="true" className={`${bone} h-4 w-28`} />
                <div aria-hidden="true" className={`${bone} h-3 w-20`} />
              </div>
            </div>
            <div className="hidden items-center gap-4 sm:flex">
              <div className="space-y-1 text-right">
                <div aria-hidden="true" className={`${bone} h-2.5 w-16`} />
                <div aria-hidden="true" className={`${bone} h-4 w-20`} />
              </div>
              <div aria-hidden="true" className={`${bone} h-8 w-28 rounded-lg`} />
            </div>
          </div>

          {/* Mobile payment bar */}
          <div className="flex items-center justify-between border-b bg-surface-secondary/30 px-4 py-2.5 sm:hidden">
            <div aria-hidden="true" className={`${bone} h-3 w-20`} />
            <div aria-hidden="true" className={`${bone} h-3 w-24`} />
          </div>

          {/* Outfit rows — desktop 3-col grid, mobile flex */}
          {[0, 1].map((j) => (
            <div
              key={j}
              className="grid grid-cols-[56px_1fr_auto] items-center gap-3 border-b px-3 py-3 last:border-b-0 sm:grid-cols-[80px_1fr_auto] sm:gap-4 sm:px-5 sm:py-4"
            >
              <div aria-hidden="true" className={`${bone} aspect-square w-14 rounded-lg sm:w-20`} />
              <div className="space-y-1.5">
                <div aria-hidden="true" className={`${bone} h-4 w-36 max-w-full`} />
                <div className="flex items-center gap-2">
                  <div aria-hidden="true" className={`${bone} h-3 w-16`} />
                  <div aria-hidden="true" className={`${bone} h-4 w-20 rounded-full`} />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="hidden space-y-1 text-right sm:block">
                  <div aria-hidden="true" className={`${bone} h-2.5 w-10`} />
                  <div aria-hidden="true" className={`${bone} h-4 w-16`} />
                </div>
                <div aria-hidden="true" className={`${bone} h-4 w-4 rounded`} />
              </div>
            </div>
          ))}
        </div>
      ))}
      <span className="sr-only">Loading orders…</span>
    </div>
  );
}

export function PortalOrdersPage() {
  const { data, token, searchQuery } = usePortalContext();

  const filteredOrders = useMemo(() => {
    if (!data?.orders) return [];
    return data.orders
      .map((order: any) => {
        let outfits = order.outfits || [];
        if (searchQuery.trim()) {
          const query = searchQuery.toLowerCase();
          outfits = outfits.filter(
            (outfit: any) =>
              outfit.name?.toLowerCase().includes(query) ||
              outfit.type?.toLowerCase().includes(query),
          );
        }
        return { ...order, outfits, totalOutfits: order.outfits || [] };
      })
      .filter((order: any) => order.outfits.length > 0)
      .sort(
        (a: any, b: any) =>
          new Date(b.orderDate ?? b.createdAt ?? 0).getTime() -
          new Date(a.orderDate ?? a.createdAt ?? 0).getTime(),
      );
  }, [data, searchQuery]);

  if (!data) {
    return <OrdersPageSkeleton />;
  }

  return (
    <>
      <div className="hidden lg:block">
        <DesktopOrdersView
          studioName={data.studio?.name ?? "the studio"}
          filteredOrders={filteredOrders}
          token={token}
        />
      </div>

      <div className="lg:hidden">
        <MobilePortal
          data={data}
          filteredOrders={filteredOrders}
          token={token}
        />
      </div>
    </>
  );
}
