"use client";

import { useMemo, useState } from "react";
import { DesktopOrdersView } from "@/components/portal/desktop/desktop-orders-view";
import { MobilePortal } from "@/components/portal/mobile/mobile-portal";
import { usePortalContext } from "@/components/portal/portal-context";
import type { MobileScreen } from "@/components/portal/shared/portal-utils";

export function PortalOrdersPage() {
  const { data, token, searchQuery, setSearchQuery } = usePortalContext();
  const [screen, setScreen] = useState<MobileScreen>({ view: "orders" });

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
        return { ...order, outfits };
      })
      .filter((order: any) => order.outfits.length > 0)
      .sort(
        (a: any, b: any) =>
          new Date(b.orderDate ?? b.createdAt ?? 0).getTime() -
          new Date(a.orderDate ?? a.createdAt ?? 0).getTime(),
      );
  }, [data, searchQuery]);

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
          screen={screen}
          setScreen={setScreen}
          token={token}
        />
      </div>
    </>
  );
}
