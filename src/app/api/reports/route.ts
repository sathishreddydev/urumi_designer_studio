import { NextResponse } from "next/server";
import { eq, count, sql, gte, lte, and, ne, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { outfits, orders, customers, payments, employeeSalaryPayments, storeExpenditures } from "@/lib/db/schema";
import { withPermission } from "@/lib/api-guard";

export const GET = withPermission(
  { resource: "customer", action: "read" }, // Admin can view reports
  async (request) => {
    const { searchParams } = new URL(request.url);

    // Prefer explicit from/to ISO params (calendar picker); fall back to legacy `days`
    const fromParam = searchParams.get("from");
    const toParam   = searchParams.get("to");
    const fromDateParam = searchParams.get("fromDate");
    const toDateParam = searchParams.get("toDate");
    const allTime = searchParams.get("allTime") === "1";
    const days      = parseInt(searchParams.get("days") || "30");

    const since = allTime ? undefined : fromParam ? new Date(fromParam) : new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const until = allTime ? undefined : toParam ? new Date(toParam) : new Date();
    const sinceIso = allTime ? undefined : fromDateParam || since?.toISOString().slice(0, 10);
    const untilIso = allTime ? undefined : toDateParam || until?.toISOString().slice(0, 10);

    // Run all queries in parallel
    const [
      totalCustomers,
      totalOutfits,
      outfitsByStatus,
      revenueResult,
      recentOrders,
      salaryResult,
      expenseResult,
      pendingBalanceRows,
    ] = await Promise.all([
      // Customers created in the selected period
      db.select({ count: count() }).from(customers)
        .where(and(
          since ? gte(customers.createdAt, since) : undefined,
          until ? lte(customers.createdAt, until) : undefined
        )),

      // Outfits created in the selected period
      db.select({ count: count() }).from(outfits)
        .where(and(
          since ? gte(outfits.createdAt, since) : undefined,
          until ? lte(outfits.createdAt, until) : undefined
        )),

      // Current status counts for outfits created in the selected period
      db.select({ status: outfits.status, count: count() }).from(outfits)
        .where(and(
          since ? gte(outfits.createdAt, since) : undefined,
          until ? lte(outfits.createdAt, until) : undefined
        ))
        .groupBy(outfits.status),

      // Total revenue in period (sum of payments within the date window)
      db.select({ total: sql<string>`COALESCE(SUM(amount), 0)` })
        .from(payments)
        .where(and(
          since ? gte(payments.createdAt, since) : undefined,
          until ? lte(payments.createdAt, until) : undefined
        )),

      // Orders created in the selected date range
      db.select({ count: count() }).from(orders).where(and(
        since ? gte(orders.createdAt, since) : undefined,
        until ? lte(orders.createdAt, until) : undefined
      )),

      // Total salaries paid in the selected period
      db.select({ total: sql<string>`COALESCE(SUM(gross_amount), 0)` })
        .from(employeeSalaryPayments)
        .where(and(
          since ? gte(employeeSalaryPayments.paidAt, since) : undefined,
          until ? lte(employeeSalaryPayments.paidAt, until) : undefined
        )),

      // Business expenses in the selected period
      db.select({ total: sql<string>`COALESCE(SUM(amount), 0)` })
        .from(storeExpenditures)
        .where(and(
          sinceIso ? gte(storeExpenditures.date, sinceIso) : undefined,
          untilIso ? lte(storeExpenditures.date, untilIso) : undefined
        )),

      // Pending balance for non-Completed orders created in the selected period
      db.select({
        orderId: orders.id,
        estimatedAmount: orders.estimatedAmount,
      })
        .from(orders)
        .where(and(
          ne(orders.status, "Completed"),
          since ? gte(orders.createdAt, since) : undefined,
          until ? lte(orders.createdAt, until) : undefined
        )),
    ]);

    // Outfits by status breakdown
    const statusBreakdown: Record<string, number> = {};
    outfitsByStatus.forEach((s) => { statusBreakdown[s.status] = s.count; });

    // Calculate key metrics
    const totalRevenue = Number(revenueResult[0]?.total || 0);
    const totalSalaries = Number(salaryResult[0]?.total || 0);
    const totalExpenses = Number(expenseResult[0]?.total || 0);

    // For each selected non-Completed order, subtract settled payments from its outfit total
    // (or estimatedAmount when the outfit total is zero).
    let pendingBalance = 0;
    if (pendingBalanceRows.length > 0) {
      const activeOrderIds = pendingBalanceRows.map((r) => r.orderId);

      // Fetch outfit totals for all active orders in one query
      const outfitTotals = await db
        .select({ orderId: outfits.orderId, price: outfits.price, addOns: outfits.addOns })
        .from(outfits)
        .where(inArray(outfits.orderId, activeOrderIds));

      // Fetch settled payments for all active orders in one query
      const settledPayments = await db
        .select({ orderId: payments.orderId, amount: payments.amount })
        .from(payments)
        .where(
          and(
            inArray(payments.orderId, activeOrderIds),
            eq(payments.status, "SETTLED")
          )
        );

      // Build maps for O(1) lookup
      const outfitSumByOrder = new Map<string, number>();
      for (const o of outfitTotals) {
        const prev = outfitSumByOrder.get(o.orderId) ?? 0;
        const price = Number(o.price) || 0;
        const addOnsTotal = ((o.addOns as any[]) || []).reduce(
          (s: number, a: any) => s + (Number(a.price) || 0),
          0
        );
        outfitSumByOrder.set(o.orderId, prev + price + addOnsTotal);
      }

      const paidByOrder = new Map<string, number>();
      for (const p of settledPayments) {
        paidByOrder.set(p.orderId, (paidByOrder.get(p.orderId) ?? 0) + Number(p.amount));
      }

      // Sum up balance across all active orders
      for (const row of pendingBalanceRows) {
        const outfitTotal = outfitSumByOrder.get(row.orderId) ?? 0;
        const estimated = outfitTotal > 0 ? outfitTotal : Number(row.estimatedAmount) || 0;
        const paid = paidByOrder.get(row.orderId) ?? 0;
        const bal = estimated - paid;
        if (bal > 0) pendingBalance += bal;
      }
    }

    return NextResponse.json({
      summary: {
        totalCustomers: totalCustomers[0].count,
        totalOrders: recentOrders[0].count,
        totalOutfits: totalOutfits[0].count,
        totalRevenue,
        ordersInPeriod: recentOrders[0].count,
        totalSalaries,
        totalExpenses,
        pendingBalance,
      },
      statusBreakdown,
      period: {
        from: since?.toISOString() ?? null,
        to: until?.toISOString() ?? null,
      },
    });
  }
);
