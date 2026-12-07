"use client";

import type { MobileScreen } from "@/components/portal/shared/portal-utils";
import { MobileOrderDetail } from "@/components/portal/mobile/mobile-order-detail";
import { MobileOutfitDetail } from "@/components/portal/mobile/mobile-outfit-detail";
import { MobileOrdersView } from "@/components/portal/mobile/mobile-orders-view";

export function MobilePortal({
  data,
  filteredOrders,
  screen,
  setScreen,
  token,
}: {
  data: any;
  filteredOrders: any[];
  screen: MobileScreen;
  setScreen: (s: MobileScreen) => void;
  token: string;
}) {
  if (screen.view === "orders") {
    return (
      <div className="pb-8">
        <MobileOrdersView
          filteredOrders={filteredOrders}
          onOrderSelect={setScreen}
        />
        <p className="mt-8 text-center text-xs text-muted px-4">
          Thank you for choosing {data.studio?.name ?? "the studio"} ❤️
        </p>
      </div>
    );
  }

  /* ── Order detail screen ── */
  if (screen.view === "order-detail") {
    const order = data.orders.find((o: any) => o.id === screen.orderId);
    if (!order) return null;
    return (
      <MobileOrderDetail
        order={order}
        outfits={order.outfits || []}
        token={token}
        onBack={() => setScreen({ view: "orders" })}
        onOutfitTap={(outfitId) =>
          setScreen({ view: "outfit-detail", orderId: order.id, outfitId })
        }
      />
    );
  }

  /* ── Outfit detail screen ── */
  if (screen.view === "outfit-detail") {
    const order = data.orders.find((o: any) => o.id === screen.orderId);
    const outfit = (order?.outfits || []).find((f: any) => f.id === screen.outfitId);
    if (!order || !outfit) return null;
    return (
      <MobileOutfitDetail
        order={order}
        outfit={outfit}
        token={token}
        onBack={() => setScreen({ view: "orders" })}
        onOutfitSwitch={(outfitId) =>
          setScreen({ view: "outfit-detail", orderId: order.id, outfitId })
        }
      />
    );
  }

  return null;
}
