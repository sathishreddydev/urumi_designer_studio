import { headers } from "next/headers";
import { runWithTenantHost, TenantResolutionError } from "@/lib/tenant-registry/runtime";
import { getTenantContext } from "@/lib/tenant-registry/context";
import { PortalLandingPage } from "./portal-landing";

export default async function PortalIndexPage() {
  const host = (await headers()).get("host");

  let studio: {
    name: string;
    logoUrl: string;
    whatsapp: string | null;
    phone: string | null;
    email: string | null;
    instagramHandle: string | null;
    addresses: string[];
  } | null = null;

  try {
    await runWithTenantHost(host, async () => {
      const tenant = getTenantContext();
      studio = {
        name: tenant.name,
        logoUrl: tenant.logoUrl,
        whatsapp: tenant.whatsapp,
        phone: tenant.phone,
        email: tenant.email,
        instagramHandle: tenant.instagramHandle,
        addresses: tenant.addresses,
      };
    });
  } catch (error) {
    // Inactive studio, unknown domain, or local dev without a match — show generic page
    if (!(error instanceof TenantResolutionError)) throw error;
  }

  return <PortalLandingPage studio={studio} />;
}
