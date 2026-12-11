# Application Runtime

This document describes what happens while the app serves a normal request. Database
schema creation and deployment migrations are covered in the
[Tenant Database Schema and Migration Guide](./DATABASE_MIGRATION_GUIDE.md).
For the complete start-to-finish application flow, script catalog, deployment, and tenant
request diagrams, see the [Complete Application Flow](./COMPLETE_APPLICATION_FLOW.md).

## Runtime components

- **Next.js App Router** serves pages and API route handlers.
- **Middleware** performs an initial session-cookie/JWT check for protected dashboard and API
  paths, handles API CORS preflight, and applies configured CORS response headers.
- **Master PostgreSQL registry** stores studio metadata and encrypted tenant database and
  Cloudinary URLs.
- **Tenant PostgreSQL databases** store each studio's users and operational data.
- **Drizzle ORM** provides typed queries over a tenant database connection pool.
- **Cloudinary** stores uploaded studio media using the credentials selected for that tenant.
- **TanStack Query** manages client-side API query and mutation state in the app UI.

## Hosted staff request

```mermaid
sequenceDiagram
  participant B as Browser
  participant M as Next middleware
  participant R as Next page/API route
  participant MR as Master registry
  participant TD as Tenant database

  B->>M: Request with host and session-token cookie
  M->>M: Check cookie/JWT for protected route
  M->>R: Continue request
  R->>MR: Resolve normalized host to studio
  MR-->>R: Studio status and encrypted tenant credentials
  R->>R: Reject unknown/inactive studio; decrypt credentials
  R->>R: Get or create studio-specific DB pool
  R->>R: Set tenant context for this request
  R->>TD: Read/write through shared Drizzle db proxy
  TD-->>R: Query result
  R-->>B: Page or API response
```

### Request handling steps

1. The browser sends the request to the studio's domain. A staff browser request normally
   includes the HTTP-only `session-token` cookie.
2. `src/middleware.ts` checks public paths and API `OPTIONS` preflight requests first. For
   protected dashboard and API paths, it checks that the session token exists and verifies
   its JWT signature/expiry. This is an initial gate, not the complete staff authorization
   check.
3. Tenant-aware server pages and API handlers resolve the request's `Host` header. Most
   tenant-aware API handlers use `withTenant`; API permission guards also use this wrapper.
4. The tenant resolver normalizes the host and queries the master registry for the studio.
   Unknown domains return a not-found response. Inactive studios and studios whose
   deactivation date has passed are rejected.
5. The server decrypts the tenant's database and Cloudinary URLs using `ENCRYPTION_KEY`.
   Credentials are not sent to the browser.
6. `getTenantDatabase` reuses a database client for the studio or creates a PostgreSQL pool
   (maximum five connections per pool in the current implementation).
7. `AsyncLocalStorage` holds the resolved tenant context while the handler runs. The shared
   Drizzle `db` proxy reads the active request's context and directs each query to that
   studio's database.
8. The request returns its page or API response. The pool is cached for reuse by later
   requests on that server instance; request-local tenant context does not carry over to a
   different request.

This request-scoped context is important: separate studio requests can execute concurrently
in the same server process without selecting a database through a shared mutable "current
studio" variable.

## Staff login and authorization

1. The staff submits email and password to `/api/auth/login`.
2. The route resolves the tenant from the request host, rate-limits login attempts per IP,
   finds the user in that tenant database, checks that the account is active, and verifies
   the password hash.
3. A successful login writes a session row to the tenant's `sessions` table and returns a
   signed JWT in an HTTP-only `session-token` cookie. The JWT includes the studio/tenant ID
   and session ID.
4. On protected requests, middleware verifies the JWT cryptographically. Tenant-aware route
   auth then verifies the JWT is bound to the resolved studio and, when it has a session ID,
   checks the session row is active, not revoked, and not expired. Successful checks update
   the session's last-active time.
5. Authenticated API wrappers enforce resource/action permissions. Some data is further
   scoped to outfits assigned to Designer or Master users.
6. Logout revokes the current database session and clears the browser cookie.

The middleware check alone does not grant data access; route authentication and permission
checks remain necessary.

## Owner-console requests

The owner console is separate from studio staff authentication:

- The owner signs in through `/api/owner/auth/login`, which reads the owner account from the
  master registry and sets an HTTP-only `owner-token` cookie.
- Owner API routes check `isOwnerAuthenticated` and query/update the master registry directly.
- Adding a studio initializes an empty tenant database, records its migration baseline, and
  only then saves encrypted connection details in the master registry.
- Owner endpoints do not use the request-scoped tenant `db` proxy for studio management.

The middleware permits the owner endpoints to reach their route handlers; the owner routes
themselves are responsible for checking the owner cookie. See
[`owner-auth.ts`](../src/lib/tenant-registry/owner-auth.ts) and the owner API route handlers
under [`src/app/api/owner`](../src/app/api/owner).

## Customer portal

The customer portal uses a different credential from staff login:

1. The customer opens a URL containing a portal token on the studio's domain.
2. The portal API handler resolves the studio from the request host, then looks up the
   customer by portal token in that studio's database.
3. The portal data endpoint returns customer, order, outfit, measurement, payment, and
   reference information intended for the portal. Routes that configure rate limiting apply
   it per IP; for example, the portal data route and customer upload route have limits.
4. Customer uploads and feedback are validated against the portal token and customer/order
   relationship, then written to the same tenant database. Uploads use that tenant's media
   configuration.

The token is scoped by tenant resolution: the same URL token is looked up only in the
database associated with the incoming studio host.

## Uploads and media

- Staff image/audio upload endpoints require tenant resolution; staff upload routes also use
  authentication and resource/action permission checks where applicable.
- Upload handlers validate request data (including image format and size on the image route)
  before sending media to Cloudinary.
- The upload route reads the Cloudinary credentials from the active tenant context and
  uploads into a folder named for that studio's domain.
- Asset deletion also reads credentials from the active tenant context.
- The media URL is then stored with the corresponding tenant record by the relevant API flow.

Credentials used to sign Cloudinary operations stay on the server. The browser receives
media URLs, not the Cloudinary API secret.

## Client-side data flow

The browser UI calls Next.js API endpoints. TanStack Query is configured in the app's
`Providers` component with a 10-second query stale time, refetch-on-window-focus and
refetch-on-mount enabled, and one retry. Mutations typically invalidate or update the
relevant query keys after a successful API response. Client-side caching is a UI
optimization; the server-side route still performs tenant resolution, authentication, and
authorization on requests.

## Local development

When `NODE_ENV` is `development` and `DATABASE_URL` is set, tenant resolution uses a local
shortcut:

- The app uses that database directly instead of looking up the request host in the master
  registry.
- `LOCAL_STUDIO_NAME` and optional contact/address variables can set local studio display
  context.
- `CLOUDINARY_URL` is optional for local development; a local placeholder is used when it
  is absent or invalid.

Without that shortcut, hosted-style host-to-registry resolution is used. Scripts such as
tenant migration commands read their own configured environment variables and are not normal
request handlers.

## Rate limiting and deployment characteristics

Current login, portal, upload, and AI rate limiters use an in-memory sliding-window map.
State is shared only within one running process and is not durable or coordinated across
serverless instances. It is not a distributed/global rate-limit store.

Tenant connection pools and rate-limit state are also process-local. A cold start creates
new process state; a warm instance can reuse its pools. Deployment-time SQL migrations run
in the Vercel build step, not for each normal application request. See the migration guide
for environment variables, build behavior, and failure handling.

## Key implementation files

- [`middleware.ts`](../src/middleware.ts) — initial cookie/JWT gate and CORS handling.
- [`runtime.ts`](../src/lib/tenant-registry/runtime.ts) — host resolution and `withTenant`.
- [`context.ts`](../src/lib/tenant-registry/context.ts) — request-local tenant state.
- [`db/index.ts`](../src/lib/db/index.ts) — PostgreSQL pools and tenant-aware `db` proxy.
- [`auth.ts`](../src/lib/auth.ts) — staff sessions, tokens, and tenant binding.
- [`api-guard.ts`](../src/lib/api-guard.ts) — route authentication and permission checks.
- [`owner-auth.ts`](../src/lib/tenant-registry/owner-auth.ts) — owner registry authentication.
- [`cloudinary.ts`](../src/lib/cloudinary.ts) — tenant-specific Cloudinary asset operations.
- [`rate-limit.ts`](../src/lib/rate-limit.ts) — current in-memory rate limiters.
- [`providers.tsx`](../src/components/providers.tsx) — React Query and theme providers.
