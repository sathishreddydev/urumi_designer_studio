"use client";

import { DashboardHeader } from "@/app/dashboard/dashboard-header";
import { DashboardLoading } from "@/app/dashboard/dashboard-loading";

import React, { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { OutfitStatusBadge } from "@/components/outfit-status-badge";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Download, Printer, FileText, Loader2 } from "lucide-react";
import Link from "next/link";
import { formatDate, formatStatus, getStatusColor } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import type { InvoicePDFData } from "@/components/invoice-pdf";

const invoiceShimmer = "skeleton-shimmer rounded bg-surface-secondary";

// ─── PDF download helper ─────────────────────────────────────────────────────
// Loaded dynamically so @react-pdf/renderer never runs during SSR
async function downloadInvoicePDF(data: InvoicePDFData) {
  const { pdf } = await import("@react-pdf/renderer");
  const { InvoicePDFDocument } = await import("@/components/invoice-pdf");

  const blob = await pdf(<InvoicePDFDocument data={data} />).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${data.invoiceNumber}.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}
// ─── Page ────────────────────────────────────────────────────────────────────

export default function InvoicePage() {
  return (
    <Suspense fallback={<DashboardLoading variant="detail" />}>
      <InvoicePageContent />
    </Suspense>
  );
}

function InvoicePageContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [expandedOutfits, setExpandedOutfits] = React.useState<Set<string>>(new Set());

  const from = searchParams.get("from");
  const customerId = searchParams.get("customerId");
  const backHref =
    from === "customer" && customerId
      ? `/dashboard/customers/${customerId}`
      : `/dashboard/orders/${params.id}`;

  const { data, isLoading } = useQuery({
    queryKey: ["invoice", params.id],
    queryFn: async () => {
      const res = await fetch(`/api/orders/${params.id}/invoice`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  // Initialise all outfits with add-ons as expanded by default
  React.useEffect(() => {
    if (!data?.outfits) return;
    const withAddons = (data.outfits as any[])
      .filter((outfit) => outfit.addOns?.length > 0)
      .map((outfit) => outfit.id);
    setExpandedOutfits(new Set(withAddons));
  }, [data?.outfits]);

  const generateMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/orders/${params.id}/invoice`, { method: "POST" });
      if (res.status === 409) return null; // already exists — just refetch
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to generate invoice");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoice", params.id] });
      toast({ title: "Invoice generated", description: "Invoice has been created and saved." });
    },
    onError: (err: Error) => {
      toast({ variant: "destructive", title: "Failed", description: err.message });
    },
  });

  const [isDownloading, setIsDownloading] = React.useState(false);

  function buildPdfData(): InvoicePDFData {
    return {
      invoiceNumber: data.invoice?.invoiceNumber ?? `INV-${data.order.orderNumber}`,
      issuedAt: data.invoice?.issuedAt ?? new Date().toISOString(),
      studioName: data.studio?.name,
      order: data.order,
      outfits: data.outfits,
      payments: data.payments,
      totalPaid: data.totalPaid,
      outfitTotal: data.outfitTotal,
      balance: data.balance,
    };
  }

  async function handleDownload() {
    if (!data) return;
    setIsDownloading(true);
    try {
      await downloadInvoicePDF(buildPdfData());
    } catch (e) {
      toast({ variant: "destructive", title: "Download failed", description: (e as Error).message });
    } finally {
      setIsDownloading(false);
    }
  }

  if (isLoading) {
    return (
      <div
        className="min-w-0 mx-auto space-y-4 pb-12"
        role="status"
        aria-label="Loading invoice"
      >
        <DashboardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:px-4 xl:px-4">
          <div className="flex items-center gap-2">
            <div aria-hidden="true" className={`${invoiceShimmer} h-8 w-8`} />
            <div aria-hidden="true" className="flex items-center gap-2">
              <div className={`${invoiceShimmer} h-5 w-5`} />
              <div className={`${invoiceShimmer} h-6 w-24`} />
            </div>
          </div>
          <div aria-hidden="true" className="flex flex-wrap gap-2">
            <div className={`${invoiceShimmer} h-9 w-32`} />
            <div className={`${invoiceShimmer} h-9 w-20`} />
            <div className={`${invoiceShimmer} h-9 w-24`} />
          </div>
        </DashboardHeader>

        <div aria-hidden="true" className={`${invoiceShimmer} h-16 w-full`} />

        <Card>
          <CardContent className="space-y-6 p-4 sm:space-y-8 sm:p-8 lg:p-10">
            <div aria-hidden="true" className="flex justify-between gap-6">
              <div className="space-y-2">
                <div className={`${invoiceShimmer} h-7 w-40`} />
                <div className={`${invoiceShimmer} h-4 w-56 max-w-full`} />
              </div>
              <div className="space-y-2 text-right">
                <div className={`${invoiceShimmer} ml-auto h-7 w-32`} />
                <div className={`${invoiceShimmer} ml-auto h-4 w-28`} />
              </div>
            </div>

            <div className="border-t" />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6" aria-hidden="true">
              <div className="space-y-2">
                <div className={`${invoiceShimmer} mb-3 h-3 w-16`} />
                <div className={`${invoiceShimmer} h-5 w-36`} />
                <div className={`${invoiceShimmer} h-4 w-28`} />
                <div className={`${invoiceShimmer} h-4 w-44 max-w-full`} />
              </div>
              <div className="space-y-2 sm:text-right">
                <div className={`${invoiceShimmer} mb-3 h-3 w-24 sm:ml-auto`} />
                <div className={`${invoiceShimmer} h-4 w-40 max-w-full sm:ml-auto`} />
                <div className={`${invoiceShimmer} h-4 w-32 sm:ml-auto`} />
              </div>
            </div>

            <div className="overflow-hidden rounded-lg border">
              <table className="w-full min-w-[320px]" aria-hidden="true">
                <thead className="border-b bg-surface-secondary/50">
                  <tr>
                    <th className="w-6 px-4 py-3"><div className={`${invoiceShimmer} h-3 w-3`} /></th>
                    <th className="px-4 py-3"><div className={`${invoiceShimmer} h-3 w-14`} /></th>
                    <th className="hidden w-32 px-4 py-3 sm:table-cell"><div className={`${invoiceShimmer} h-3 w-12`} /></th>
                    <th className="hidden w-36 px-4 py-3 lg:table-cell"><div className={`${invoiceShimmer} h-3 w-16`} /></th>
                    <th className="w-28 px-4 py-3"><div className={`${invoiceShimmer} ml-auto h-3 w-16`} /></th>
                  </tr>
                </thead>
                <tbody>
                  {[0, 1, 2].map((row) => (
                    <React.Fragment key={row}>
                      <tr className="border-b border-border/50">
                        <td className="px-4 py-4"><div className={`${invoiceShimmer} h-3 w-3`} /></td>
                        <td className="px-4 py-4"><div className={`${invoiceShimmer} h-4 w-36 max-w-full`} /></td>
                        <td className="hidden px-4 py-4 sm:table-cell"><div className={`${invoiceShimmer} h-4 w-20`} /></td>
                        <td className="hidden px-4 py-4 lg:table-cell"><div className={`${invoiceShimmer} h-5 w-24 rounded-full`} /></td>
                        <td className="px-4 py-4"><div className={`${invoiceShimmer} ml-auto h-4 w-16`} /></td>
                      </tr>
                      <tr className="border-b border-border/30">
                        <td className="px-4 py-2" />
                        <td className="px-4 py-2 pl-8"><div className={`${invoiceShimmer} h-3 w-28`} /></td>
                        <td className="hidden px-4 py-2 sm:table-cell" />
                        <td className="hidden px-4 py-2 lg:table-cell" />
                        <td className="px-4 py-2"><div className={`${invoiceShimmer} ml-auto h-3 w-14`} /></td>
                      </tr>
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>

            <div aria-hidden="true" className="space-y-3">
              <div className="border-t" />
              <div className={`${invoiceShimmer} ml-auto h-4 w-40`} />
              <div className={`${invoiceShimmer} ml-auto h-12 w-full rounded-lg`} />
            </div>

            <div aria-hidden="true" className="space-y-2 border-t pt-4">
              <div className={`${invoiceShimmer} mx-auto h-4 w-52 max-w-full`} />
              <div className={`${invoiceShimmer} mx-auto h-3 w-40 max-w-full`} />
            </div>
          </CardContent>
        </Card>
        <span className="sr-only">Loading invoice…</span>
      </div>
    );
  }

  if (!data) return <p className="text-muted">Invoice not found</p>;

  const { order, outfits, payments, totalPaid, outfitTotal, balance, invoice } = data;
  const settledPayments = (payments || []).filter((p: any) => !p.status || p.status === "SETTLED");

  function toggleOutfit(id: string) {
    setExpandedOutfits((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  return (
    <div className="min-w-0 space-y-4 pb-12">
      {/* ── Toolbar ── */}
      <DashboardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:px-4 xl:px-4">
        <div className="flex items-center gap-2 min-w-0">
          <Link href={backHref}>
            <Button variant="ghost" size="icon" className="shrink-0 h-8 w-8">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="min-w-0">
            <h1 className="text-lg font-bold flex items-center gap-2 truncate">
              <FileText className="h-5 w-5 text-accent shrink-0" />
              Invoice
            </h1>
            {invoice && (
              <p className="text-xs text-muted truncate">
                {invoice.invoiceNumber} · Issued {formatDate(invoice.issuedAt)}
              </p>
            )}
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          {!invoice ? (
            <Button
              size="sm"
              onClick={() => generateMutation.mutate()}
              disabled={generateMutation.isPending}
              className="text-xs"
            >
              {generateMutation.isPending && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
              Generate Invoice
            </Button>
          ) : (
            <Badge variant="outline" className="text-xs px-2 py-1 self-center">
              {invoice.status}
            </Badge>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={handleDownload}
            disabled={isDownloading}
            className="text-xs"
          >
            {isDownloading
              ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
              : <Download className="h-3.5 w-3.5 mr-1" />}
            {isDownloading ? "Generating…" : "PDF"}
          </Button>

          <Button variant="outline" size="sm" onClick={() => window.print()} className="text-xs">
            <Printer className="h-3.5 w-3.5 mr-1" />
            Print
          </Button>
        </div>
      </DashboardHeader>

      {!invoice && (
        <div className="rounded-md border border-amber-200 bg-amber-50 dark:bg-amber-950/20 px-4 py-3 text-sm text-amber-800 dark:text-amber-400">
          This invoice hasn't been saved yet. Click <strong>Generate Invoice</strong> to lock it in — or use <strong>PDF</strong> / <strong>Print</strong> directly without saving.
        </div>
      )}

      {/* ── Printable Invoice ── */}
      <div id="invoice-content" className="print:m-0 print:p-0">
        <Card className="print:shadow-none print:border-none">
          <CardContent className="p-4 sm:p-8 lg:p-10 space-y-6 sm:space-y-8">

            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-start">
              <div className="flex items-center gap-3">
                {data.studio?.logoUrl && (
                  <img
                    src={data.studio.logoUrl}
                    alt=""
                    className="h-12 w-12 rounded object-contain"
                  />
                )}
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">{data.studio?.name || "Studio"}</h2>
                  <p className="text-xs text-muted mt-0.5">Custom Outfit Design &amp; Production</p>
                </div>
              </div>
              <div className="sm:text-right">
                <p className="text-xl font-extrabold tracking-widest text-accent sm:text-2xl">INVOICE</p>
                {invoice ? (
                  <>
                    <p className="text-sm font-mono text-muted mt-1">{invoice.invoiceNumber}</p>
                    <p className="text-xs text-muted">Issued: {formatDate(invoice.issuedAt)}</p>
                  </>
                ) : (
                  <p className="text-sm text-muted mt-1">{order.orderNumber}</p>
                )}
              </div>
            </div>

            <Separator />

            {/* Bill To / Dates */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-muted mb-2">
                  Bill To
                </p>
                <p className="font-semibold text-base">{order.customerName}</p>
                <p className="text-sm text-muted">{order.customerMobile}</p>
                {order.customerEmail && (
                  <p className="text-sm text-muted truncate">{order.customerEmail}</p>
                )}
                {order.customerAddress && (
                  <p className="text-sm text-muted">{order.customerAddress}</p>
                )}
              </div>
              <div className="sm:text-right">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-muted mb-2">
                  Order Details
                </p>
                <p className="text-sm">Order: <span className="font-medium">{order.orderNumber}</span></p>
                <p className="text-sm text-muted">Date: {formatDate(order.orderDate)}</p>
                {order.trialDate && (
                  <p className="text-sm text-muted">Trial: {formatDate(order.trialDate)}</p>
                )}
                {order.deliveryDate && (
                  <p className="text-sm text-muted">Delivery: {formatDate(order.deliveryDate)}</p>
                )}
              </div>
            </div>

            {/* Outfits Table */}
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm min-w-[320px]">
                <thead className="bg-surface-secondary/50 border-b">
                  <tr>
                    <th className="w-6 py-2.5 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wide">#</th>
                    <th className="py-2.5 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wide">Item</th>
                    <th className="hidden sm:table-cell w-32 py-2.5 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wide">Type</th>
                    <th className="hidden lg:table-cell w-36 py-2.5 px-4 text-left text-xs font-semibold text-muted uppercase tracking-wide">Status</th>
                    <th className="w-28 whitespace-nowrap py-2.5 px-4 text-right text-xs font-semibold text-muted uppercase tracking-wide">Item Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {outfits.map((outfit: any, index: number) => {
                    const addOnCount = (outfit.addOns || []).length;
                    const isExpanded = expandedOutfits.has(outfit.id);
                    const itemPrice = Number(outfit.price) || 0;
                    const addOnsTotal = (outfit.addOns || []).reduce(
                      (sum: number, addOn: any) => sum + (Number(addOn.price) || 0),
                      0,
                    );
                    const itemTotal = itemPrice + addOnsTotal;

                    return (
                      <React.Fragment key={outfit.id}>
                        {/* Outfit Row */}
                        <tr className="border-b border-border/50">
                          <td className="py-3 px-4 text-xs text-muted align-top">{index + 1}</td>
                          <td className="py-3 px-4 font-medium min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold">{outfit.name}</span>

                              <p className="text-xs text-muted sm:hidden w-full">{outfit.type}</p>
                            </div>
                          </td>
                          <td className="hidden sm:table-cell py-3 px-4 text-sm text-muted">{outfit.type}</td>
                          <td className="hidden lg:table-cell py-3 px-4">
                            <OutfitStatusBadge status={outfit.status} className="text-[10px]" responsive={false} />
                          </td>
                          <td className="py-3 px-4 text-right font-semibold whitespace-nowrap align-top">
                            {itemTotal > 0 ? `₹${itemTotal.toLocaleString()}` : '—'}
                          </td>
                        </tr>

                        {itemPrice > 0 && (
                          <tr className="border-b border-border/30 bg-surface-secondary/20">
                            <td className="py-1.5 px-4"></td>
                            <td className="py-1.5 px-4 pl-8 text-xs text-muted min-w-0">
                              <span>↳ Item price</span>
                            </td>
                            <td className="hidden sm:table-cell py-1.5 px-4"></td>
                            <td className="hidden lg:table-cell py-1.5 px-4"></td>
                            <td className="py-1.5 px-4 text-right text-xs font-medium whitespace-nowrap text-muted">
                              ₹{itemPrice.toLocaleString()}
                            </td>
                          </tr>
                        )}

                        {/* Add-on Rows (collapsible) */}
                        {isExpanded && (outfit.addOns || []).map((addOn: any) => (
                          <tr key={addOn.id} className="border-b border-border/30 bg-surface-secondary/20">
                            <td className="py-1.5 px-4"></td>
                            <td className="py-1.5 px-4 pl-8 text-xs text-muted min-w-0">
                              <span className="break-words">↳ {addOn.name}{addOn.notes ? ` — ${addOn.notes}` : ''}</span>
                            </td>
                            <td className="hidden sm:table-cell py-1.5 px-4"></td>
                            <td className="hidden lg:table-cell py-1.5 px-4"></td>
                            <td className="py-1.5 px-4 text-right text-xs font-medium whitespace-nowrap text-muted">
                              ₹{Number(addOn.price).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </React.Fragment>
                    );
                  })}

                  {/* Subtotal Row */}
                  {outfitTotal > 0 && (
                    <tr className="border-t-2 border-foreground/20">
                      <td className="pt-3 pb-1 px-4" colSpan={5}>
                        <div className="flex justify-end items-center gap-6">
                          <span className="text-xs font-semibold uppercase tracking-wide text-muted">Subtotal</span>
                          <span className="font-bold whitespace-nowrap">₹{outfitTotal.toLocaleString()}</span>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Payment History */}
            {settledPayments.length > 0 && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-muted mb-3">
                  Payment History
                </p>
                <div className="space-y-2">
                  {settledPayments.map((p: any) => (
                    <div key={p.id} className="flex items-start justify-between gap-2 text-sm">
                      <div className="min-w-0">
                        <span className="font-medium">{p.method}</span>
                        <span className="text-muted"> — {formatDate(p.createdAt)}</span>
                        {p.transactionRef && (
                          <span className="text-xs text-muted ml-2 block sm:inline truncate">· Ref: {p.transactionRef}</span>
                        )}
                      </div>
                      <span className="font-semibold shrink-0">₹{Number(p.amount).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Totals */}
            <div className="space-y-2">
              <Separator />
              <div className="flex justify-between text-sm">
                <span className="text-muted">Total Paid</span>
                <span className="font-semibold text-green-600">₹{totalPaid.toLocaleString()}</span>
              </div>

              {/* Balance */}
              <div className={`flex justify-between items-center rounded-lg px-3 py-3 sm:px-4 gap-2 ${balance < 0
                ? "bg-amber-50 dark:bg-amber-950/20"
                : balance === 0
                  ? "bg-green-50 dark:bg-green-950/20"
                  : "bg-red-50 dark:bg-red-950/20"
                }`}>
                <span className="font-bold text-sm sm:text-base">
                  {balance < 0 ? "Overpaid (Credit Due)" : "Balance Due"}
                </span>
                <span className={`font-extrabold text-base sm:text-lg whitespace-nowrap ${balance < 0
                  ? "text-amber-600"
                  : balance === 0
                    ? "text-green-600"
                    : "text-red-600"
                  }`}>
                  {balance < 0
                    ? `₹${Math.abs(balance).toLocaleString()}`
                    : `₹${balance.toLocaleString()}`}
                </span>
              </div>
            </div>

            {/* Footer */}
            <div className="pt-2 border-t text-center space-y-1">
              <p className="text-sm font-medium">Thank you for choosing {data.studio?.name || "the studio"}!</p>
              {order.notes && (
                <p className="text-xs text-muted italic">Note: {order.notes}</p>
              )}
            </div>

          </CardContent>
        </Card>
      </div>

      {/* Print styles — only show the invoice card */}
      <style jsx global>{`
        @media print {
          body * { visibility: hidden; }
          #invoice-content, #invoice-content * { visibility: visible; }
          #invoice-content { position: absolute; left: 0; top: 0; width: 100%; }
        }
      `}</style>
    </div>
  );
}
