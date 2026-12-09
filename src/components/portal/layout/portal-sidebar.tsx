"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { Mail, Menu, Moon, Ruler, Scissors, ShoppingBag, Sun, X } from "lucide-react";
import Link from "next/link";
import { usePortalTheme } from "@/components/portal/portal-theme-provider";

export type PortalView = "orders" | "measurements" | "contactUS";

interface PortalSidebarProps {
  studioName: string;
  customerName: string;
  logoUrl?: string | null;
  token: string;
  activeView: PortalView;
  mobileHeaderVisible: boolean;
}

export function PortalSidebar({
  studioName,
  customerName,
  logoUrl,
  token,
  activeView,
  mobileHeaderVisible,
}: PortalSidebarProps) {
  const [open, setOpen] = useState(false);
  const { theme, toggleTheme } = usePortalTheme();
  const displayName = customerName.trim() || "Customer";

  const navItems = [
    { view: "orders" as const, label: "Orders", icon: ShoppingBag },
    { view: "measurements" as const, label: "Measurements", icon: Ruler },
    { view: "contactUS" as const, label: "Contact Us", icon: Mail },
  ];

  return (
    <>
      <div
        className={`fixed left-0 right-0 top-0 z-50 flex h-14 items-center border-b border-purple-700 bg-purple-800 px-3 transition-transform duration-200 motion-reduce:transition-none lg:hidden ${
          mobileHeaderVisible
            ? "translate-y-0"
            : "-translate-y-full pointer-events-none"
        }`}
      >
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
                Your custom style journey, all in one place.
              </p>
            </div>
          </div>
          <div className="mt-1 flex justify-end">
            <Button
              isIconOnly
              variant="ghost"
              size="sm"
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              onPress={toggleTheme}
              className="text-purple-200 hover:bg-white/10"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      </aside>
    </>
  );
}
