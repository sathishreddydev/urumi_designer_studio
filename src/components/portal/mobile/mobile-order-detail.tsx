import { ChevronLeft, ChevronRight, Shirt } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import { PaymentHistoryDialog } from "@/components/portal/shared/payment-history-dialog";
import { fmtPrice, outfitTotals, orderTotals, outfitThumbnail } from "@/components/portal/shared/portal-utils";
import { formatDate } from "@/lib/utils";

export function MobileOrderDetail({
  order,
  outfits,
  token,
  onBack,
  onOutfitTap,
}: {
  order: any;
  outfits: any[];
  token: string;
  onBack: () => void;
  onOutfitTap: (id: string) => void;
}) {
  const { displayTotal, paid, balance } = orderTotals(order);

  return (
    <div className="pb-8">
      {/* Top bar */}
      <div className="sticky top-0 z-40 bg-background border-b px-4 py-2.5 flex items-start gap-3">
        <button onClick={onBack} className="p-1 -ml-1 rounded-lg hover:bg-surface-secondary">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-bold">Order #{order.orderNumber}</p>
            <PaymentHistoryDialog order={order} />
          </div>
          <p className="text-[11px] text-muted">
            Placed on {formatDate(order.orderDate ?? order.createdAt)}
          </p>
          <div className="mt-2 flex items-end justify-end gap-4 text-right">
            <div className="text-right">
              <p className="text-[9px] text-muted">Total</p>
              <p className="text-[11px] font-semibold tabular-nums">{fmtPrice(displayTotal)}</p>
            </div>
            <div className="text-right">
              <p className="text-[9px] text-muted">Paid</p>
              <p className="text-[11px] font-semibold tabular-nums text-green-600">{fmtPrice(paid)}</p>
            </div>
            {balance > 0 && (
              <div className="text-right">
                <p className="text-[9px] text-muted">Balance</p>
                <p className="text-[11px] font-semibold tabular-nums text-danger">{fmtPrice(balance)}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Outfit tabs */}
      <div className="flex gap-3 px-4 py-3 overflow-x-auto no-scrollbar border-b">
        {outfits.map((outfit: any, idx: number) => {
          const coverRef = outfitThumbnail(outfit);
          return (
            <button
              key={outfit.id}
              onClick={() => onOutfitTap(outfit.id)}
              className="flex flex-col items-center gap-1.5 shrink-0 group"
            >
              <div className="h-20 w-20 rounded-xl overflow-hidden border-2 border-transparent group-hover:border-accent bg-surface-secondary flex items-center justify-center transition-all">
                {coverRef ? (
                  <img
                    src={coverRef.url}
                    alt={outfit.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Shirt className="h-7 w-7 text-muted/40" />
                )}
              </div>
              <p className="text-[10px] text-muted text-center leading-tight max-w-[80px] line-clamp-1">
                {idx + 1}. {outfit.name}
              </p>
            </button>
          );
        })}
      </div>

      {/* Outfit list */}
      <div className="px-4 pt-4 space-y-3">
        {outfits.map((outfit: any) => {
          const coverRef = outfitThumbnail(outfit);
          const { total } = outfitTotals(outfit);
          return (
            <div
              key={outfit.id}
              className="flex items-center gap-3 rounded-xl border bg-surface px-3 py-3 cursor-pointer active:bg-surface-secondary/50"
              onClick={() => onOutfitTap(outfit.id)}
            >
              <div className="h-16 w-16 rounded-xl overflow-hidden bg-surface-secondary shrink-0 flex items-center justify-center">
                {coverRef ? (
                  <img
                    src={coverRef.url}
                    alt={outfit.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Shirt className="h-6 w-6 text-muted/30" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm font-semibold truncate">{outfit.name}</p>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs text-muted">{outfit.type}</span>
                  {outfit.maggamRequired && (
                    <Badge
                      variant="secondary"
                      className="text-[9px] px-1.5 py-0 bg-pink-100 text-pink-700 border-0"
                    >
                      Maggam Work
                    </Badge>
                  )}
                </div>
                <OutfitStatusBadge status={outfit.status} responsive={true} />
                {total > 0 && (
                  <p className="text-xs text-muted">
                    Total Amount{" "}
                    <span className="font-semibold text-foreground">{fmtPrice(total)}</span>
                  </p>
                )}
              </div>
              <ChevronRight className="h-4 w-4 text-muted shrink-0" />
            </div>
          );
        })}
      </div>
    </div>
  );
}
