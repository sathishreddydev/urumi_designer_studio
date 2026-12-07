"use client";

import { useState } from "react";
import { Check, ChevronLeft, ChevronRight, Lock, Shirt } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { APPROVAL_ALLOWED_STATUSES, OutfitStatusBadge } from "@/components/outfit-status-badge";
import { PortalReferences, MobilePhotoStrip } from "@/components/portal/shared/portal-reference-card";
import { PaymentHistoryDialog } from "@/components/portal/shared/payment-history-dialog";
import { PortalUpload } from "@/components/portal/shared/portal-upload";
import { fmtPrice, outfitTotals, orderTotals, isCompletionVisible, outfitThumbnail } from "@/components/portal/shared/portal-utils";
import { formatDate } from "@/lib/utils";
import { ApproveAllButton } from "@/components/portal/mobile/approve-all-button";
import { MobileOutfitProgress } from "@/components/portal/mobile/mobile-outfit-progress";
import { MobileSection } from "@/components/portal/mobile/mobile-section";

export function MobileOutfitDetail({
  order,
  outfit,
  token,
  onBack,
  onOutfitSwitch,
}: {
  order: any;
  outfit: any;
  token: string;
  onBack: () => void;
  onOutfitSwitch: (id: string) => void;
}) {
  const [tab, setTab] = useState<"overview" | "references" | "uploads" | "progress">("overview");
  const outfits: any[] = order.outfits || [];
  const { displayTotal, paid, balance } = orderTotals(order);

  const canApprove = APPROVAL_ALLOWED_STATUSES.includes(outfit.status as any);
  const designRefs = (outfit.references || []).filter(
    (r: any) => r.type !== "FABRIC" && r.type !== "COMPLETION"
  );
  const fabricRefs = (outfit.references || []).filter((r: any) => r.type === "FABRIC");
  const completionRefs = (outfit.references || []).filter((r: any) => r.type === "COMPLETION");
  const showCompletion =
    completionRefs.length > 0 && isCompletionVisible(outfit.status);

  const { price, total } = outfitTotals(outfit);
  const coverRef = outfitThumbnail(outfit);

  const TABS = [
    { key: "overview" as const, label: "Overview" },
    { key: "references" as const, label: "Gallery" },
    { key: "uploads" as const, label: "Upload" },
    // { key: "progress" as const, label: "Progress" },
  ];

  return (
    <div className="pb-8">
      {/* Top bar */}
      <div className="sticky top-0 z-40 bg-background border-b">
        <div className="px-4 py-2.5 flex items-start gap-3">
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
            <div className="flex items-end justify-end gap-4 text-right">
              {displayTotal > 0 && (
                <div className="text-right">
                  <p className="text-[9px] text-muted">Total</p>
                  <p className="text-[11px] font-semibold tabular-nums">{fmtPrice(displayTotal)}</p>
                </div>
              )}
              {paid > 0 && (
                <div className="text-right">
                  <p className="text-[9px] text-muted">Paid</p>
                  <p className="text-[11px] font-semibold tabular-nums text-green-600">{fmtPrice(paid)}</p>
                </div>
              )}
              {balance > 0 && (
                <div className="text-right">
                  <p className="text-[9px] text-muted">Balance</p>
                  <p className="text-[11px] font-semibold tabular-nums text-danger">{fmtPrice(balance)}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Outfit switcher */}
      <div className="flex gap-2.5 px-4 py-3 overflow-x-auto no-scrollbar border-b">
        {outfits.map((o: any, idx: number) => {
          const cRef = outfitThumbnail(o);
          const isActive = o.id === outfit.id;
          return (
            <button
              key={o.id}
              onClick={() => onOutfitSwitch(o.id)}
              className="flex flex-col items-center gap-1 shrink-0"
            >
              <div
                className={`h-20 w-20 rounded-xl overflow-hidden border-2 transition-all bg-surface-secondary flex items-center justify-center ${isActive ? "border-accent" : "border-transparent"
                  }`}
              >
                {cRef ? (
                  <img src={cRef.url} alt={o.name} className="h-full w-full object-cover" />
                ) : (
                  <Shirt className="h-6 w-6 text-muted/30" />
                )}
              </div>
              <p
                className={`text-[10px] text-center leading-tight max-w-[80px] line-clamp-1 ${isActive ? "text-accent font-semibold" : "text-muted"
                  }`}
              >
                {idx + 1}. {o.name}
              </p>
            </button>
          );
        })}
      </div>

      {/* Current outfit header */}
      <div className="px-4 py-4 flex items-start gap-3 border-b">
        <div className="h-16 w-16 rounded-xl overflow-hidden bg-surface-secondary shrink-0 flex items-center justify-center">
          {coverRef ? (
            <img src={coverRef.url} alt={outfit.name} className="h-full w-full object-cover" />
          ) : (
            <Shirt className="h-6 w-6 text-muted/30" />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-base font-bold">{outfit.name}</p>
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
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex border-b">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex-1 py-2.5 text-xs font-semibold border-b-2 transition-colors ${tab === t.key
              ? "border-accent text-accent"
              : "border-transparent text-muted"
              }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Overview ── */}
      {tab === "overview" && (
        <div className="px-4 py-4 space-y-4">
          {/* Price Summary */}
          <div className="rounded-2xl border bg-surface shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-accent/10 flex items-center justify-center">
                  <span className="text-accent text-xs font-bold">₹</span>
                </div>
                <p className="text-sm font-semibold">Price Summary</p>
              </div>
              <Button variant="outline" size="sm" className="text-xs h-7 rounded-lg">
                View Quote <ChevronRight className="h-3 w-3 ml-1" />
              </Button>
            </div>
            <div className="px-4 py-3 space-y-2 text-sm">
              {price > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-muted">Outfit / Design</span>
                  <span className="font-medium tabular-nums">{fmtPrice(price)}</span>
                </div>
              )}
              {(outfit.addOns || []).map((a: any) => (
                <div key={a.id} className="flex items-center justify-between">
                  <span className="text-muted">{a.name}</span>
                  <span className="font-medium tabular-nums">{fmtPrice(Number(a.price) || 0)}</span>
                </div>
              ))}
              {!price && !(outfit.addOns?.length) && (
                <p className="text-xs text-muted italic">Quotation pending</p>
              )}
            </div>
            {total > 0 && (
              <div className="flex items-center justify-between px-4 py-3 border-t bg-accent/[0.04]">
                <div>
                  <p className="text-sm font-bold">Total Amount</p>
                  <p className="text-[10px] text-muted">Including add-ons</p>
                </div>
                <span className="text-base font-bold tabular-nums">{fmtPrice(total)}</span>
              </div>
            )}
          </div>

          {/* Design References */}
          {designRefs.length > 0 && (
            <MobileSection
              icon={<span className="text-sm">🎨</span>}
              title="Design Reference Photos"
              badge={
                canApprove ? (
                  <span className="text-[10px] text-amber-600 font-medium">(Approval Required)</span>
                ) : undefined
              }
              onChevron={() => setTab("references")}
            >
              <MobilePhotoStrip
                references={designRefs}
                token={token}
                outfitId={outfit.id}
                canApprove={canApprove}
              />
              {canApprove && designRefs.some((r: any) => !r.customerFeedback) && (
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <ApproveAllButton
                    references={designRefs}
                    token={token}
                    outfitId={outfit.id}
                    action="approved"
                  />
                  <ApproveAllButton
                    references={designRefs}
                    token={token}
                    outfitId={outfit.id}
                    action="rejected"
                  />
                </div>
              )}
            </MobileSection>
          )}

          {/* Customer Fabric */}
          <MobileSection
            icon={<span className="text-sm">🧵</span>}
            title="Customer-Provided Fabric"
            subtitle={fabricRefs.length > 0 ? `${fabricRefs.length} photo${fabricRefs.length !== 1 ? 's' : ''}` : undefined}
          >
            {fabricRefs.length > 0 ? (
              <MobilePhotoStrip
                references={fabricRefs}
                token={token}
                outfitId={outfit.id}
                canApprove={false}
              />
            ) : (
              <p className="text-xs text-muted">No customer-provided fabric photos available.</p>
            )}
          </MobileSection>

          {/* Upload */}
          {canApprove && (
            <MobileSection
              icon={<span className="text-sm">📷</span>}
              title="Share Additional References"
              subtitle="Upload your ideas, photos, or inspiration"
            >
              <PortalUpload
                outfitId={outfit.id}
                token={token}
                maggamRequired={outfit.maggamRequired}
              />
            </MobileSection>
          )}

          {/* Finished Outfit */}
          {showCompletion && (
            <MobileSection
              icon={<span className="text-sm">✅</span>}
              title="Completed Outfit"
              badge={
                <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700">
                  <Check className="h-2.5 w-2.5" /> READY
                </span>
              }
            >
              <MobilePhotoStrip
                references={completionRefs}
                token={token}
                outfitId={outfit.id}
                canApprove={false}
              />
            </MobileSection>
          )}
        </div>
      )}

      {/* ── References ── */}
      {tab === "references" && (
        <div className="px-4 py-4 space-y-5">
          {designRefs.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted uppercase tracking-wide">
                Design Reference Photos{" "}
                {canApprove && (
                  <span className="text-amber-600 normal-case">(Approval Required)</span>
                )}
              </p>
              <PortalReferences
                references={designRefs}
                token={token}
                outfitId={outfit.id}
                canApprove={canApprove}
              />
            </div>
          )}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted uppercase tracking-wide">
              Customer-Provided Fabric
            </p>
            {fabricRefs.length > 0 ? (
              <PortalReferences
                references={fabricRefs}
                token={token}
                outfitId={outfit.id}
                canApprove={false}
              />
            ) : (
              <p className="text-xs text-muted">No customer-provided fabric photos available.</p>
            )}
          </div>
          {showCompletion && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted uppercase tracking-wide flex items-center gap-1.5">
                Completed Outfit
                <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700 normal-case">
                  <Check className="h-2.5 w-2.5" /> READY
                </span>
              </p>
              <PortalReferences
                references={completionRefs}
                token={token}
                outfitId={outfit.id}
                canApprove={false}
              />
            </div>
          )}
          {designRefs.length === 0 && fabricRefs.length === 0 && completionRefs.length === 0 && (
            <div className="text-center py-10 text-sm text-muted">
              <p>No references uploaded yet.</p>
            </div>
          )}
        </div>
      )}

      {/* ── Uploads ── */}
      {tab === "uploads" && (
        <div className="px-4 py-4">
          {canApprove ? (
            <PortalUpload
              outfitId={outfit.id}
              token={token}
              maggamRequired={outfit.maggamRequired}
            />
          ) : (
            <div className="flex flex-col items-center gap-3 py-10 text-center text-sm text-muted">
              <Lock className="h-7 w-7 text-muted/30" />
              <p>Uploads are locked once the outfit enters production.</p>
            </div>
          )}
        </div>
      )}

      {/* ── Progress ── */}
      {tab === "progress" && <MobileOutfitProgress status={outfit.status} />}
    </div>
  );
}
