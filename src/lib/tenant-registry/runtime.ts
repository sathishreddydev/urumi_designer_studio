import { NextResponse } from "next/server";
import { getTenantDatabase } from "@/lib/db";
import { decryptTenantSecret } from "@/lib/tenant-registry/crypto";
import { runWithTenantContext, type TenantContext } from "@/lib/tenant-registry/context";
import { normalizeCloudinaryUrl, normalizeDomain, normalizePostgresUrl } from "@/lib/tenant-registry/domain";
import { getStudioLogoUrl } from "@/lib/tenant-registry/logo-data";
import { queryMaster } from "@/lib/tenant-registry/db";

interface TenantRow {
  id: string;
  name: string;
  domain: string;
  logo_url: string;
  logo_data: Buffer | null;
  active: boolean;
  deactivate_at: Date | null;
  database_url_encrypted: string;
  cloudinary_url_encrypted: string;
}

export class TenantResolutionError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "TenantResolutionError";
  }
}

export class InactiveStudioError extends TenantResolutionError {
  constructor() {
    super("This domain is inactive. Please contact the team for assistance.", 403);
    this.name = "InactiveStudioError";
  }
}

/**
 * In local development, bypass the master DB lookup entirely.
 * Set these in .env.local to use them directly:
 *   DATABASE_URL      – the tenant Neon (or local) postgres URL
 *   CLOUDINARY_URL    – cloudinary://key:secret@cloud_name  (optional; uploads are skipped if absent)
 *   LOCAL_STUDIO_NAME – display name shown in the UI  (default: "Local Studio")
 */
function resolveLocalTenantContext(): TenantContext | null {
  if (process.env.NODE_ENV !== "development") return null;
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) return null;

  const cloudinaryRaw = process.env.CLOUDINARY_URL ?? "cloudinary://local:local@local";
  let cloudinary: TenantContext["cloudinary"];
  try {
    const url = new URL(normalizeCloudinaryUrl(cloudinaryRaw));
    cloudinary = {
      cloudName: url.hostname,
      apiKey: decodeURIComponent(url.username),
      apiSecret: decodeURIComponent(url.password),
    };
  } catch {
    cloudinary = { cloudName: "local", apiKey: "local", apiSecret: "local" };
  }

  const tenantDbUrl = normalizePostgresUrl(databaseUrl);
  return {
    id: "local",
    name: process.env.LOCAL_STUDIO_NAME ?? "Local Studio",
    domain: "localhost",
    logoUrl: "",
    deactivateAt: null,
    db: getTenantDatabase("local", tenantDbUrl),
    cloudinary,
  };
}

async function resolveTenantContext(host: string | null): Promise<TenantContext> {
  // ── local dev shortcut ──────────────────────────────────────────────────
  const localCtx = resolveLocalTenantContext();
  if (localCtx) return localCtx;
  // ────────────────────────────────────────────────────────────────────────

  if (!host) {
    throw new TenantResolutionError("Request host is missing", 400);
  }

  let domain: string;
  try {
    domain = normalizeDomain(host);
  } catch {
    throw new TenantResolutionError("Unrecognized studio domain", 404);
  }

  const { rows } = await queryMaster<TenantRow>(
    `SELECT id, name, domain, logo_url, logo_data, active, deactivate_at, database_url_encrypted, cloudinary_url_encrypted
     FROM tenant_registry_studios
     WHERE domain = $1
     LIMIT 1`,
    [domain]
  );
  const studio = rows[0];
  if (!studio) {
    throw new TenantResolutionError("Unrecognized studio domain", 404);
  }

  // Inactive either by manual flag or by scheduled deactivation date being reached
  const scheduledInactive = studio.deactivate_at !== null && new Date() >= new Date(studio.deactivate_at);
  if (!studio.active || scheduledInactive) {
    throw new InactiveStudioError();
  }

  const databaseUrl = normalizePostgresUrl(
    decryptTenantSecret(studio.database_url_encrypted)
  );
  const cloudinaryUrl = new URL(
    normalizeCloudinaryUrl(decryptTenantSecret(studio.cloudinary_url_encrypted))
  );

  return {
    id: studio.id,
    name: studio.name,
    domain: studio.domain,
    logoUrl: getStudioLogoUrl(studio.logo_url, studio.logo_data),
    deactivateAt: studio.deactivate_at ? studio.deactivate_at.toISOString() : null,
    db: getTenantDatabase(studio.id, databaseUrl),
    cloudinary: {
      cloudName: cloudinaryUrl.hostname,
      apiKey: decodeURIComponent(cloudinaryUrl.username),
      apiSecret: decodeURIComponent(cloudinaryUrl.password),
    },
  };
}

export async function runWithTenantRequest<T>(
  request: Request,
  callback: () => T
): Promise<T> {
  return runWithTenantHost(request.headers.get("host"), callback);
}

export async function runWithTenantHost<T>(
  host: string | null,
  callback: () => T
): Promise<T> {
  const context = await resolveTenantContext(host);
  return runWithTenantContext(context, callback);
}

export function withTenant<Args extends [Request, ...unknown[]]>(
  handler: (...args: Args) => Promise<Response>
) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await runWithTenantRequest(args[0], () => handler(...args));
    } catch (error) {
      if (error instanceof TenantResolutionError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      console.error("Tenant request failed:", error);
      return NextResponse.json({ error: "Studio service is unavailable" }, { status: 503 });
    }
  };
}
