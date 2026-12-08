import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Sidebar } from "@/components/sidebar";
import { RealtimeProvider } from "@/components/realtime-provider";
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
          <div className="flex h-dvh overflow-hidden">
            <Sidebar
              role={session.role}
              userName={session.name}
              studioName={tenant.name}
              logoUrl={tenant.logoUrl}
              deactivateAt={tenant.deactivateAt}
            />
            <main className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-hide font-sans text-sm leading-5 pt-14 lg:pt-0 min-w-0">
              <RealtimeProvider>
                <div className="max-w-full space-y-3 px-3 pb-3 pt-4 sm:px-4 sm:pb-4 lg:px-6 lg:pb-6 xl:px-8 xl:pb-8">
                  {/* <BlockersBanner /> */}
                  {children}
                </div>
              </RealtimeProvider>
            </main>
          </div>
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
