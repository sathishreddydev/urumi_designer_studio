import { randomUUID } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import { NextResponse } from "next/server";
import { drizzle } from "drizzle-orm/node-postgres";
import { pushSchema } from "drizzle-kit/api";
import * as tenantSchema from "@/lib/db/schema";
import { decryptTenantSecret, encryptTenantSecret } from "@/lib/tenant-registry/crypto";
import { normalizeCloudinaryUrl, normalizeDomain, normalizePostgresUrl } from "@/lib/tenant-registry/domain";
import { queryMaster } from "@/lib/tenant-registry/db";
import { getStudioFaviconUrl, getStudioLogoUrl } from "@/lib/tenant-registry/logo-data";
import { isOwnerAuthenticated } from "@/lib/tenant-registry/owner-auth";
import { parseStudioAddresses } from "@/lib/tenant-registry/addresses";
import { Client, Pool } from "pg";

export const runtime = "nodejs";
export const maxDuration = 60;

const TENANT_MIGRATIONS_DIR = path.join(process.cwd(), "migrations");
const TENANT_MIGRATION_LOCK_ID = 72491832;

class TenantDatabaseSetupError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "TenantDatabaseSetupError";
  }
}

interface StudioRow {
  id: string;
  name: string;
  domain: string;
  logo_url: string;
  logo_data: Buffer | null;
  favicon_data: Buffer | null;
  active: boolean;
  deactivate_at: Date | null;
  notes: string;
  created_at: Date;
  whatsapp: string | null;
  phone: string | null;
  email: string | null;
  instagram_handle: string | null;
  addresses: string[] | null;
}

type StudioHealthRow = StudioRow & { database_url_encrypted: string };
type StudioHealthResult = {
  row: StudioHealthRow;
  healthy: boolean;
  storageBytes: number | null;
};

async function initializeEmptyTenantDatabase(databaseUrl: string) {
  const migrationFiles = fs
    .readdirSync(TENANT_MIGRATIONS_DIR)
    .filter((filename) => /^\d+_.+\.sql$/i.test(filename))
    .sort();
  if (migrationFiles.length === 0) {
    throw new Error("No tenant migration files were found");
  }

  const client = new Client({
    connectionString: databaseUrl,
    connectionTimeoutMillis: 5_000,
    ssl:
      process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production"
        ? { rejectUnauthorized: true }
        : undefined,
  });

  await client.connect();
  try {
    await client.query("SELECT pg_advisory_lock($1::bigint)", [TENANT_MIGRATION_LOCK_ID]);

    const { rows } = await client.query<{ hasObjects: boolean }>(`
      SELECT
        EXISTS (
          SELECT 1
          FROM pg_class c
          JOIN pg_namespace n ON n.oid = c.relnamespace
          WHERE n.nspname <> 'information_schema'
            AND n.nspname NOT LIKE 'pg_%'
            AND c.relkind IN ('r', 'p', 'v', 'm', 'S', 'f')
        )
        OR EXISTS (
          SELECT 1
          FROM pg_type t
          JOIN pg_namespace n ON n.oid = t.typnamespace
          WHERE n.nspname <> 'information_schema'
            AND n.nspname NOT LIKE 'pg_%'
            AND t.typtype IN ('e', 'd')
        ) AS "hasObjects"
    `);
    if (rows[0]?.hasObjects) {
      throw new TenantDatabaseSetupError(
        "This database is not empty. Use a new empty PostgreSQL database to register a studio.",
        409
      );
    }

    await client.query("BEGIN");
    try {
      const database = drizzle(client);
      const schemaChanges = await pushSchema(tenantSchema, database);
      if (schemaChanges.hasDataLoss) {
        throw new TenantDatabaseSetupError(
          "The tenant schema setup would cause data loss, so registration was stopped.",
          409
        );
      }
      if (schemaChanges.statementsToExecute.length === 0) {
        throw new Error("Schema setup produced no changes for an empty tenant database");
      }

      await schemaChanges.apply();
      await client.query(`
        CREATE TABLE _migrations (
          id SERIAL PRIMARY KEY,
          filename TEXT NOT NULL UNIQUE,
          applied_at TIMESTAMP NOT NULL DEFAULT now()
        )
      `);
      for (const filename of migrationFiles) {
        await client.query("INSERT INTO _migrations (filename) VALUES ($1)", [filename]);
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  } finally {
    await client.end();
  }
}

async function checkStudioHealth(rows: StudioHealthRow[]): Promise<StudioHealthResult[]> {
  const results = new Array<StudioHealthResult>(rows.length);
  let nextIndex = 0;

  const worker = async () => {
    while (nextIndex < rows.length) {
      const index = nextIndex++;
      const row = rows[index];
      try {
        const dbUrl = normalizePostgresUrl(decryptTenantSecret(row.database_url_encrypted));
        const pool = new Pool({
          connectionString: dbUrl,
          max: 1,
          connectionTimeoutMillis: 5_000,
          idleTimeoutMillis: 1_000,
          ssl:
            process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production"
              ? { rejectUnauthorized: true }
              : undefined,
        });
        try {
          const { rows: storageRows } = await pool.query<{ storage_bytes: string }>(
            "SELECT pg_database_size(current_database())::text AS storage_bytes"
          );
          results[index] = { row, healthy: true, storageBytes: Number(storageRows[0].storage_bytes) };
        } catch {
          results[index] = { row, healthy: false, storageBytes: null };
        } finally {
          await pool.end().catch(() => {});
        }
      } catch {
        results[index] = { row, healthy: false, storageBytes: null };
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(3, rows.length) }, () => worker()));
  return results;
}

export async function GET(request: Request) {
  try {
    if (!(await isOwnerAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() ?? "";
    const status = searchParams.get("status") ?? "all";
    const health = searchParams.get("health") ?? "all";
    const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(searchParams.get("limit") ?? "10", 10) || 10));
    const offset = (page - 1) * limit;

    const statusCondition =
      status === "active"
        ? `AND active = true AND (deactivate_at IS NULL OR deactivate_at > NOW())`
        : status === "inactive"
          ? `AND active = false AND (deactivate_at IS NULL OR deactivate_at > NOW())`
          : status === "expired"
            ? `AND deactivate_at IS NOT NULL AND deactivate_at <= NOW()`
            : "";
    const searchParam = search ? `%${search}%` : "";

    const baseWhere = `WHERE (
      $1 = '' OR name ILIKE $1 OR domain ILIKE $1 OR COALESCE(notes, '') ILIKE $1
    ) ${statusCondition}`;

    const filterByHealth = health === "healthy" || health === "unhealthy";
    let healthResults: StudioHealthResult[];
    let total: number;

    if (filterByHealth) {
      const result = await queryMaster<StudioHealthRow>(
        `SELECT id, name, domain, logo_url, logo_data, active, deactivate_at, notes, created_at,
                database_url_encrypted
         FROM tenant_registry_studios
         ${baseWhere}
         ORDER BY created_at DESC`,
        [searchParam]
      );
      const allHealthResults = await checkStudioHealth(result.rows);
      const filteredRows = allHealthResults.filter(({ healthy }) =>
        health === "healthy" ? healthy : !healthy
      );
      total = filteredRows.length;
      healthResults = filteredRows.slice(offset, offset + limit);
    } else {
      const [countResult, studioResult] = await Promise.all([
        queryMaster<{ total: string }>(
          `SELECT COUNT(*)::text AS total
           FROM tenant_registry_studios
           ${baseWhere}`,
          [searchParam]
        ),
        queryMaster<StudioHealthRow>(
          `SELECT id, name, domain, logo_url, logo_data, active, deactivate_at, notes, created_at,
                  database_url_encrypted
           FROM tenant_registry_studios
           ${baseWhere}
           ORDER BY created_at DESC
           LIMIT $2 OFFSET $3`,
          [searchParam, limit, offset]
        ),
      ]);
      total = Number.parseInt(countResult.rows[0]?.total ?? "0", 10);
      healthResults = await checkStudioHealth(studioResult.rows);
    }

    return NextResponse.json({
      studios: healthResults.map(({ row, healthy, storageBytes }) => ({
        id: row.id,
        name: row.name,
        domain: row.domain,
        logoUrl: getStudioLogoUrl(row.logo_url, row.logo_data),
        active: row.active,
        deactivateAt: row.deactivate_at?.toISOString() ?? null,
        notes: row.notes,
        createdAt: row.created_at,
        healthStatus: healthy ? "healthy" : "unhealthy",
        storageBytes,
      })),
      total,
    });
  } catch (error) {
    console.error("Could not list registered studios:", error);
    return NextResponse.json({ error: "Could not load studios" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    if (!(await isOwnerAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const nameValue = formData.get("name");
    const domainValue = formData.get("domain");
    const databaseUrlValue = formData.get("databaseUrl");
    const cloudinaryUrlValue = formData.get("cloudinaryUrl");
    const deactivateAtValue = formData.get("deactivateAt");
    const notesValue = formData.get("notes");
    const whatsappValue = formData.get("whatsapp");
    const phoneValue = formData.get("phone");
    const emailValue = formData.get("email");
    const instagramHandleValue = formData.get("instagramHandle");
    const addressResult = parseStudioAddresses(formData.get("addresses"));
    if (
      typeof nameValue !== "string" ||
      typeof domainValue !== "string" ||
      typeof databaseUrlValue !== "string" ||
      typeof cloudinaryUrlValue !== "string" ||
      (deactivateAtValue !== null && typeof deactivateAtValue !== "string") ||
      (notesValue !== null && typeof notesValue !== "string") ||
      (whatsappValue !== null && typeof whatsappValue !== "string") ||
      (phoneValue !== null && typeof phoneValue !== "string") ||
      (emailValue !== null && typeof emailValue !== "string") ||
      (instagramHandleValue !== null && typeof instagramHandleValue !== "string") ||
      addressResult.error
    ) {
      return NextResponse.json(
        { error: addressResult.error || "All studio fields are required" },
        { status: 400 },
      );
    }

    const name = nameValue.trim();
    if (name.length < 2 || name.length > 120) {
      return NextResponse.json({ error: "Studio name must be 2 to 120 characters" }, { status: 400 });
    }
    const notes = typeof notesValue === "string" ? notesValue.trim() : "";
    if (notes.length > 5000) {
      return NextResponse.json({ error: "Studio notes must be 5000 characters or fewer" }, { status: 400 });
    }

    const whatsapp = typeof whatsappValue === "string" ? whatsappValue.trim() || null : null;
    const phone    = typeof phoneValue    === "string" ? phoneValue.trim()    || null : null;
    const email    = typeof emailValue    === "string" ? emailValue.trim()    || null : null;
    const instagramHandle = typeof instagramHandleValue === "string"
      ? instagramHandleValue.trim().replace(/^@/, "") || null
      : null;

    // Parse deactivateAt if provided
    let deactivateAt: Date | null = null;
    if (deactivateAtValue && deactivateAtValue.trim() !== "") {
      const parsed = new Date(deactivateAtValue);
      if (isNaN(parsed.getTime())) {
        return NextResponse.json({ error: "Invalid deactivation date" }, { status: 400 });
      }
      if (parsed <= new Date()) {
        return NextResponse.json(
          { error: "Deactivation date must be in the future" },
          { status: 400 }
        );
      }
      deactivateAt = parsed;
    }

    let domain: string;
    let logoData: Buffer;
    let faviconData: Buffer | null;
    let databaseUrl: string;
    let cloudinaryUrl: string;
    const { validateLogoUpload, validateFaviconUpload } = await import("@/lib/tenant-registry/logo");
    try {
      domain = normalizeDomain(domainValue);
      logoData = (await validateLogoUpload(formData.get("logo"), true))!;
      faviconData = await validateFaviconUpload(formData.get("favicon"), false);
      databaseUrl = normalizePostgresUrl(databaseUrlValue);
      cloudinaryUrl = normalizeCloudinaryUrl(cloudinaryUrlValue);
    } catch (error) {
      return NextResponse.json(
        {
          error: error instanceof Error ? error.message : "Invalid studio details",
        },
        { status: 400 }
      );
    }

    const { rows: existingDomains } = await queryMaster<{ exists: boolean }>(
      "SELECT EXISTS (SELECT 1 FROM tenant_registry_studios WHERE domain = $1) AS exists",
      [domain]
    );
    if (existingDomains[0]?.exists) {
      return NextResponse.json({ error: "That domain is already registered" }, { status: 409 });
    }

    const databaseUrlEncrypted = encryptTenantSecret(databaseUrl);
    const cloudinaryUrlEncrypted = encryptTenantSecret(cloudinaryUrl);

    try {
      await initializeEmptyTenantDatabase(databaseUrl);
    } catch (error) {
      if (error instanceof TenantDatabaseSetupError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      console.error("Could not initialize tenant database:", error);
      return NextResponse.json(
        {
          error:
            "Could not initialize the tenant database. Verify the connection and ensure its user can create tables, types, and indexes.",
        },
        { status: 400 }
      );
    }

    const { rows } = await queryMaster<StudioRow>(
      `INSERT INTO tenant_registry_studios
         (id, name, domain, logo_url, logo_data, favicon_data, database_url_encrypted, cloudinary_url_encrypted,
          deactivate_at, notes, whatsapp, phone, email, instagram_handle, addresses)
       VALUES ($1, $2, $3, '', $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14::jsonb)
       RETURNING id, name, domain, logo_url, logo_data, favicon_data, active, deactivate_at, notes, created_at,
                 whatsapp, phone, email, instagram_handle, addresses`,
      [randomUUID(), name, domain, logoData, faviconData, databaseUrlEncrypted, cloudinaryUrlEncrypted,
       deactivateAt, notes, whatsapp, phone, email, instagramHandle,
       JSON.stringify(addressResult.addresses ?? [])]
    );

    const studio = rows[0];
    return NextResponse.json({
      studio: {
        id: studio.id,
        name: studio.name,
        domain: studio.domain,
        logoUrl: getStudioLogoUrl(studio.logo_url, studio.logo_data),
        faviconUrl: getStudioFaviconUrl(studio.favicon_data),
        active: studio.active,
        deactivateAt: studio.deactivate_at?.toISOString() ?? null,
        notes: studio.notes,
        createdAt: studio.created_at,
        whatsapp: studio.whatsapp,
        phone: studio.phone,
        email: studio.email,
        instagramHandle: studio.instagram_handle,
        addresses: studio.addresses ?? [],
      },
    }, { status: 201 });
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "23505"
    ) {
      return NextResponse.json({ error: "That domain is already registered" }, { status: 409 });
    }
    console.error("Could not register studio:", error);
    return NextResponse.json({ error: "Could not register studio" }, { status: 500 });
  }
}
