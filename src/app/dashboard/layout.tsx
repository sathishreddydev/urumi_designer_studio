import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ThemeScopeProvider } from "@/components/theme-scope-provider";
import { InactiveStudioError, runWithTenantHost, TenantResolutionError } from "@/lib/tenant-registry/runtime";
import { getTenantContext } from "@/lib/tenant-registry/context";
import { InactiveStudioPage } from "@/components/inactive-studio-page";
// import { BlockersBanner } from "@/components/blockers-banner";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const host = (await headers()).get("host");
  try {
    return await runWithTenantHost(host, async () => {
      const session = await getSession();
      if (!session) {
        redirect("/login");
      }
      const tenant = getTenantContext();

      return (
        <ThemeScopeProvider
          storageKey="dashboard-theme"
          legacyStorageKey="theme"
          scopeClassName="dashboard-theme-root"
          applyToDocument
        >
          <DashboardShell
            role={session.role}
            userName={session.name}
            studioName={tenant.name}
            logoUrl={tenant.logoUrl}
            deactivateAt={tenant.deactivateAt}
          >
            {/* <BlockersBanner /> */}
            {children}
          </DashboardShell>
        </ThemeScopeProvider>
      );
    });
  } catch (error) {
    if (error instanceof InactiveStudioError) {
      return <InactiveStudioPage />;
    }
    if (error instanceof TenantResolutionError && error.status === 404) {
      notFound();
    }
    throw error;
  }
}
