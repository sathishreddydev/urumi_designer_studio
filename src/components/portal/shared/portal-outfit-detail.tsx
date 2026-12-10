"use client";

import { useState } from "react";
import { Check, Ruler, Shirt } from "lucide-react";
import {
  APPROVAL_ALLOWED_STATUSES,
  OutfitStatusBadge,
} from "@/components/outfit-status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { PortalReferences } from "@/components/portal/shared/portal-reference-card";
import { PortalUpload } from "@/components/portal/shared/portal-upload";
import {
  fmtPrice,
  isCompletionVisible,
  outfitThumbnail,
  outfitTotals,
} from "@/components/portal/shared/portal-utils";
import { formatDate } from "@/lib/utils";

export function PortalOutfitDetail({
  order,
  outfit,
  token,
  onOutfitSwitch,
}: {
  order: any;
  outfit: any;
  token: string;
  onOutfitSwitch: (id: string) => void;
}) {
  const outfits: any[] = order.outfits || [];
  const canApprove = APPROVAL_ALLOWED_STATUSES.includes(outfit.status as any);
  const { price, total } = outfitTotals(outfit);
  const garmentMeasurements = Object.entries(outfit.garmentMeasurements || {});
  const otherOutfits = outfits.filter((item) => item.id !== outfit.id);
  const [uploadedReferencesByOutfit, setUploadedReferencesByOutfit] = useState<
    Record<string, any[]>
  >({});
  const [deletedReferenceIdsByOutfit, setDeletedReferenceIdsByOutfit] = useState<
    Record<string, string[]>
  >({});
  const deletedReferenceIds = deletedReferenceIdsByOutfit[outfit.id] || [];
  const references = [
    ...(outfit.references || []),
    ...(uploadedReferencesByOutfit[outfit.id] || []),
  ].filter(
    (reference, index, allReferences) =>
      !deletedReferenceIds.includes(reference.id) &&
      allReferences.findIndex((item) => item.id === reference.id) === index,
  );
  const patternRefs = references.filter(
    (reference: any) => reference.type === "PATTERN",
  );
  const maggamRefs = references.filter(
    (reference: any) => reference.type === "MAGGAM",
  );
  const fabricRefs = references.filter(
    (reference: any) => reference.type === "FABRIC",
  );
  const completionRefs = references.filter(
    (reference: any) => reference.type === "COMPLETION",
  );
  const showCompletion =
    completionRefs.length > 0 && isCompletionVisible(outfit.status);

  function handleUploadedReference(reference: any) {
    setUploadedReferencesByOutfit((current) => {
      const currentReferences = current[outfit.id] || [];
      if (currentReferences.some((item) => item.id === reference.id)) {
        return current;
      }
      return {
        ...current,
        [outfit.id]: [...currentReferences, reference],
      };
    });
  }

  function handleDeletedReference(referenceId: string) {
    setUploadedReferencesByOutfit((current) => ({
      ...current,
      [outfit.id]: (current[outfit.id] || []).filter(
        (reference) => reference.id !== referenceId,
      ),
    }));
    setDeletedReferenceIdsByOutfit((current) => ({
      ...current,
      [outfit.id]: [...(current[outfit.id] || []), referenceId],
    }));
  }

  return (
    <div className="mx-auto max-w-6xl pb-8">
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.8fr)]">
        <div className="order-2 space-y-4 lg:order-1">
          <Card className="shadow-sm">
            <CardContent className="space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">Pattern references</h2>
                {canApprove && (
                  <span className="text-xs font-medium text-amber-600">
                    Approval required
                  </span>
                )}
              </div>
              {patternRefs.length > 0 ? (
                <PortalReferences
                  references={patternRefs}
                  token={token}
                  outfitId={outfit.id}
                  canApprove={canApprove}
                  onReferenceDeleted={handleDeletedReference}
                />
              ) : (
                <p className="text-xs text-muted">
                  No pattern references uploaded yet.
                </p>
              )}
              {canApprove && (
                <PortalUpload
                  outfitId={outfit.id}
                  token={token}
                  uploadType="PATTERN"
                  imageCount={patternRefs.length}
                  onUploaded={handleUploadedReference}
                />
              )}
            </CardContent>
          </Card>

          {outfit.maggamRequired && (
            <Card className="shadow-sm">
              <CardContent className="space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold">Maggam references</h2>
                  {canApprove && (
                    <span className="text-xs font-medium text-amber-600">
                      Approval required
                    </span>
                  )}
                </div>
                {maggamRefs.length > 0 ? (
                  <PortalReferences
                    references={maggamRefs}
                    token={token}
                    outfitId={outfit.id}
                    canApprove={canApprove}
                    onReferenceDeleted={handleDeletedReference}
                  />
                ) : (
                  <p className="text-xs text-muted">
                    No Maggam references uploaded yet.
                  </p>
                )}
                {canApprove && (
                  <PortalUpload
                    outfitId={outfit.id}
                    token={token}
                    uploadType="MAGGAM"
                    imageCount={maggamRefs.length}
                    onUploaded={handleUploadedReference}
                  />
                )}
              </CardContent>
            </Card>
          )}

          {showCompletion && (
            <Card className="shadow-sm">
              <CardContent className="space-y-3 p-4">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  Completed outfit
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700">
                    <Check className="h-2.5 w-2.5" />
                    READY
                  </span>
                </h2>
                <PortalReferences
                  references={completionRefs}
                  token={token}
                  outfitId={outfit.id}
                  canApprove={false}
                  onReferenceDeleted={handleDeletedReference}
                />
              </CardContent>
            </Card>
          )}
        </div>

        <div className="order-1 space-y-4 lg:order-2">
          {(outfit.trialDate ||
            outfit.deliveryDate ||
            total > 0 ||
            outfit.addOns?.length > 0) && (
            <Card className="shadow-sm">
              <CardContent className="space-y-3 p-4">
                <h2 className="text-sm font-semibold">Outfit details</h2>
                {(outfit.trialDate || outfit.deliveryDate) && (
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    {outfit.trialDate && (
                      <div className="space-y-1">
                        <p className="text-muted">Trial date</p>
                        <p className="font-medium">
                          {formatDate(outfit.trialDate)}
                        </p>
                      </div>
                    )}
                    {outfit.deliveryDate && (
                      <div className="space-y-1">
                        <p className="text-muted">Delivery date</p>
                        <p className="font-medium">
                          {formatDate(outfit.deliveryDate)}
                        </p>
                      </div>
                    )}
                  </div>
                )}
                <div className="space-y-2 rounded-lg border border-border p-2">
                  <h3 className="text-xs font-semibold">Price summary</h3>
                  {price > 0 && (
                    <div className="flex items-center justify-between gap-4 text-xs">
                      <span className="text-muted">Item price</span>
                      <span className="font-medium tabular-nums">
                        {fmtPrice(price)}
                      </span>
                    </div>
                  )}
                  {(outfit.addOns || []).length > 0 && (
                    <div className="space-y-2 border-t pt-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                        Add-ons
                      </p>
                      {(outfit.addOns || []).map((addOn: any) => (
                        <div
                          key={addOn.id ?? addOn.name}
                          className="flex items-start justify-between gap-4 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-medium">{addOn.name}</p>
                            {addOn.notes && (
                              <p className="mt-0.5 text-muted">
                                {addOn.notes}
                              </p>
                            )}
                          </div>
                          <span className="shrink-0 font-medium tabular-nums text-muted">
                            {fmtPrice(Number(addOn.price) || 0)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-4 border-t pt-2 text-xs">
                    <span className="font-semibold">Outfit total</span>
                    <span className="font-bold tabular-nums">
                      {total > 0 ? fmtPrice(total) : "Quote pending"}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
          {garmentMeasurements.length > 0 && (
            <Card className="shadow-sm">
              <CardContent className="space-y-4 p-4">
                <h2 className="flex items-center gap-2 border-b pb-2 text-sm font-semibold">
                  <Ruler className="h-4 w-4 text-accent" />
                  Outfit measurements
                </h2>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3">
                  {garmentMeasurements.map(([field, value]) => (
                    <div key={field} className="flex justify-between gap-2">
                      <dt className="truncate text-muted">
                        {field.replace(/([A-Z])/g, " $1").replace(/_/g, " ")}
                      </dt>
                      <dd className="font-medium tabular-nums">
                        {String(value || "—")}
                      </dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          )}

          {(fabricRefs.length > 0 || canApprove) && (
            <Card className="shadow-sm">
              <CardContent className="space-y-3 p-4">
                <h2 className="text-sm font-semibold">My Fabric</h2>
                {fabricRefs.length > 0 ? (
                  <PortalReferences
                    references={fabricRefs}
                    token={token}
                    outfitId={outfit.id}
                    canApprove={false}
                    canDelete={canApprove}
                    onReferenceDeleted={handleDeletedReference}
                  />
                ) : (
                  <p className="text-xs text-muted">
                    No fabric photos uploaded yet.
                  </p>
                )}
                {canApprove && (
                  <PortalUpload
                    outfitId={outfit.id}
                    token={token}
                    uploadType="FABRIC"
                    imageCount={fabricRefs.length}
                    onUploaded={handleUploadedReference}
                  />
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {otherOutfits.length > 0 && (
        <section className="space-y-3 pt-2">
          <div>
            <h2 className="text-base font-semibold">
              Other items in this order
            </h2>
            <p className="text-xs text-muted">Order #{order.orderNumber}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {otherOutfits.map((item) => {
              const thumbnail = outfitThumbnail(item);
              const { total: itemTotal } = outfitTotals(item);
              return (
                <Card key={item.id} className="p-0">
                  <CardContent className="p-0">
                    <button
                      type="button"
                      onClick={() => onOutfitSwitch(item.id)}
                      className="group flex w-full min-w-0 items-center gap-3 rounded-xl p-3 text-left transition-colors hover:bg-surface-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-secondary">
                        {thumbnail ? (
                          <img
                            src={thumbnail.url}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Shirt className="h-6 w-6 text-muted/30" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="truncate text-sm font-semibold group-hover:text-accent">
                          {item.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <OutfitStatusBadge
                            status={item.status}
                            className="text-[10px]"
                          />
                          {item.maggamRequired && (
                            <span className="text-xs text-muted">Maggam Work</span>
                          )}
                        </div>
                      </div>
                      <span className="shrink-0 text-xs font-semibold tabular-nums">
                        {itemTotal > 0 ? fmtPrice(itemTotal) : "Pending"}
                      </span>
                    </button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
