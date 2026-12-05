# Application Overview

Designer Studio is a multi-tenant operations app for designer studios and bridal boutiques. It brings customer and order management, outfit design, production tracking, finishing, delivery, and studio administration into one workflow.

## Core concepts

- **Customer**: A studio customer, with contact information, measurements, and order history.
- **Order**: A customer engagement that can contain multiple outfits, scheduled dates, and payments.
- **Outfit**: An independently tracked garment with its own status, assigned designer and production master, references, dependencies, measurements, and dates.
- **Studio**: A tenant with its own operational database, users, and media configuration.

The typical data relationship is:

```text
Studio → Customers → Orders → Outfits
                          ├── Payments
                          └── Outfit references, dependencies, and production history
```

## User roles

| Role | Main responsibilities |
|---|---|
| **Admin** | Manage studio operations, users, employees, finances, reports, and production workflow. |
| **Store Manager** | Manage day-to-day customer, order, outfit, payment, and production operations. |
| **Reception** | Handle customer and order intake, appointments, payments, and delivery handoff. |
| **Designer** | Manage assigned outfits, measurements, design references, dependencies, and post-production steps. |
| **Master** | Work on assigned production outfits, manage production dependencies, and update production stages. |

Available actions are enforced by the API permission matrix; assignment-based queries further scope Designer and Master views to their outfits.

## Main application areas

- **Dashboard**: Role-specific overview cards, pipeline summaries, business reporting where permitted, and deadlines/trials. The optional date range filters dashboard data.
- **Customers and orders**: Customer profiles, order history, multiple outfits per order, payment tracking, and invoices.
- **Outfits and design**: Garment details, customer measurements, designer notes, references, image selection and locking, and customer uploads through the portal.
- **Production**: Assignment, material/dependency tracking, status transitions, bulk updates, and production history.
- **Finishing and delivery**: Trials, alterations, quality control, completion images, ready-for-delivery status, and delivery completion.
- **Studio administration**: Employee records, attendance, salary and advances, expenditures, users, and studio settings.
- **Customer portal**: Token-based access to order progress, reference uploads, and related customer-facing information.
- **Owner console**: Manage studio tenants and studio-level configuration separately from the staff dashboard.

## Outfit workflow

Each outfit moves independently through the studio pipeline. Transitions can have role restrictions and prerequisites, such as locked references, resolved dependencies, or a completion photo.

See the [Outfit Workflow](./OUTFIT_WORKFLOW.md) for a detailed transition flowchart and role ownership.

```text
Design (3 statuses)
  DRAFT → DESIGN_IN_PROGRESS → WAITING_FOR_REFERENCES

In Production (8 statuses)
  WAITING_FOR_DEPENDENCIES
  PRODUCTION_READY → PATTERN_DRAFTING
  → MAGGAM_WORK → MAGGAM_REVIEW → MAGGAM_REVIEWED
  → FABRIC_CUTTING → STITCHING

Finishing & Delivery (6 statuses)
  PRODUCTION_COMPLETED → TRIAL → ALTERATION (optional) → QC
  → READY_FOR_DELIVERY → DELIVERED
```

Maggam work and dependency handling vary by outfit. The workflow service validates allowed transitions and their prerequisites before an outfit status is changed.

## Dashboard date behavior

- **Role scope**: Admin, Store Manager, and Reception dashboards use studio-wide data. Designer and Master statistics are scoped to their assigned outfits.
- **Overview statistics**: A selected date range filters records by their creation timestamps.
- **Deadlines and trials**: A selected date range filters by the scheduled delivery or trial date. With no range selected, the dashboard shows its default upcoming/overdue alert window.
- **Business Overview**: Financial reporting is available to Admin users.

## Multi-tenant model

Each studio has its own PostgreSQL database. A separate master registry stores studio records and encrypted database and Cloudinary credentials. For hosted requests, the app resolves the studio from the request host, creates or reuses its database connection pool, and places the studio context in request-local storage. Tenant secrets stay on the server.

In local development, setting `DATABASE_URL` enables the local tenant shortcut. See the [README setup instructions](../README.md#getting-started) for environment configuration and database setup.

## Application entry points

- `/login` — staff sign-in for a studio
- `/dashboard` — role-specific studio application
- `/portal/[token]` — customer portal
- `/owner/login` and `/owner` — owner sign-in and studio management
