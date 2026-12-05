import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { orders, customers, payments, outfits } from "@/lib/db/schema";
import { eq, ilike, or, count, desc, and, sum, inArray, sql, ne } from "drizzle-orm";
import { withPermission } from "@/lib/api-guard";
import { eventBus } from "@/lib/events";
import { orderSchema } from "@/lib/validations";
import { generateOrderNumber } from "@/lib/utils";
import { IN_PROGRESS_ORDER_STATUSES } from "@/lib/order-statuses";

const PRODUCTION_ORDER_STATUSES = [
  "Production Ready",
  "Waiting For Dependencies",
  "In Production",
];

export const GET = withPermission(
  { resource: "order", action: "read" },
  async (request) => {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const statusFilters = status.split(",").filter((value) => value && value !== "all");
    const paymentFilter = searchParams.get("payment") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "25");
    const offset = (page - 1) * limit;

    const outfitTotal = sql<number>`(
      SELECT COALESCE(SUM(
        COALESCE(${outfits.price}, 0) + COALESCE((
          SELECT SUM(COALESCE((addon.value ->> 'price')::numeric, 0))
          FROM jsonb_array_elements(COALESCE(${outfits.addOns}, '[]'::jsonb)) AS addon(value)
        ), 0)
      ), 0)
      FROM ${outfits}
      WHERE ${outfits.orderId} = ${orders.id}
    )`;
    const settledPayments = sql<number>`(
      SELECT COALESCE(SUM(${payments.amount}), 0)
      FROM ${payments}
      WHERE ${payments.orderId} = ${orders.id}
        AND ${payments.status} = 'SETTLED'
    )`;
    const orderTotal = sql<number>`CASE
      WHEN ${outfitTotal} > 0 THEN ${outfitTotal}
      ELSE COALESCE(${orders.estimatedAmount}, 0)
    END`;
    const pendingBalance = sql<number>`GREATEST(${orderTotal} - ${settledPayments}, 0)`;

    const conditions: any[] = [];
    if (search) {
      conditions.push(
        or(
          ilike(orders.orderNumber, `%${search}%`),
          ilike(customers.name, `%${search}%`),
          ilike(customers.mobile, `%${search}%`)
        )
      );
    }
    const resolvedStatuses = [
      ...new Set(
        statusFilters.flatMap((value) => {
          if (value === "In Progress") return IN_PROGRESS_ORDER_STATUSES;
          if (value === "production") return PRODUCTION_ORDER_STATUSES;
          return [value];
        })
      ),
    ];
    if (resolvedStatuses.length > 0) {
      conditions.push(inArray(orders.status, resolvedStatuses));
    }
    if (paymentFilter === "paid") {
      conditions.push(sql`${settledPayments} > 0`);
    } else if (paymentFilter === "balance") {
      conditions.push(
        and(ne(orders.status, "Completed"), sql`${pendingBalance} > 0`)
      );
    }
    const condition = conditions.length > 0 ? and(...conditions) : undefined;

    const ordersList = await db
      .select({ order: orders })
      .from(orders)
      .innerJoin(customers, eq(orders.customerId, customers.id))
      .where(condition)
      .orderBy(desc(orders.orderDate), desc(orders.createdAt))
      .limit(limit)
      .offset(offset)
      .then((rows) => rows.map((r) => r.order));

    // Enrich with customer names and payment totals
    const enriched = await Promise.all(
      ordersList.map(async (order) => {
        const [cust] = await db
          .select({ id: customers.id, name: customers.name, mobile: customers.mobile, linkedCustomerId: customers.linkedCustomerId })
          .from(customers)
          .where(eq(customers.id, order.customerId))
          .limit(1);
        const [linkedCustomer] = cust?.linkedCustomerId
          ? await db
              .select({ mobile: customers.mobile })
              .from(customers)
              .where(eq(customers.id, cust.linkedCustomerId))
              .limit(1)
          : [null];
        const [paymentResult] = await db
          .select({ totalPaid: sum(payments.amount) })
          .from(payments)
          .where(and(eq(payments.orderId, order.id), eq(payments.status, "SETTLED")));
        return {
          ...order,
          customerName: cust?.name || "",
          customerMobile:
            cust?.mobile && !cust.mobile.startsWith("no-phone_")
              ? cust.mobile
              : linkedCustomer?.mobile && !linkedCustomer.mobile.startsWith("no-phone_")
                ? `${linkedCustomer.mobile} (linked customer)`
                : "No phone",
          totalPaid: paymentResult?.totalPaid ? Number(paymentResult.totalPaid) : 0,
        };
      })
    );

    const matchingOrderStats = db
      .select({
        status: orders.status,
        estimatedAmount: orders.estimatedAmount,
        outfitTotal: outfitTotal.as("outfit_total"),
        settledPayments: settledPayments.as("settled_payments"),
      })
      .from(orders)
      .innerJoin(customers, eq(orders.customerId, customers.id))
      .where(condition)
      .as("matching_order_stats");

    const [totals] = await db
      .select({
        total: count(),
        inProgressCount: sum(sql<number>`CASE
          WHEN ${inArray(matchingOrderStats.status, [...IN_PROGRESS_ORDER_STATUSES])} THEN 1
          ELSE 0
        END`),
        totalRevenue: sum(matchingOrderStats.settledPayments),
        pendingBalance: sum(sql<number>`CASE
          WHEN ${matchingOrderStats.status} <> 'Completed' THEN GREATEST(
            CASE
              WHEN ${matchingOrderStats.outfitTotal} > 0 THEN ${matchingOrderStats.outfitTotal}
              ELSE COALESCE(${matchingOrderStats.estimatedAmount}, 0)
            END - ${matchingOrderStats.settledPayments},
            0
          )
          ELSE 0
        END`),
      })
      .from(matchingOrderStats);

    return NextResponse.json({
      orders: enriched,
      total: totals.total,
      inProgressCount: Number(totals.inProgressCount || 0),
      page,
      limit,
      totalRevenue: Number(totals.totalRevenue || 0),
      pendingBalance: Number(totals.pendingBalance || 0),
    });
  }
);

export const POST = withPermission(
  { resource: "order", action: "create" },
  async (request) => {
    const body = await request.json();
    const parsed = orderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    let order: any;
    let retries = 3;
    while (retries > 0) {
      try {
        [order] = await db
          .insert(orders)
          .values({
            orderNumber: generateOrderNumber(),
            customerId: parsed.data.customerId,
            deliveryDate: parsed.data.deliveryDate ? new Date(parsed.data.deliveryDate) : null,
            trialDate: parsed.data.trialDate ? new Date(parsed.data.trialDate) : null,
            estimatedAmount: parsed.data.estimatedAmount ? String(parsed.data.estimatedAmount) : null,
            advanceAmount: parsed.data.advanceAmount ? String(parsed.data.advanceAmount) : null,
            notes: parsed.data.notes,
          })
          .returning();
        break;
      } catch (err: any) {
        retries--;
        if (retries === 0 || !err.message?.includes("unique")) {
          throw err;
        }
      }
    }

    // Emit event
    eventBus.emit({ type: "order_updated", orderId: order.id, customerId: parsed.data.customerId, timestamp: Date.now() });

    // Note: advance payments should be recorded explicitly via the /api/payments
    // endpoint to avoid duplicate records and to allow the client to provide
    // payment `method` and `notes`. Previous behaviour auto-inserted a payment
    // here which caused duplicates when the client also created the payment.

    return NextResponse.json(order, { status: 201 });
  }
);
