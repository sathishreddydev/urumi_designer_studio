import { NextResponse } from "next/server";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { sessions } from "@/lib/db/schema";
import { getSession } from "@/lib/auth";
import { withTenant } from "@/lib/tenant-registry/runtime";
import { z } from "zod";

const revokeSessionsBodySchema = z.object({
  sessionId: z.string().min(1).optional(),
}).strict();

// Helper: only ADMIN can manage sessions
async function requireAdmin() {
  const session = await getSession();
  if (!session) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  if (session.role !== "ADMIN") return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  return { session };
}

export const GET = withTenant(async (
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) => {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await params;
  const activeSessions = await db
    .select({
      id: sessions.id,
      deviceName: sessions.deviceName,
      ipAddress: sessions.ipAddress,
      lastActiveAt: sessions.lastActiveAt,
      createdAt: sessions.createdAt,
    })
    .from(sessions)
    .where(and(
      eq(sessions.userId, id),
      isNull(sessions.revokedAt),
      gt(sessions.expiresAt, new Date()),
    ));

  return NextResponse.json(activeSessions);
});


export const DELETE = withTenant(async (
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) => {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { id } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const parsedBody = revokeSessionsBodySchema.safeParse(body);
  if (!parsedBody.success) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const sessionId = parsedBody.data.sessionId ?? null;
  const currentSessionRevoked =
    auth.session.id === id &&
    (sessionId === null || auth.session.sessionId === sessionId);

  await db
    .update(sessions)
    .set({ revokedAt: new Date() })
    .where(and(
      eq(sessions.userId, id),
      isNull(sessions.revokedAt),
      ...(sessionId ? [eq(sessions.id, sessionId)] : []),
    ));

  // Notify active devices; their session polls also detect revoked rows.
  const { eventBus } = await import("@/lib/events");
  eventBus.emit({
    type: "session_revoked",
    userId: id,
    sessionId: sessionId ?? undefined, // undefined = all sessions for this user
    timestamp: Date.now(),
  });

  const response = NextResponse.json({ success: true, currentSessionRevoked });
  if (currentSessionRevoked) {
    response.cookies.set("session-token", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 0,
      path: "/",
    });
  }
  return response;
});