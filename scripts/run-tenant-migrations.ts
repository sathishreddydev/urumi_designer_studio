import { Client } from "pg";
import * as fs from "node:fs";
import * as path from "node:path";
import * as dotenv from "dotenv";
import { decryptTenantSecret } from "../src/lib/tenant-registry/crypto";
import { normalizePostgresUrl } from "../src/lib/tenant-registry/domain";

const envFile = process.env.ENV_FILE || ".env.local";
dotenv.config({ path: envFile });

const MIGRATIONS_DIR = path.join(process.cwd(), "migrations");
const MIGRATION_LOCK_ID = 72491832;
const useSsl =
  process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production";

type StudioRow = {
  id: string;
  name: string;
  database_url_encrypted: string;
};

function createTenantClient(databaseUrl: string) {
  return new Client({
    connectionString: normalizePostgresUrl(databaseUrl),
    ssl: useSsl ? { rejectUnauthorized: true } : undefined,
  });
}

async function baselineStudioMigrations(studio: StudioRow, files: string[]) {
  const databaseUrl = normalizePostgresUrl(decryptTenantSecret(studio.database_url_encrypted));
  const client = createTenantClient(databaseUrl);

  await client.connect();
  try {
    await client.query("SELECT pg_advisory_lock($1::bigint)", [MIGRATION_LOCK_ID]);
    await client.query(`
      CREATE TABLE IF NOT EXISTS _migrations (
        id SERIAL PRIMARY KEY,
        filename TEXT NOT NULL UNIQUE,
        applied_at TIMESTAMP NOT NULL DEFAULT now()
      )
    `);

    const { rows } = await client.query<{ filename: string }>(
      "SELECT filename FROM _migrations"
    );
    if (rows.length > 0) {
      throw new Error("Cannot baseline a database that already has migration history");
    }

    await client.query("BEGIN");
    try {
      for (const filename of files) {
        await client.query("INSERT INTO _migrations (filename) VALUES ($1)", [filename]);
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }

    console.log(`  Baseline recorded for ${files.length} migration(s); no SQL was executed`);
  } finally {
    await client.end();
  }
}

async function runStudioMigrations(studio: StudioRow, files: string[]) {
  const databaseUrl = decryptTenantSecret(studio.database_url_encrypted);
  const client = createTenantClient(databaseUrl);

  await client.connect();
  try {
    await client.query("SELECT pg_advisory_lock($1::bigint)", [MIGRATION_LOCK_ID]);
    const { rows: migrationTable } = await client.query<{ exists: boolean }>(
      "SELECT to_regclass('_migrations') IS NOT NULL AS exists"
    );
    if (!migrationTable[0]?.exists) {
      throw new Error("Migration history is not initialized; baseline this database after verifying its schema");
    }

    const { rows } = await client.query<{ filename: string }>(
      "SELECT filename FROM _migrations"
    );
    if (rows.length === 0) {
      throw new Error("Migration history is empty; baseline this database after verifying its schema");
    }

    const applied = new Set(rows.map((row) => row.filename));
    let migrated = 0;
    let skipped = 0;

    for (const filename of files) {
      if (applied.has(filename)) {
        skipped++;
        continue;
      }

      const migrationSql = fs.readFileSync(path.join(MIGRATIONS_DIR, filename), "utf8");
      const hasExplicitTransaction = /^\s*(?:--[^\r\n]*\r?\n|\s)*BEGIN\s*;/i.test(migrationSql);

      console.log(`  Applying ${filename}`);
      if (hasExplicitTransaction) {
        await client.query(migrationSql);
        await client.query("INSERT INTO _migrations (filename) VALUES ($1)", [filename]);
      } else {
        await client.query("BEGIN");
        try {
          await client.query(migrationSql);
          await client.query("INSERT INTO _migrations (filename) VALUES ($1)", [filename]);
          await client.query("COMMIT");
        } catch (error) {
          await client.query("ROLLBACK");
          throw error;
        }
      }
      migrated++;
    }

    console.log(`  Complete: ${migrated} applied, ${skipped} already applied`);
  } finally {
    await client.end();
  }
}

async function run() {
  const args = process.argv.slice(2);
  let baselineStudioId: string | undefined;
  if (args.length > 0) {
    if (args.length !== 2 || args[0] !== "--baseline-studio" || !args[1]) {
      throw new Error("Usage: run-tenant-migrations.ts [--baseline-studio <studio-id>]");
    }
    baselineStudioId = args[1];
  }

  const masterDatabaseUrl = process.env.MASTER_DATABASE_URL;
  if (!masterDatabaseUrl) {
    throw new Error("MASTER_DATABASE_URL is required");
  }

  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((filename) => /^\d+_.+\.sql$/i.test(filename))
    .sort();
  if (files.length === 0) {
    throw new Error(`No tenant SQL migrations found in ${MIGRATIONS_DIR}`);
  }

  const masterClient = new Client({
    connectionString: normalizePostgresUrl(masterDatabaseUrl),
    ssl: useSsl ? { rejectUnauthorized: true } : undefined,
  });

  const failures: string[] = [];
  await masterClient.connect();
  try {
    const { rows: studios } = await masterClient.query<StudioRow>(`
      SELECT id, name, database_url_encrypted
      FROM tenant_registry_studios
      ORDER BY id
    `);

    if (studios.length === 0) {
      throw new Error("No studios are registered in the master database");
    }

    if (baselineStudioId) {
      const studio = studios.find((item) => item.id === baselineStudioId);
      if (!studio) {
        throw new Error(`Studio not found in master registry: ${baselineStudioId}`);
      }
      console.log(`Recording migration baseline for ${studio.name} (${studio.id})`);
      await baselineStudioMigrations(studio, files);
      return;
    }

    console.log(`Applying tenant migrations to ${studios.length} studio database(s)`);
    for (const studio of studios) {
      console.log(`\nStudio: ${studio.name} (${studio.id})`);
      try {
        await runStudioMigrations(studio, files);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        failures.push(`${studio.name} (${studio.id}): ${message}`);
        console.error(`  Failed: ${message}`);
      }
    }
  } finally {
    await masterClient.end();
  }

  if (failures.length > 0) {
    throw new Error(`Tenant migrations failed for ${failures.length} studio(s):\n${failures.join("\n")}`);
  }

  console.log("\nAll studio databases are up to date.");
}

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
