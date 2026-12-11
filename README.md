# Designer Studio

A multi-tenant management application for designer studios and bridal boutiques. It supports the workflow from customer and order intake through outfit design, production, finishing, delivery, and payments.

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **UI**: React 19, TypeScript, Tailwind CSS 4, HeroUI, React Aria Components, and reusable application components
- **Client data**: TanStack React Query
- **Forms**: React Hook Form + Zod validation
- **Database**: PostgreSQL + Drizzle ORM (`pg`)
- **Authentication**: JWT sessions (`jose`) + bcryptjs password hashes
- **Studio media**: Tenant-specific Cloudinary credentials

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL database
- npm or pnpm

### Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure server environment**:
   Set the master registry connection, encryption key, and JWT secret in `.env.local`:
   ```
   MASTER_DATABASE_URL="postgresql://..."
   ENCRYPTION_KEY="base64-encoded-32-byte-key"
   JWT_SECRET="your-super-secret-jwt-key-change-in-production"
   NEXT_PUBLIC_ENABLE_WHATSAPP_NOTIFICATIONS="false"
   ```
   Set `NEXT_PUBLIC_ENABLE_WHATSAPP_NOTIFICATIONS="false"` to disable the WhatsApp prompt entirely. Omit it or set it to `true` to keep the prompt enabled.

3. **Create and register a studio database**:
   Create an empty PostgreSQL database with your database provider, then enter its connection
   URL in the Owner console when adding a studio. Registration creates the current tenant
   schema and migration baseline automatically before saving the studio. The database user
   must be allowed to create tables, types, indexes, and constraints. The application does
   not create the database itself or accept an existing non-empty database in this flow.
   The application reads each studio's database URL and Cloudinary credentials from the
   encrypted master registry at runtime; it does not use `DATABASE_URL` or `CLOUDINARY_*`
   environment values for requests.

   For subsequent tenant SQL migrations, run `npm run db:migrate:tenants` with
   `MASTER_DATABASE_URL` and `ENCRYPTION_KEY` configured. It applies pending files from
   `migrations/` to every registered studio database, including inactive studios, and exits
   with an error if any studio fails. Run it as a deployment step before deploying app code
   that depends on the schema change. Registering an existing non-empty database is not
   supported by the automatic setup flow; its schema and migration history require a separate
   reviewed process.

   Before enabling the Vercel production build hook, make sure every existing studio has
   accurate migration history. The deployment intentionally fails if a database has no
   migration history instead of replaying old migrations against an unknown schema.

   Vercel uses the `vercel-build` script: production deployments run tenant migrations before
   `next build`, while Preview deployments skip migrations. Configure `MASTER_DATABASE_URL`
   and `ENCRYPTION_KEY` in Vercel's Production environment. Keep the default Vercel build
   command or set a custom Build Command to `npm run vercel-build`. Use backward-compatible
   migrations because the database update happens before the new application build completes.

   See the [Tenant Database Schema and Migration Guide](./docs/DATABASE_MIGRATION_GUIDE.md)
   for the full workflow, migration example, deployment requirements, and recovery guidance.

4. **Seed default users**:
   Set `DATABASE_URL` to the studio database connection string, then run:
   ```bash
   npm run db:seed
   ```

5. **Run development server**:
   ```bash
   npm run dev
   ```

6. Open [http://localhost:4000](http://localhost:4000)

## Application Architecture

The app uses the Next.js App Router for dashboard pages, owner pages, the customer portal, and API route handlers. Dashboard data is fetched through authenticated APIs; TanStack Query manages client-side caching and refetching.

```mermaid
flowchart TD
  Browser[Browser] --> Next[Next.js App Router]
  Next --> Middleware[Middleware: session token check]
  Middleware --> Pages[Dashboard and portal UI]
  Middleware --> API[API route handlers]
  API --> Tenant[Resolve studio from request host]
  Tenant --> Registry[(Master PostgreSQL registry)]
  Tenant --> Context[Per-request tenant context]
  Context --> Auth[JWT session and role permission checks]
  Auth --> Drizzle[Drizzle ORM and tenant connection pool]
  Drizzle --> StudioDB[(Studio PostgreSQL database)]
  Context --> Media[Studio Cloudinary account]
  Owner[Owner console] --> Registry
```

- In hosted environments, the request host is resolved against the master studio registry. Tenant database and Cloudinary credentials are encrypted in that registry and decrypted only on the server.
- A per-request context selects the studio database for application queries. Database pools are cached per studio.
- In local development, setting `DATABASE_URL` enables the local tenant shortcut; `CLOUDINARY_URL` is optional.
- Middleware checks session tokens for protected paths. API guards then authenticate the session and enforce resource/action permissions. Role-specific queries further scope Designer and Master data to assigned outfits.
- The customer portal uses shareable portal tokens. Owner authentication and studio management use the master registry.

See [Application Overview](./docs/APPLICATION_OVERVIEW.md) for user roles and product areas, and the [Outfit Workflow](./docs/OUTFIT_WORKFLOW.md) for the status flowchart.
See the [Application Runtime guide](./docs/APPLICATION_RUNTIME.md) for request routing,
authentication, tenant database selection, portal requests, and media handling.
See the [Complete Application Flow](./docs/COMPLETE_APPLICATION_FLOW.md) for the full
setup, scripts, deployment, tenant, request, and business-data flowcharts.

### Studio registry (initial multi-studio setup)

The owner registry uses a separate PostgreSQL database configured by `MASTER_DATABASE_URL`.
Never expose database URLs or Cloudinary credentials to the browser. The application resolves
the request host to an active studio in the master registry, then uses that studio's database
and Cloudinary credentials for its requests. `MASTER_DATABASE_URL`, `ENCRYPTION_KEY`, and
`JWT_SECRET` remain server environment settings. `DATABASE_URL` is used by database
management scripts and by the local-development tenant shortcut.

Keep these server-only settings in `.env.local` and the Vercel project environment:

```env
MASTER_DATABASE_URL="postgresql://..."
ENCRYPTION_KEY="base64-encoded-32-byte-key"
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
```

For the initial owner setup only, temporarily add these values to `.env.local` (do not deploy
them as runtime environment variables):

```env
OWNER_EMAIL="owner@example.com"
OWNER_PASSWORD_HASH="$2b$12$..."
```

Generate a 32-byte encryption key and a bcrypt owner password hash locally:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
node -e "console.log(require('bcryptjs').hashSync('replace-with-a-strong-password', 12))"
```

Run `npm run db:migrate:master` to create the studio registry and owner account tables, then
run `npm run db:owner:seed` once to copy the configured owner email and bcrypt hash into the
master database. The login flow reads the hash from that database; after seeding, remove
`OWNER_EMAIL` and `OWNER_PASSWORD_HASH` from `.env.local`. The seed command does not overwrite
an existing account.

Start the app after seeding. Sign in at `/owner/login` to manage studios at `/owner`,
add one at `/owner/newStudio`, or edit one at `/owner/editStudio/<studio-id>`. Studio logos and optional separate favicons can be uploaded as PNG, JPEG, or WebP images;
logos are resized and compressed to WebP, while favicons are optimized as PNG. Both are stored
in the master database. The favicon falls back to the studio logo and then `/favicon.png`.
Run `npm run db:migrate:master` to apply master database migrations.
Database and Cloudinary URLs are encrypted with `ENCRYPTION_KEY` before they are stored.
`MASTER_DATABASE_URL` and `ENCRYPTION_KEY` must have the same values across deployments that
read the registry.

Only register a studio after its database schema has been prepared. Login sessions are bound
to the studio that issued them, and studio database/Cloudinary secrets remain server-side.

### Default Credentials

These accounts are created by `npm run db:seed` for a studio database. Change the sample
passwords before using seeded accounts outside a local development environment.

| Role       | Email                   | Password      |
|------------|-------------------------|---------------|
| Admin      | admin@studio.com        | admin123      |
| Reception  | reception@studio.com    | reception123  |
| Designer   | designer@studio.com     | designer123   |
| Master     | master@studio.com       | master123     |

## Roles & Permissions

- **Admin**: Full access to all features
- **Store Manager**: Day-to-day studio operations and production management
- **Reception**: Customer management, orders, appointments, payments
- **Designer**: Outfit design, measurements, references, production release
- **Master**: Production cards, progress updates, dependency management

## Features

- Customer management with order history
- Appointment and consultation tracking
- Order creation with multiple outfits and payment tracking
- Per-outfit independent production workflow
- Measurement recording with reusable templates
- Reference and completion image management, including customer uploads
- Image upload with select/lock workflow
- Production dependency tracking and status history
- Role-based dashboards, reporting, and deadline alerts
- Customer portal with secure shareable links
- Employee attendance, salary, advances, and expenses
- Studio branding and tenant management
- Dark mode support
- Mobile-responsive design

## Production Workflow

```
Reception → Create Customer → Create Order → Add Outfits
→ Designer Consultation → Measurements → Upload References
→ Customer Uploads → Review & Select → Lock References
→ Designer Notes → Dependency Check → Production Ready
→ Release to Production → Master: Pattern Drafting
→ (Optional) Maggam Work → Fabric Cutting → Stitching
→ Production Completed → Trial → (Alteration) → QC
→ Ready for Delivery → Delivered
```

## Project Structure

```
src/
├── app/
│   ├── api/                  # Authenticated and public API route handlers
│   ├── dashboard/            # Studio operations and role-specific pages
│   ├── owner/                # Owner console for studio management
│   ├── login/                # Studio sign-in
│   └── portal/               # Customer-facing order portal
├── components/
│   ├── dashboard/            # Dashboard cards, reports, and deadline views
│   ├── portal/               # Customer portal components
│   ├── ui/                   # Shared UI primitives
│   └── providers.tsx         # React Query, theme, and toast providers
├── lib/
│   ├── db/                   # Drizzle schema and tenant database pools
│   ├── tenant-registry/      # Studio lookup, secrets, branding, and context
│   ├── auth.ts               # JWT session utilities
│   ├── api-guard.ts          # API authentication and permission guards
│   ├── permissions.ts        # Role/resource permission matrix
│   ├── workflow.ts           # Outfit status transitions and preconditions
│   └── validations.ts        # Zod schemas
└── middleware.ts             # Session-token gate for protected routes
scripts/                      # Database migrations and seed commands
migrations/                   # Drizzle migrations for studio databases
```
