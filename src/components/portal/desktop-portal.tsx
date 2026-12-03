"use client";

import React from "react";
import { Search, Filter, Shirt, ShoppingBag, Clock, CheckCircle2, Ruler } from "lucide-react";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/ui/select-field";
import { ProfileMeasurements } from "@/components/portal/profile-measurements";
import { StatCard, DesktopOrderCard } from "@/components/portal/desktop-order-card";
import { formatStatus } from "@/lib/utils";

export function DesktopPortal({
  data,
  totalOutfits,
  inProd,
  delivered,
  filteredOrders,
  allOutfitStatuses,
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  desktopView,
  setDesktopView,
  token,
}: {
  data: any;
  totalOutfits: number;
  inProd: number;
  delivered: number;
  filteredOrders: any[];
  allOutfitStatuses: string[];
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  desktopView: "orders" | "measurements";
  setDesktopView: (v: "orders" | "measurements") => void;
  token: string;
}) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-10 sm:px-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-accent/15 bg-gradient-to-br from-accent/10 via-surface to-surface mt-6 p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1 max-w-lg">
            <h1 className="text-2xl font-bold tracking-tight">
              Welcome{data.customer?.name ? `, ${data.customer.name}` : ""}!
            </h1>
            <p className="text-sm font-medium text-foreground/80">
              Here&apos;s your custom outfit journey with us.
            </p>
            <p className="text-xs text-muted">
              From design to delivery, we&apos;ll keep you updated at every step.
            </p>
          </div>
          <div className="shrink-0 text-right space-y-0.5 hidden lg:block">
            <p className="text-sm italic text-muted">&ldquo;Custom outfits,</p>
            <p className="text-sm italic text-muted">crafted with care&rdquo;</p>
            <p className="text-xs font-semibold text-accent mt-1">— {data.studio?.name ?? "the studio"}</p>
          </div>
        </div>

        {/* Stats */}
        <div className="mt-5 grid grid-cols-4 gap-3">
          <StatCard
            icon={<ShoppingBag className="h-5 w-5 text-accent" />}
            value={data.orders.length}
            label="Total Orders"
            sub="Your custom creations"
            color="bg-accent/10"
          />
          <StatCard
            icon={<Shirt className="h-5 w-5 text-blue-600" />}
            value={totalOutfits}
            label="Total Outfits"
            sub="Across all orders"
            color="bg-blue-50"
          />
          <StatCard
            icon={<Clock className="h-5 w-5 text-amber-600" />}
            value={inProd}
            label="In Production"
            sub="Making great progress"
            color="bg-amber-50"
          />
          <StatCard
            icon={<CheckCircle2 className="h-5 w-5 text-green-600" />}
            value={delivered}
            label="Delivered"
            sub="Ready to wear"
            color="bg-green-50"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-5 grid grid-cols-2 gap-0 rounded-xl overflow-hidden border bg-surface shadow-sm">
        <button
          onClick={() => setDesktopView("orders")}
          className={`flex items-center justify-center gap-2 py-3 text-sm font-semibold transition-colors ${
            desktopView === "orders"
              ? "bg-accent text-accent-foreground"
              : "text-muted hover:bg-surface-secondary"
          }`}
        >
          <ShoppingBag className="h-4 w-4" /> Orders
        </button>
        <button
          onClick={() => setDesktopView("measurements")}
          className={`flex items-center justify-center gap-2 py-3 text-sm font-semibold transition-colors ${
            desktopView === "measurements"
              ? "bg-accent text-accent-foreground"
              : "text-muted hover:bg-surface-secondary"
          }`}
        >
          <Ruler className="h-4 w-4" /> My Measurements
        </button>
      </div>

      {/* Measurements view */}
      {desktopView === "measurements" && (
        <div className="mt-5 rounded-2xl border bg-surface p-6 shadow-sm">
          <ProfileMeasurements measurements={data.measurements} />
        </div>
      )}

      {/* Orders view */}
      {desktopView === "orders" && (
        <div className="mt-5 space-y-5">
          {/* Search & Filter */}
          <div className="flex items-center gap-2 rounded-xl border bg-surface px-3 py-2 shadow-sm">
            <Search className="h-4 w-4 text-muted shrink-0" />
            <Input
              placeholder="Search outfits by name or type..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 min-w-0 border-0 bg-transparent text-sm shadow-none placeholder:text-muted focus-visible:ring-0"
            />
            <div className="h-5 w-px bg-border shrink-0" />
            <SelectField
              value={statusFilter}
              onChange={setStatusFilter}
              className="w-[150px]"
              triggerClassName="h-8 border-0 bg-transparent shadow-none text-sm px-1 shrink-0 focus:ring-0"
              triggerStartContent={<Filter className="h-3.5 w-3.5 text-muted mr-1.5 shrink-0" />}
              placeholder="All Statuses"
              options={[
                { id: "all", textValue: "All Statuses", content: "All Statuses" },
                ...allOutfitStatuses.map((status) => ({
                  id: status,
                  textValue: formatStatus(status),
                  content: formatStatus(status),
                })),
              ]}
            />
            <div className="h-5 w-px bg-border shrink-0" />
            <span className="shrink-0 text-xs text-muted whitespace-nowrap pr-1">
              {filteredOrders.length} order{filteredOrders.length !== 1 ? "s" : ""} · {filteredOrders.reduce((s: number, o: any) => s + o.outfits.length, 0)} outfits
            </span>
          </div>

          {filteredOrders.length === 0 && (
            <div className="rounded-2xl border border-dashed bg-surface px-5 py-14 text-center text-sm text-muted">
              <Shirt className="h-8 w-8 mx-auto mb-3 text-muted/40" />
              <p className="font-medium">No matching outfits found</p>
              <p className="text-xs mt-1">
                Try clearing search terms or selecting a different status filter.
              </p>
            </div>
          )}

          {filteredOrders.map((order: any) => (
            <DesktopOrderCard key={order.id} order={order} token={token} />
          ))}
        </div>
      )}

      {/* Footer */}
      <p className="mt-10 text-center text-xs text-muted">
        Thank you for choosing {data.studio?.name ?? "the studio"} ❤️
        <br />
        <span className="italic">Custom outfits. Timeless stories.</span>
      </p>
    </main>
  );
}
