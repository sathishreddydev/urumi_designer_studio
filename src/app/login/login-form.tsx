"use client";

import type { StudioBranding } from "@/lib/tenant-registry/branding";
import { MobileLoginForm } from "@/components/login/mobile-login-form";
import { DesktopLoginForm } from "@/components/login/desktop-login-form";

export default function LoginForm({ branding }: { branding: StudioBranding | null }) {
  return (
    <>
      {/* Mobile (< md) */}
      <div className="md:hidden">
        <MobileLoginForm branding={branding} />
      </div>

      {/* Desktop (≥ md) */}
      <div className="hidden md:block">
        <DesktopLoginForm branding={branding} />
      </div>
    </>
  );
}
