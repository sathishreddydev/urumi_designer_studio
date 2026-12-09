"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  KeyRound,
  LogOut,
  Menu,
  Moon,
  Plus,
  Sun,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ThemeScopeProvider,
  useThemeScope,
} from "@/components/theme-scope-provider";
import {
  MobileHeaderVisibilityContext,
  useMobileHeaderVisibility,
} from "@/components/mobile-header-visibility";
import { cn } from "@/lib/utils";

const navItems = [
  { label: "Studios", href: "/owner", icon: Building2 },
  { label: "Add studio", href: "/owner/newStudio", icon: Plus },
  { label: "Account", href: "/owner/account", icon: KeyRound },
];
const OWNER_THEME_STORAGE_KEY = "owner-theme";

function OwnerLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { theme, toggleTheme } = useThemeScope();
  const { mobileHeaderVisible, scrollContainerRef } =
    useMobileHeaderVisibility(pathname !== "/owner/login");
  const navSections = [
    { label: "Overview", items: navItems.slice(0, 1) },
    { label: "Studio Management", items: navItems.slice(1) },
  ];

  if (pathname === "/owner/login") {
    return <>{children}</>;
  }

  async function handleLogout() {
    await fetch("/api/owner/auth/logout", { method: "POST" });
    router.replace("/owner/login");
    router.refresh();
  }

  return (
    <MobileHeaderVisibilityContext.Provider value={mobileHeaderVisible}>
      <div className="flex h-screen overflow-hidden" style={{ height: "100dvh" }}>
        <div
          className={cn(
            "fixed left-0 right-0 top-0 z-50 flex h-14 items-center border-b bg-surface px-3 transition-transform duration-200 motion-reduce:transition-none lg:hidden",
            mobileHeaderVisible
              ? "translate-y-0"
              : "-translate-y-full pointer-events-none",
          )}
        >
          <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label="Open owner menu">
            <Menu className="h-5 w-5" />
          </Button>
          <div className="ml-2 flex items-center gap-2">
            <Building2 className="h-5 w-5 text-accent" />
            <span className="font-bold">Owner dashboard</span>
          </div>
        </div>

        {open && (
          <button
            type="button"
            className="fixed inset-0 z-50 bg-black/50 lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Close owner menu"
          />
        )}

        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r bg-surface transition-transform duration-200 lg:relative lg:translate-x-0",
            open ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <div className="flex h-14 items-center justify-between border-b px-4 lg:h-16 lg:px-6">
            <Link href="/owner" className="flex items-center gap-2" onClick={() => setOpen(false)}>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold leading-tight">Owner dashboard</p>
                <p className="text-xs text-muted">Studio management</p>
              </div>
            </Link>
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close owner menu">
              <X className="h-5 w-5" />
            </Button>
          </div>

          <nav className="flex-1 overflow-y-auto scrollbar-hide p-3">
            <div className="space-y-4">
              {navSections.map((section) => (
                <div key={section.label}>
                  <p className="px-3 pb-1.5 pt-1 text-xs font-semibold uppercase tracking-wide text-default-400">
                    {section.label}
                  </p>
                  <div className="space-y-1">
                    {section.items.map((item) => {
                      const active =
                        item.href === "/owner"
                          ? pathname === "/owner" || pathname.startsWith("/owner/editStudio")
                          : pathname.startsWith(item.href);
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.label}
                          href={item.href}
                          onClick={() => setOpen(false)}
                          className={cn(
                            "flex items-center gap-3 rounded-full px-3 py-2.5 text-sm font-medium transition-colors hover:bg-default-100 hover:text-default-700",
                            active ? "bg-accent/10 text-accent" : "text-default-600"
                          )}
                        >
                          <Icon className="h-5 w-5 shrink-0" />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </nav>

          <div className="border-t p-3">
            <div className="mb-1 flex items-center justify-between">
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
                title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </Button>
              <Button variant="ghost" size="sm" className="flex-none justify-center gap-2" onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
                Sign out
              </Button>
            </div>
          </div>
        </aside>

        <main
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto overflow-x-hidden"
        >
          <div aria-hidden="true" className="h-14 lg:hidden" />
          <div className="mx-auto w-full max-w-6xl p-3 sm:p-5 lg:p-6 xl:p-8">{children}</div>
        </main>
      </div>
    </MobileHeaderVisibilityContext.Provider>
  );
}

export default function OwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeScopeProvider
      storageKey={OWNER_THEME_STORAGE_KEY}
      scopeClassName="owner-theme-root"
      applyToDocument
    >
      <OwnerLayoutContent>{children}</OwnerLayoutContent>
    </ThemeScopeProvider>
  );
}
