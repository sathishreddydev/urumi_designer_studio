import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { customers, orders, outfits } from "@/lib/db/schema";
import { eq, count, gte, lte, and, inArray } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { withTenant } from "@/lib/tenant-registry/runtime";
import { IN_PROGRESS_ORDER_STATUSES } from "@/lib/order-statuses";

export const GET = withTenant(async (request: Request) => {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const since = from ? new Date(from) : undefined;
  const until = to ? new Date(to) : undefined;

  if (session.role === "ADMIN" || session.role === "STORE_MANAGER" || session.role === "RECEPTION") {
    const [{ total: totalCustomers }] = await db.select({ total: count() }).from(customers).where(and(
      since ? gte(customers.createdAt, since) : undefined,
      until ? lte(customers.createdAt, until) : undefined
    ));
    const [{ total: inProgressOrders }] = await db
      .select({ total: count() })
      .from(orders)
      .where(and(
        inArray(orders.status, [...IN_PROGRESS_ORDER_STATUSES]),
        since ? gte(orders.createdAt, since) : undefined,
        until ? lte(orders.createdAt, until) : undefined
      ));

    const statusCounts = await db
      .select({ status: outfits.status, count: count() })
      .from(outfits)
      .where(and(
        since ? gte(outfits.createdAt, since) : undefined,
        until ? lte(outfits.createdAt, until) : undefined
      ))
      .groupBy(outfits.status);

    const counts: Record<string, number> = {};
    statusCounts.forEach((s) => { counts[s.status] = s.count; });

    return NextResponse.json({
      role: session.role,
      name: session.name,
      customers: totalCustomers,
      inProgressOrders,
      totalOutfits: statusCounts.reduce((sum, s) => sum + s.count, 0),
      productionReady: counts["PRODUCTION_READY"] || 0,
      inProduction:
        (counts["PATTERN_DRAFTING"] || 0) +
        (counts["MAGGAM_WORK"] || 0) +
        (counts["MAGGAM_REVIEW"] || 0) +
        (counts["MAGGAM_REVIEWED"] || 0) +
        (counts["FABRIC_CUTTING"] || 0) +
        (counts["STITCHING"] || 0),
      productionCompleted: counts["PRODUCTION_COMPLETED"] || 0,
      pendingTrials: counts["TRIAL"] || 0,
      alterations: counts["ALTERATION"] || 0,
      qc: counts["QC"] || 0,
      readyForDelivery: counts["READY_FOR_DELIVERY"] || 0,
      delivered: counts["DELIVERED"] || 0,
    });
  }

  if (session.role === "DESIGNER") {
    const statusCounts = await db
      .select({ status: outfits.status, count: count() })
      .from(outfits)
      .where(and(
        eq(outfits.designerId, session.id),
        since ? gte(outfits.createdAt, since) : undefined,
        until ? lte(outfits.createdAt, until) : undefined
      ))
      .groupBy(outfits.status);

    const counts: Record<string, number> = {};
    statusCounts.forEach((s) => { counts[s.status] = s.count; });

    return NextResponse.json({
      role: session.role,
      name: session.name,
      // Design phase
      unstarted:           counts["DRAFT"] || 0,
      inDesign:            counts["DESIGN_IN_PROGRESS"] || 0,
      waitingReferences:   counts["WAITING_FOR_REFERENCES"] || 0,
      waitingDependencies: counts["WAITING_FOR_DEPENDENCIES"] || 0,
      // Released to production
      productionReleased:  counts["PRODUCTION_READY"] || 0,
      // Post-production (designer handles these)
      maggamReview:        counts["MAGGAM_REVIEW"] || 0,
      maggamReviewed:      counts["MAGGAM_REVIEWED"] || 0,
      productionCompleted: counts["PRODUCTION_COMPLETED"] || 0,
      trials:              counts["TRIAL"] || 0,
      alterations:         counts["ALTERATION"] || 0,
      qc:                  counts["QC"] || 0,
      // Done
      readyForDelivery:    counts["READY_FOR_DELIVERY"] || 0,
    });
  }

  if (session.role === "MASTER") {
    const statusCounts = await db
      .select({ status: outfits.status, count: count() })
      .from(outfits)
      .where(and(
        eq(outfits.masterId, session.id),
        since ? gte(outfits.createdAt, since) : undefined,
        until ? lte(outfits.createdAt, until) : undefined
      ))
      .groupBy(outfits.status);

    const counts: Record<string, number> = {};
    statusCounts.forEach((s) => { counts[s.status] = s.count; });

    return NextResponse.json({
      role: session.role,
      name: session.name,
      // Queued — ready and waiting for this master to start
      productionReady: counts["PRODUCTION_READY"] || 0,
      // Active production stages
      patternDrafting: counts["PATTERN_DRAFTING"] || 0,
      maggamWork: counts["MAGGAM_WORK"] || 0,
      maggamReview: counts["MAGGAM_REVIEW"] || 0,
      maggamReviewed: counts["MAGGAM_REVIEWED"] || 0,
      fabricCutting: counts["FABRIC_CUTTING"] || 0,
      stitching: counts["STITCHING"] || 0,
      // Done — waiting for designer QC
      productionCompleted: counts["PRODUCTION_COMPLETED"] || 0,
      // Fully delivered outfits assigned to this master
      delivered: counts["DELIVERED"] || 0,
      // Active = outfits the master is actively working on (excludes PRODUCTION_READY queue and completed)
      totalActive:
        (counts["PATTERN_DRAFTING"] || 0) +
        (counts["MAGGAM_WORK"] || 0) +
        (counts["MAGGAM_REVIEW"] || 0) +
        (counts["MAGGAM_REVIEWED"] || 0) +
        (counts["FABRIC_CUTTING"] || 0) +
        (counts["STITCHING"] || 0),
    });
  }

  return NextResponse.json({ role: session.role, name: session.name });
});
