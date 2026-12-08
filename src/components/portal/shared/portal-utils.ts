// Shared types and pure helpers for the customer portal

export const fmtPrice = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export function outfitTotals(outfit: any) {
  const price = Number(outfit.price) || 0;
  const addOns: any[] = outfit.addOns || [];
  const addOnsTotal = addOns.reduce((s: number, a: any) => s + (Number(a.price) || 0), 0);
  return { price, addOnsTotal, total: price + addOnsTotal };
}

export function orderTotals(order: any) {
  const liveTotal = (order.totalOutfits || order.outfits || []).reduce((s: number, o: any) => {
    const { total } = outfitTotals(o);
    return s + total;
  }, 0);
  const displayTotal = liveTotal > 0 ? liveTotal : Number(order.estimatedAmount) || 0;
  const balance = displayTotal > 0 ? Math.max(0, displayTotal - (order.totalPaid || 0)) : 0;
  return { displayTotal, paid: order.totalPaid || 0, balance };
}

/** Reference types that trigger the completion-photo section */
export const COMPLETION_VISIBLE_STATUSES = [
  "PRODUCTION_COMPLETED",
  "TRIAL",
  "ALTERATION",
  "QC",
  "READY_FOR_DELIVERY",
  "DELIVERED",
] as const;

export function isCompletionVisible(status: string): boolean {
  return (COMPLETION_VISIBLE_STATUSES as readonly string[]).includes(status);
}

/** Prefer a visible finished-product photo, then the customer's material photo. */
export function outfitThumbnail(outfit: any) {
  const references: any[] = outfit.references || [];
  if (isCompletionVisible(outfit.status)) {
    const finishedPhoto = references.find((reference) => reference.type === "COMPLETION");
    if (finishedPhoto) return finishedPhoto;
  }
  return (
    references.find((reference) => reference.type === "FABRIC") ||
    references[0] ||
    null
  );
}
