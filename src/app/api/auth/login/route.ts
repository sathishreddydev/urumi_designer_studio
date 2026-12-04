import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { createSession, createToken } from "@/lib/auth";
import { SESSION_DURATION_SECONDS, SESSION_SHORT_DURATION_SECONDS } from "@/lib/session-config";
import { loginSchema } from "@/lib/validations";
import { loginLimiter, getClientIp } from "@/lib/rate-limit";
import { withTenant } from "@/lib/tenant-registry/runtime";

export const POST = withTenant(async (request: Request) => {
  try {
    // Rate limiting
    const ip = getClientIp(request);
    const { allowed, remaining, resetMs } = loginLimiter.check(ip);
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": String(Math.ceil(resetMs / 1000)),
            "X-RateLimit-Remaining": "0",
          },
        }
      );
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 400 });
    }

    const { email, password, rememberMe } = parsed.data;

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);

    if (!user || !user.active) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const sessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    } as const;
    const duration = rememberMe ? SESSION_DURATION_SECONDS : SESSION_SHORT_DURATION_SECONDS;
    const { sessionId, expiresAt } = await createSession(sessionUser, request, duration);
    const token = await createToken(sessionUser, sessionId);

    const response = NextResponse.json({ success: true });
    response.cookies.set("session-token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      // No maxAge when unchecked — becomes a session cookie that dies when the browser closes
      ...(rememberMe ? { maxAge: duration } : {}),
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
});
