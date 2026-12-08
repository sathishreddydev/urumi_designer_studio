"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { PackageSearch } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PortalOutfitDetail } from "@/components/portal/shared/portal-outfit-detail";
import { usePortalContext } from "@/components/portal/portal-context";

export default function PortalOutfitPage() {
  const { token, outfitId } = useParams<{
    token: string;
    outfitId: string;
  }>();
  const router = useRouter();
  const { data } = usePortalContext();
  const order = data.orders.find((item: any) =>
    item.outfits.some((outfit: any) => outfit.id === outfitId),
  );
  const outfit = order?.outfits.find((item: any) => item.id === outfitId);

  if (!order || !outfit) {
    return (
      <Card className="mx-auto max-w-xl px-6 py-12 text-center shadow-sm">
        <PackageSearch className="mx-auto mb-3 h-8 w-8 text-muted" />
        <h2 className="text-base font-semibold">Outfit not found</h2>
        <p className="mt-1 text-sm text-muted">
          This outfit may no longer be available in your portal.
        </p>
        <Link
          href={`/portal/${token}/orders`}
          className="mt-4 inline-flex text-sm font-medium text-accent hover:underline"
        >
          Return to orders
        </Link>
      </Card>
    );
  }

  return (
    <PortalOutfitDetail
      order={order}
      outfit={outfit}
      token={token}
      onOutfitSwitch={(nextOutfitId) =>
        router.push(`/portal/${token}/orders/${nextOutfitId}`)
      }
    />
  );
}
