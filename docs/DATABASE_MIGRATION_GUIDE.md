# Tenant Database Schema and Migration Guide

This guide explains how the application initializes a new studio database and upgrades
existing studio databases. It documents the current implementation; it does not replace
reviewing or testing each migration.

For normal page/API request processing, staff authentication, tenant selection, owner
requests, portal access, and media handling, see the
[Application Runtime guide](./APPLICATION_RUNTIME.md).

## Database layout

- The **master database** stores the studio registry, including each tenant database URL in
  encrypted form.
- Each studio has a separate **tenant database** for its application data.
- Each tenant database has an `_migrations` table that records which numbered SQL migration
  files have been applied.

## Runtime request flow

Tenant database selection happens per request; migrations are not run while serving a normal
request.

1. A tenant-aware API handler or page passes the request host to the tenant resolver.
2. The resolver normalizes the host and looks up the matching studio in the master registry.
   Unknown domains are rejected, and studios that are inactive or past their deactivation
   date are not served.
3. The server decrypts that studio's database and Cloudinary URLs. These credentials stay on
   the server.
4. `getTenantDatabase` reuses or creates a PostgreSQL connection pool for that studio and
   builds a Drizzle database client using the application schema.
5. `AsyncLocalStorage` holds the resolved tenant context for the duration of the request.
   Calls through the shared `db` proxy use the database in that context, so simultaneous
   requests for different studio hosts select their own tenant database.
6. When the request finishes, its context ends. The connection pool can be reused by later
   requests handled by the same server instance.

```mermaid
flowchart TD
  A[Request arrives with studio host] --> B[Middleware checks protected-route session]
  B --> C[Tenant-aware page or API resolves host]
  C --> D[Look up studio in master registry]
  D --> E{Known and active?}
  E -- No --> F[Return domain or inactive-studio error]
  E -- Yes --> G[Decrypt tenant database URL]
  G --> H[Get or create studio connection pool]
  H --> I[Set request-scoped tenant context]
  I --> J[db proxy sends query to selected tenant DB]
  J --> K[Return response; retain reusable pool]
```

In local development, setting `DATABASE_URL` bypasses the master registry lookup and selects
that database directly. Optional local branding and Cloudinary settings are described in
[`runtime.ts`](../src/lib/tenant-registry/runtime.ts). Owner-console endpoints use the master
registry for studio management; they do not use the tenant `db` proxy.

The resolver and request-scoped context are implemented in
[`runtime.ts`](../src/lib/tenant-registry/runtime.ts) and
[`context.ts`](../src/lib/tenant-registry/context.ts). Pool caching and the `db` proxy are in
[`db/index.ts`](../src/lib/db/index.ts).

## Two schema paths

`src/lib/db/schema.ts` and `migrations/*.sql` serve different purposes:

- `schema.ts` describes the current desired database structure.
- Numbered SQL migrations describe ordered changes to databases that already contain data.
  They can also perform data transformations that a table definition cannot express.

### Registering a new studio

Create an empty PostgreSQL database with your database provider first. When the Owner
registers the studio, the application:

1. Connects to the provided database and checks that it has no user tables, views, sequences,
   foreign tables, enum types, or domains.
2. Uses Drizzle Kit to create the current structure from `schema.ts`.
3. Creates `_migrations` and records the existing numbered migration filenames as the
   baseline. It does not replay those historical SQL files against the empty database.
4. Saves the studio in the master registry only after database setup succeeds.

The database user must be allowed to create the schema objects. The application does not
create the database at the provider. The automatic Owner setup rejects non-empty databases;
see [new studio provisioning requirements](./NEW_STUDIO_DATABASE_PROVISIONING.md).

```mermaid
flowchart TD
  A[Create an empty PostgreSQL database] --> B[Submit Add Studio form]
  B --> C{Database is empty and reachable?}
  C -- No --> D[Reject registration; do not alter database]
  C -- Yes --> E[Create current schema from schema.ts]
  E --> F[Record migration baseline in _migrations]
  F --> G{Setup succeeded?}
  G -- No --> H[Rollback tenant setup; do not register studio]
  G -- Yes --> I[Save encrypted database URL in master registry]
```

### Updating existing studios

Changing `schema.ts` alone does not update existing tenant databases. For an existing
studio, add a numbered SQL migration under `migrations/` as well. The production migration
runner applies pending files in filename order and records each successful file in that
studio's `_migrations` table.

```mermaid
flowchart TD
  A[Change schema.ts] --> B[Add numbered SQL migration]
  B --> C[Production Vercel deployment]
  C --> D[Read registered studios from master database]
  D --> E[For each tenant, apply unrecorded SQL migrations]
  E --> F[Record each successful migration]
  F --> G{All tenant migrations succeeded?}
  G -- No --> H[Fail build; do not deploy new app version]
  G -- Yes --> I[Build and deploy app]
```

## Developing a schema change

For example, to add `delivery_instructions` to `orders`:

1. Add the column to the `orders` definition in `src/lib/db/schema.ts`.
2. Add a new migration file using the next available number, for example
   `migrations/0028_add_delivery_instructions.sql`:

   ```sql
   ALTER TABLE orders
     ADD COLUMN IF NOT EXISTS delivery_instructions text;
   ```

3. Review the migration for data safety, correct ordering, and compatibility with the current
   schema. Include explicit data migration SQL when existing data must be transformed.
4. Test against a staging database before production.
5. Deploy the application. The Vercel production build applies the pending migration before
   building the new application version.

Use the next available numeric prefix; the runner selects root-level SQL files matching
`<number>_<name>.sql` and sorts them by filename. Do not edit an already-applied migration
to introduce a new change; add a new migration instead. The bootstrap flow for a brand-new
studio uses the latest `schema.ts` and records all current migration filenames as its
baseline.

### Backward-compatible deployment pattern

Migrations run before the new application version is deployed. The old application may
still be serving requests while the database is being changed. Prefer an expand-and-contract
sequence:

1. Add a nullable column or otherwise make an additive, backward-compatible change.
2. Deploy code that can work with both the old and new database shape.
3. Backfill or transform data in a separately reviewed migration if needed.
4. Remove obsolete columns or add stricter constraints in a later deployment, after no
   running code depends on the old shape.

Avoid destructive changes in the same deployment that first introduces new application
code requiring the changed schema.

## Vercel production setup

The `vercel-build` package script runs `scripts/vercel-build.ts`:

- On a Production deployment, it runs `npm run db:migrate:tenants` and then `npm run build`.
- On Preview deployments, it skips tenant migrations and runs the app build only.
- If any registered studio migration fails, the command exits unsuccessfully and the new app
  build/deployment is stopped. Earlier successful tenant migrations are not automatically
  rolled back.

Configure these values in Vercel's **Production** environment:

- `MASTER_DATABASE_URL` — connection URL for the master registry.
- `ENCRYPTION_KEY` — the same 32-byte key used to encrypt tenant database URLs.

Ensure Vercel's Build Command runs `npm run vercel-build`. The application also requires its
normal runtime settings, including `JWT_SECRET`.

Before enabling the production migration hook, verify every existing studio has a valid,
accurate `_migrations` history. The runner intentionally fails if the history table is
missing or empty; it does not guess which historical SQL was applied.

## Migration runner behavior

`scripts/run-tenant-migrations.ts`:

- Reads all registered studios from the master database, including inactive studios.
- Decrypts each tenant database URL on the server and connects to tenant databases
  sequentially.
- Uses a PostgreSQL advisory lock to prevent concurrent migration runs for the same tenant
  database.
- Skips filenames already recorded in `_migrations`.
- Executes each pending migration and its `_migrations` insert in one transaction. If that
  migration fails, both the SQL changes and its tracking insert are rolled back.
- Continues to report other studio results after one studio fails, then exits with failure
  if any studio failed.

The database schema and migration ledger are separate: the ledger records filenames, not
checksums or a structural comparison against `schema.ts`.

## Existing databases and recovery

Do not delete an existing enum, table, or column just to make a migration pass. A database
can already contain schema objects that its `_migrations` ledger does not record (for
example, if it was previously updated with `db:push`). An “already exists” error indicates
that the database and migration history need to be reconciled.

When this happens:

1. Stop repeated deployments so the same failing migration is not retried blindly.
2. Check the tenant's `_migrations` rows and inspect the relevant database objects and data.
3. Determine whether each pending migration's schema and data effects have already happened.
4. Reconcile only the verified state. Do not baseline the entire database or manually mark
   migrations complete without checking data migrations as well.

The optional baseline command,
`npm run db:migrate:tenants -- --baseline-studio <studio-id>`, records migration filenames
without running their SQL. It does not verify that the database schema or data transformations
match those migrations. Use it only after independent verification, typically for a new
database initialized from the current `schema.ts`.

For a migration failure, check the Vercel build log for the studio name, migration filename,
and PostgreSQL error. A failed migration transaction is rolled back for that tenant; other
migrations that completed earlier or on other studios remain applied.
