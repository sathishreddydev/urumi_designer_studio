# Complete Application Flow

This is the end-to-end technical map of the Designer Studio application: setup scripts,
database provisioning, build/deployment, request handling, tenant selection, authentication,
business APIs, external media, and response. For deeper detail, see
[Application Runtime](./APPLICATION_RUNTIME.md) and
[Tenant Database Schema and Migration Guide](./DATABASE_MIGRATION_GUIDE.md).
Download the [SVG overview](./COMPLETE_APPLICATION_FLOW.svg) for a standalone visual.

## 1. System architecture at a glance

```mermaid
flowchart LR
  Browser[Browser: staff, customer, owner]
  Vercel[Vercel: Next.js deployment]
  Middleware[Next middleware]
  App[App Router pages and API handlers]
  Master[(Master PostgreSQL registry)]
  Context[Request-scoped tenant context]
  TenantDB[(One PostgreSQL database per studio)]
  Cloudinary[Cloudinary account per studio]
  AI[Configured AI provider]

  Browser -->|HTTPS request: host, path, cookies| Vercel
  Vercel --> Middleware
  Middleware --> App
  App -->|Resolve studio, owner data, branding| Master
  App -->|Decrypt tenant connection details on server| Context
  Context -->|Drizzle db proxy and studio pool| TenantDB
  Context -->|Uploads, deletes, media operations| Cloudinary
  App -->|Measurement scan when configured| AI
  App -->|HTML / JSON / redirect| Vercel
  Vercel --> Browser
```

The master registry is a control-plane database: it identifies studios and holds encrypted
connections/configuration. Tenant databases hold each studio's operational records. The
application server selects the tenant database for a request; it does not combine tenant
data in the master registry.

## 2. First-time environment and database setup

```mermaid
flowchart TD
  A[Install dependencies] --> B[Configure server environment]
  B --> C[Create master PostgreSQL database]
  C --> D[Run master SQL migrations]
  D --> E[Seed owner account]
  E --> F[Owner signs in]
  F --> G[Create empty tenant PostgreSQL database with provider]
  G --> H[Submit Add Studio form]
  H --> I[Server validates fields and owner session]
  I --> J[Connect to tenant database]
  J --> K{Database empty and reachable?}
  K -- No --> L[Reject; no studio record saved]
  K -- Yes --> M[Create schema from current src/lib/db/schema.ts]
  M --> N[Create _migrations and record baseline filenames]
  N --> O{Tenant setup succeeded?}
  O -- No --> P[Rollback tenant schema setup; do not register studio]
  O -- Yes --> Q[Encrypt URLs and save studio in master registry]
  Q --> R[Seed tenant users/templates with db:seed]
```

The Owner flow creates tables and types inside an empty database. It does not create the
PostgreSQL database with the database provider, and it rejects a non-empty database. New
studio registrations receive the current schema from `schema.ts`; historical SQL migrations
are recorded as a baseline rather than replayed against the new database.

## 3. Build, deployment, and scripts

```mermaid
flowchart TD
  Commit[Code change pushed] --> Vercel[Vercel build]
  Vercel --> Env{VERCEL_ENV is production?}
  Env -- Preview / development --> Build[Run npm run build]
  Env -- Production --> Runner[Run db:migrate:tenants]
  Runner --> Registry[Read registered studios from master DB]
  Registry --> Each[Connect to each registered tenant DB sequentially, including inactive studios]
  Each --> Pending[Apply pending root migrations/*.sql and record filenames]
  Pending --> All{Every studio migration succeeded?}
  All -- No --> Fail[Exit non-zero; deployment does not finish]
  All -- Yes --> Build
  Build --> Deploy[Publish Next.js deployment]
```

Production migrations run during the build, before the new application version is built.
They do not run on normal requests or automatically from `next start`. A migration can
already have applied successfully to one tenant before another tenant fails; those successful
changes are not globally rolled back. New application code should therefore use
backward-compatible schema changes.

This build hook migrates tenant databases only. If a change requires a master-registry
schema migration, run `npm run db:migrate:master` against the master database as a separate
controlled deployment/operations step.

Set the Vercel Build Command to `npm run vercel-build` (unless the project is already
configured to use this package script). Production needs `MASTER_DATABASE_URL` and
`ENCRYPTION_KEY`; the application also needs its runtime variables, including `JWT_SECRET`.
Review the migration guide before enabling this build hook for existing tenants.

### Package scripts and database targets

| Command | Purpose and target |
|---|---|
| `npm run dev` | Starts Next.js development server on port 4000. |
| `npm run build` | Builds the Next.js application; does not itself run tenant migrations. |
| `npm run vercel-build` | Runs tenant SQL migrations only for Vercel Production, then runs the app build. |
| `npm start` | Starts the built Next.js server; does not run migrations. |
| `npm run db:generate` | Runs Drizzle Kit migration generation from the configured schema. Review generated output before using it. |
| `npm run db:push` | Pushes `schema.ts` to the single database in `DATABASE_URL`; intended for controlled setup/development, not the all-tenant deployment runner. |
| `npm run db:migrate` | Runs Drizzle Kit's journal-based migrator for the configured database. |
| `npm run db:migrate:sql` | Runs `scripts/run-migrations.ts` against one `DATABASE_URL`, reading root-level tenant SQL files. |
| `npm run db:migrate:tenants` | Reads all studios from `MASTER_DATABASE_URL`, then applies pending root-level tenant SQL migrations to each registered tenant database. |
| `npm run db:migrate:master` | Applies SQL files in `migrations/master/` to the master database and tracks them in `_master_migrations`. |
| `npm run db:owner:seed` | Inserts the initial owner account into the master database from `OWNER_EMAIL` and `OWNER_PASSWORD_HASH`. |
| `npm run db:seed` | Inserts sample staff accounts and measurement templates into the one `DATABASE_URL` database. Change seeded passwords outside local development. |
| `npm run db:studio` | Starts Drizzle Studio for the configured database. |
| `npm run lint` | Runs the configured Next.js lint command. |

`scripts/run-pending-master-migrations.ts` is an additional master-migration script in the
repository; it is not the package script used by `db:migrate:master`. Avoid running
different migration commands against the same target without checking which migration
ledger each command uses.

The tenant runner also accepts
`npm run db:migrate:tenants -- --baseline-studio <studio-id>`. This records filenames
without executing SQL and does not verify schema/data. Use it only after confirming the
database is a new schema initialized from the current `schema.ts`; never use it to bypass a
migration failure.

## 4. Server runtime boot and lifecycle

```mermaid
flowchart TD
  A[Deployment is ready] --> B[Next.js server/function starts]
  B --> C{JWT_SECRET configured?}
  C -- No --> D[Middleware/auth initialization fails]
  C -- Yes --> E[Load Next.js application routes]
  E --> F[Initialize in-process rate-limit maps when imported]
  E --> G[Wait for incoming request]
  G --> H{Database operation needed?}
  H -- No --> I[Return response]
  H -- Yes --> J[Create master pool on first registry query if needed]
  J --> K[Create tenant pool on first tenant query if needed]
  K --> L[Reuse pools while this process instance stays warm]
  I --> G
  L --> G
```

Database pools are lazy and process-local; they are created when the relevant request first
needs the database and can be reused by later requests on that same warm instance. Rate-limit
state is also in memory and local to the process. A cold start starts new local state. The
app does not apply schema migrations during this runtime boot.

The root layout may query the master registry to select studio title/logo metadata from the
incoming host. Tenant page/API work separately resolves the studio and establishes the
request-scoped context described below.

## 5. Normal hosted staff request: browser to database and back

```mermaid
sequenceDiagram
  participant B as Staff browser
  participant MW as Middleware
  participant N as Next.js page/API
  participant MR as Master registry
  participant ALS as Tenant AsyncLocalStorage
  participant DB as Studio tenant DB

  B->>MW: HTTPS request to studio domain with session-token
  MW->>MW: Initial cookie/JWT check for protected route
  MW->>N: Continue
  N->>MR: Normalize Host and find studio
  MR-->>N: Studio status and encrypted DB/media URLs
  N->>N: Check active/deactivation status and decrypt secrets
  N->>N: Get or create studio-specific PostgreSQL pool
  N->>ALS: Run handler inside resolved tenant context
  N->>DB: Verify session and perform authorized Drizzle query
  DB-->>N: Rows / mutation result
  N-->>B: HTML, JSON, redirect, or explicit error
```

The normal staff flow is:

1. **Request enters Next.js.** The host identifies the requested studio. Staff requests to
   protected dashboard/API paths carry an HTTP-only `session-token`.
2. **Middleware performs an initial check.** It handles CORS preflight and public paths,
   verifies JWT signature/expiry for protected paths, and rejects missing/invalid tokens.
   This is not a substitute for route-level authentication or permissions.
3. **Server page/API resolves the tenant.** Tenant-aware server pages and API handlers call
   `runWithTenantHost`/`withTenant`, which normalize the host and look up the studio in the
   master registry.
4. **Studio status is checked.** Unknown domains and inactive/deactivated studios do not
   proceed to tenant queries.
5. **Tenant context is built.** The server decrypts the tenant URLs, gets or creates a pool,
   and stores the studio context in `AsyncLocalStorage` for this request.
6. **Route-level auth runs.** `getSession` verifies the JWT is bound to this studio and
   checks its database session row. `withPermission`/`withAuth` enforce route access where
   used; business rules and assignment scoping are also applied by API/query code.
7. **Data is read or changed.** The shared Drizzle `db` proxy selects the database from the
   active request context. No studio ID is accepted from the browser to choose a database.
8. **Response returns.** The route returns HTML/JSON or an error. The pool can stay cached
   in this server instance, while the request-local tenant context ends.

Different studios may be served concurrently in one process. `AsyncLocalStorage` avoids
using a mutable process-wide "current studio" value.

## 6. Login and staff session lifecycle

```mermaid
flowchart TD
  A[Staff submits email/password] --> B[Middleware allows public login endpoint]
  B --> C[Resolve studio from request host]
  C --> D[Rate limit login by client IP]
  D --> E[Find active user in tenant DB]
  E --> F{Password hash valid?}
  F -- No --> G[Return generic login failure]
  F -- Yes --> H[Insert session row in tenant DB]
  H --> I[Sign JWT with tenant ID and session ID]
  I --> J[Set HTTP-only session-token cookie]
  J --> K[Browser navigates to dashboard]
  K --> L[Future requests pass middleware and tenant session checks]
  L --> M[Logout revokes session row and clears cookie]
```

Middleware verifies the token cryptographically. Tenant-aware authentication additionally
checks the studio binding and stored session's expiration/revocation state, and updates its
last-active timestamp. User roles and permissions are checked in route wrappers, not inferred
from the URL.

## 7. Other request branches

### Owner console

```mermaid
flowchart LR
  Owner[Owner browser] --> MW[Middleware: owner APIs are routed]
  MW --> API[Owner API handler]
  API --> Cookie[Verify owner-token and current owner account]
  Cookie --> Master[(Master registry)]
  Master --> API
  API --> Owner
```

Owner auth is separate from staff auth. Owner studio management APIs verify the `owner-token`
and query the master registry directly. The new-studio registration handler provisions the
empty tenant database before saving encrypted tenant details in the registry.

### Customer portal

```mermaid
flowchart LR
  Customer[Customer browser with portal token] --> MW[Public portal path]
  MW --> API[Portal API handler]
  API --> Host[Resolve studio host]
  Host --> DB[(That studio's tenant DB)]
  API --> Token[Validate token and ownership]
  Token --> Data[Return permitted order/outfit data]
  Data --> Customer
```

Portal links do not use staff sessions. The request host selects the tenant database, then
the portal token is looked up in that tenant. Portal upload/feedback handlers validate that
the requested records belong to the token's customer before they modify data. The specific
rate limits and file rules depend on the endpoint.

### Upload and media operations

```mermaid
flowchart TD
  A[Staff or portal upload request] --> B[Resolve tenant context]
  B --> C[Authenticate/authorize or validate portal token]
  C --> D[Validate file and related record]
  D --> E[Read Cloudinary config from tenant context]
  E --> F[Upload to tenant domain folder]
  F --> G[Store returned URL and metadata in tenant DB]
  G --> H[Return result to caller]
```

Cloudinary API credentials stay server-side. The database stores media URLs and related
metadata. Asset deletion is signed server-side using the current tenant's credentials.

### Local development shortcut

When `NODE_ENV=development` and `DATABASE_URL` is set, tenant resolution uses that local
database instead of host-to-master-registry lookup. Optional local studio display settings
and `CLOUDINARY_URL` are read from development environment variables. This shortcut is not
used by production hosted tenant requests.

## 8. Business-data and client UI flow

```mermaid
flowchart TD
  UI[Next.js dashboard UI] --> Query[TanStack Query request/mutation]
  Query --> API[Next.js API route]
  API --> Tenant[Resolve tenant and request context]
  Tenant --> Guard[Auth, role/permission, assignment, validation]
  Guard --> Service[Business logic and workflow checks]
  Service --> DB[(Tenant DB)]
  DB --> API
  API --> Query
  Query --> Cache[Update or invalidate client query cache]
  Cache --> UI
```

Core records belong to one studio: customers, orders, outfits, payments, measurements,
references, consultations, production history, users/sessions, employees, attendance,
payroll, and expenditures. APIs apply their applicable validation, role permissions,
assignment checks, and workflow transitions before returning results.

The browser's React Query cache is only a UI cache. The server repeats tenant resolution and
security checks for each relevant API request.

## 9. Runtime secrets and process-local state

Typical server-side variables:

- `MASTER_DATABASE_URL` — master studio/owner registry connection.
- `ENCRYPTION_KEY` — 32-byte key used to encrypt/decrypt tenant connection URLs.
- `JWT_SECRET` — signs and verifies owner/staff JWTs; required by app startup/middleware.
- `DATABASE_URL` — local development shortcut or target used by one-database scripts.
- `CLOUDINARY_URL` — optional local development media configuration; hosted studio media
  URLs are stored encrypted in the registry.
- `VERCEL_ENV` — determines whether the Vercel build wrapper runs production migrations.
- `ENV_FILE` — optional env file selector supported by several custom migration scripts.

Never send database URLs, `ENCRYPTION_KEY`, `JWT_SECRET`, or Cloudinary API secrets to the
browser. Tenant PostgreSQL pools and login/portal/upload/AI rate-limit state are
process-local. A cold serverless instance starts with new in-memory state; separate instances
do not share these maps. The current rate limiter is not a distributed limiter.

## 10. Scripts: exact operational purpose

| Script file | Runtime purpose |
|---|---|
| `scripts/vercel-build.ts` | Runs `db:migrate:tenants` when `VERCEL_ENV === "production"`, then invokes the app build. |
| `scripts/run-tenant-migrations.ts` | Reads master registry studios, decrypts tenant URLs, applies pending numbered root migration files sequentially, and reports aggregate failures. |
| `scripts/run-migrations.ts` | Applies root SQL migrations to one `DATABASE_URL`, using that database's `_migrations` ledger. |
| `scripts/run-master-migrations.ts` | Applies `migrations/master/*.sql` to `MASTER_DATABASE_URL`, using `_master_migrations`. |
| `scripts/run-pending-master-migrations.ts` | Alternate/older master migration runner; review its SSL/env handling and ledger behavior before choosing it instead of the package script. |
| `scripts/seed-owner.ts` | Creates the initial owner record in the master registry; does not overwrite an existing account. |
| `scripts/seed.ts` | Seeds default sample staff users and measurement templates into `DATABASE_URL`. |

### Which migration command should I use?

- **A Vercel Production deployment:** `npm run vercel-build`; this invokes the all-tenant
  runner before `next build`.
- **A one-off tenant database selected by `DATABASE_URL`:** `npm run db:migrate:sql`.
- **The master registry:** `npm run db:migrate:master`.
- **A brand-new studio through Owner:** register an empty database; the API initializes its
  schema from `schema.ts` and records its baseline.
- **Do not use `db:push` as the routine production upgrade for all tenants.** It targets
  only the one `DATABASE_URL` configured for Drizzle Kit and cannot perform all historical
  data transformations represented by tenant SQL migrations.

The `db:migrate` Drizzle Kit command is distinct from the project's custom SQL migration
runner. Confirm its configured migration journal/output before using it for an operational
tenant rollout.

## 11. Failure and recovery boundaries

- Unknown host, inactive studio, invalid session, insufficient permission, or invalid portal
  token should be rejected before the relevant business operation.
- A normal tenant DB connection or query failure is reported by the route's error handling;
  the tenant resolver's generic error response is a service-unavailable response.
- In the all-tenant migration runner, each pending SQL migration and its ledger insert use a
  transaction. Failure rolls back that migration on that tenant, but does not roll back
  earlier migrations or other tenants that already succeeded.
- If all-tenant migration fails, fix the underlying schema/data/history issue and rerun after
  review. Do not drop existing objects or mark the whole ledger complete as a shortcut.
- On new-studio provisioning, tenant schema setup completes before the master registry insert.
  If the final registry insert fails after successful tenant setup, the database may remain
  initialized but unregistered; recovery must inspect that specific database before retrying.

For detailed steps and production caveats, refer to
[Tenant Database Schema and Migration Guide](./DATABASE_MIGRATION_GUIDE.md).

## 12. Source-code map

- `src/middleware.ts` — initial request gate and CORS.
- `src/app/layout.tsx` — root layout, providers, and studio metadata lookup.
- `src/app/dashboard/layout.tsx` — dashboard tenant resolution and staff session gate.
- `src/app/owner/layout.tsx` — owner UI shell; owner APIs perform owner-cookie checks.
- `src/lib/tenant-registry/runtime.ts` — hosted/local tenant resolution and `withTenant`.
- `src/lib/tenant-registry/context.ts` — request-scoped studio context.
- `src/lib/tenant-registry/db.ts` — master registry query pool.
- `src/lib/db/index.ts` — tenant database pools and tenant-aware Drizzle proxy.
- `src/lib/db/schema.ts` — current Drizzle tenant schema.
- `src/lib/auth.ts` and `src/lib/tenant-registry/owner-auth.ts` — staff and owner sessions.
- `src/lib/api-guard.ts` and `src/lib/permissions.ts` — API auth and role/action permissions.
- `src/app/api/owner/studios/route.ts` — owner studio registration and empty database setup.
- `src/components/providers.tsx` — React Query and theme providers.
