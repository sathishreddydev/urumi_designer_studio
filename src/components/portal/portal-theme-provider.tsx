"use client";

import { ThemeScopeProvider, useThemeScope } from "@/components/theme-scope-provider";

export function PortalThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeScopeProvider
      storageKey="portal-theme"
      scopeClassName="portal-theme-root"
    >
      {children}
    </ThemeScopeProvider>
  );
}

export { useThemeScope as usePortalTheme };
