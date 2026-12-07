// Force the portal to always render in light mode regardless of the user's
// dashboard theme setting. The portal is customer-facing and designed only
// for light mode; all its colour classes are hardcoded light values.
import { PortalShell } from "@/components/portal/portal-shell";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="light" data-theme="light">
      <PortalShell>{children}</PortalShell>
    </div>
  );
}
