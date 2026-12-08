"use client";

import { useEffect, useState } from "react";
import { Button } from "@heroui/react";
import { Menu, Moon, Ruler, Scissors, ShoppingBag, Sun, X } from "lucide-react";
import Link from "next/link";
import { useTheme } from "next-themes";

export type PortalView = "orders" | "measurements";

interface PortalSidebarProps {
  studioName: string;
  customerName: string;
  logoUrl?: string | null;
  token: string;
  activeView: PortalView;
}

export function PortalSidebar({
  studioName,
  customerName,
  logoUrl,
  token,
  activeView,
}: PortalSidebarProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const displayName = customerName.trim() || "Customer";

  useEffect(() => {
    setMounted(true);
  }, []);

  const navItems = [
    { view: "orders" as const, label: "Orders", icon: ShoppingBag },
    { view: "measurements" as const, label: "Measurements", icon: Ruler },
  ];

  return (
    <>
      <div className="fixed left-0 right-0 top-0 z-50 flex h-14 items-center border-b border-purple-700 bg-purple-800 px-3 lg:hidden">
        <Button
          isIconOnly
          variant="ghost"
          size="sm"
          aria-label="Open portal navigation"
          onPress={() => setOpen(true)}
          className="shrink-0 text-white hover:bg-white/10"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <div className="ml-2 flex min-w-0 items-center gap-2">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt=""
              className="h-6 w-6 shrink-0 rounded object-contain"
            />
          ) : (
            <Scissors className="h-4 w-4 shrink-0 text-purple-200" />
          )}
          <span className="truncate text-sm font-bold text-white">
            {studioName}
          </span>
        </div>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/50 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-purple-600 bg-gradient-to-b from-purple-700 to-purple-950 text-white transition-transform duration-200 lg:relative lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-purple-600 px-4 lg:h-16 lg:px-6">
          <Link
            href={`/portal/${encodeURIComponent(token)}/orders`}
            onClick={() => setOpen(false)}
            className="flex min-w-0 items-center gap-2"
          >
            {logoUrl ? (
              <img
                src={logoUrl}
                alt=""
                className="h-8 w-8 shrink-0 rounded object-contain"
              />
            ) : (
              <Scissors className="h-6 w-6 shrink-0 text-purple-200" />
            )}
            <span className="truncate text-lg font-bold text-white">
              {studioName}
            </span>
          </Link>
          <Button
            isIconOnly
            variant="ghost"
            size="sm"
            aria-label="Close portal navigation"
            className="text-white hover:bg-white/10 lg:hidden"
            onPress={() => setOpen(false)}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3" aria-label="Portal navigation">
          <p className="px-3 pb-2 pt-2 text-xs font-semibold uppercase tracking-wide text-purple-300">
            My Portal
          </p>
          <div className="space-y-1">
            {navItems.map(({ view, label, icon: Icon }) => (
              <Link
                key={view}
                href={`/portal/${encodeURIComponent(token)}/${view}`}
                aria-current={activeView === view ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-full px-3 py-2 text-xs font-medium text-purple-100 transition-colors hover:bg-white/10 ${
                    activeView === view
                      ? "bg-white/15 text-white hover:bg-white/15"
                      : ""
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="truncate">{label}</span>
              </Link>
            ))}
          </div>
        </nav>

        <div className="border-t border-purple-600 p-3">
          <div className="flex items-center gap-2 rounded-lg px-3 py-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 text-xs font-bold text-white">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white">
                {displayName}
              </p>
              <p className="text-xs text-purple-300">
                Your orders and updates are here.
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            aria-label="Toggle theme"
            onPress={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
            className="mt-1 w-full justify-start gap-2 text-purple-200 hover:bg-white/10"
          >
            {mounted && resolvedTheme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
            <span>
              {mounted && resolvedTheme === "dark" ? "Light theme" : "Dark theme"}
            </span>
          </Button>
        </div>
      </aside>
    </>
  );
}
