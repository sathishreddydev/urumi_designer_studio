# New Studio Database Provisioning Requirements

## Goal

Initialize a tenant database as part of registering a new studio in the Owner console,
without requiring a manual schema push for every new studio.

## Requirements

- The owner creates an empty PostgreSQL database with their database provider first. The
  application initializes tables and types, but does not create databases at the provider.
- The Add Studio form explains that the connection URL must point to an empty database.
- Before registering the studio, the server connects to the supplied database and rejects
  it if it contains user tables, views, sequences, foreign tables, enum types, or domains.
- For an empty database, the server creates the schema represented by
  `src/lib/db/schema.ts` using Drizzle Kit's schema push API.
- Schema creation and migration-baseline creation happen in one database transaction. Any
  failure rolls back the setup and prevents the studio from being registered.
- After successful schema creation, the server records the existing tenant SQL migration
  filenames in `_migrations`. This is safe for a new, empty database because the current
  Drizzle schema represents the current schema and there is no historical tenant data to
  transform.
- The server only registers the studio in the master database after tenant database setup
  succeeds. Tenant connection details remain encrypted in the master registry.
- The tenant database user must have permission to create the schema objects (types, tables,
  indexes, and constraints).
- Vercel's Owner API route must include the tenant migration filenames at runtime. Production
  deployments continue to apply later incremental migrations to registered studios.

## Out of scope

- Creating the PostgreSQL database with a cloud provider.
- Automatically adopting an existing or non-empty database. Those databases must use the
  established migration process and must not be baselined without verifying their schema and
  migration history.
- Moving tenant data between databases.

## Acceptance criteria

- Registering a studio with a valid empty database creates the full current schema and
  migration ledger before inserting the studio into the master registry.
- An unreachable database or a user without schema-creation permissions receives an error;
  no studio is registered.
- A non-empty database is rejected without changing its schema or data.
- If schema creation or baseline recording fails, the tenant database transaction is rolled
  back and the studio is not registered.
