"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import { cn } from "@/lib/utils";
import { useThemeScope } from "@/components/theme-scope-provider";
import {
  LayoutDashboard,
  Users,
  ShoppingBag,
  Shirt,
  Scissors,
  LogOut,
  UserCircle,
  Calendar,
  AlertTriangle,
  Menu,
  X,
  Moon,
  Sun,
  Sparkles,
  Briefcase,
  Receipt,
} from "lucide-react";

interface SidebarProps {
  role: string;
  userName: string;
  studioName: string;
  logoUrl: string;
  deactivateAt: string | null;
  mobileHeaderVisible: boolean;
}

const roleNavItems: Record<string, { label: string; href: string; icon: React.ReactNode }[]> = {
  ADMIN: [
    { label: "Dashboard", href: "/dashboard", icon: <LayoutDashboard className="h-5 w-5" /> },
    { label: "Customers", href: "/dashboard/customers", icon: <Users className="h-5 w-5" /> },
    { label: "Orders", href: "/dashboard/orders", icon: <ShoppingBag className="h-5 w-5" /> },
    { label: "Outfits", href: "/dashboard/outfits", icon: <Shirt className="h-5 w-5" /> },
    { label: "Appointments", href: "/dashboard/appointments", icon: <Calendar className="h-5 w-5" /> },
    { label: "Production", href: "/dashboard/production", icon: <Scissors className="h-5 w-5" /> },
    { label: "Stitching & Maggam", href: "/dashboard/stitching-maggam", icon: <Sparkles className="h-5 w-5" /> },
    { label: "Blockers", href: "/dashboard/blockers", icon: <AlertTriangle className="h-5 w-5" /> },
    { label: "Employees", href: "/dashboard/employees", icon: <Briefcase className="h-5 w-5" /> },
    { label: "Expenditures", href: "/dashboard/expenditures", icon: <Receipt className="h-5 w-5" /> },
    { label: "Users", href: "/dashboard/users", icon: <UserCircle className="h-5 w-5" /> },
  ],
  STORE_MANAGER: [
    { label: "Dashboard", href: "/dashboard", icon: <LayoutDashboard className="h-5 w-5" /> },
    { label: "Customers", href: "/dashboard/customers", icon: <Users className="h-5 w-5" /> },
    { label: "Orders", href: "/dashboard/orders", icon: <ShoppingBag className="h-5 w-5" /> },
    { label: "Outfits", href: "/dashboard/outfits", icon: <Shirt className="h-5 w-5" /> },
    { label: "Appointments", href: "/dashboard/appointments", icon: <Calendar className="h-5 w-5" /> },
    { label: "Production", href: "/dashboard/production", icon: <Scissors className="h-5 w-5" /> },
    { label: "Stitching & Maggam", href: "/dashboard/stitching-maggam", icon: <Sparkles className="h-5 w-5" /> },
    { label: "Blockers", href: "/dashboard/blockers", icon: <AlertTriangle className="h-5 w-5" /> },
  ],
  RECEPTION: [
    { label: "Dashboard", href: "/dashboard", icon: <LayoutDashboard className="h-5 w-5" /> },
    { label: "Customers", href: "/dashboard/customers", icon: <Users className="h-5 w-5" /> },
    { label: "Orders", href: "/dashboard/orders", icon: <ShoppingBag className="h-5 w-5" /> },
    { label: "Outfits", href: "/dashboard/outfits", icon: <Shirt className="h-5 w-5" /> },
    { label: "Appointments", href: "/dashboard/appointments", icon: <Calendar className="h-5 w-5" /> },
  ],
  DESIGNER: [
    { label: "Dashboard", href: "/dashboard", icon: <LayoutDashboard className="h-5 w-5" /> },
    { label: "Production", href: "/dashboard/production", icon: <Scissors className="h-5 w-5" /> },
    { label: "Stitching & Maggam", href: "/dashboard/stitching-maggam", icon: <Sparkles className="h-5 w-5" /> },
    { label: "Outfits", href: "/dashboard/outfits", icon: <Shirt className="h-5 w-5" /> },
    { label: "Blockers", href: "/dashboard/blockers", icon: <AlertTriangle className="h-5 w-5" /> },
  ],
  MASTER: [
    { label: "Dashboard", href: "/dashboard", icon: <LayoutDashboard className="h-5 w-5" /> },
    { label: "Production", href: "/dashboard/production", icon: <Scissors className="h-5 w-5" /> },
    { label: "Stitching & Maggam", href: "/dashboard/stitching-maggam", icon: <Sparkles className="h-5 w-5" /> },
    { label: "Outfits", href: "/dashboard/outfits", icon: <Shirt className="h-5 w-5" /> },
    { label: "Blockers", href: "/dashboard/blockers", icon: <AlertTriangle className="h-5 w-5" /> },
  ],
};

const navSectionByHref: Record<string, string> = {
  "/dashboard": "Overview",
  "/dashboard/appointments": "Overview",
  "/dashboard/customers": "Studio & Orders",
  "/dashboard/orders": "Studio & Orders",
  "/dashboard/outfits": "Studio & Orders",
  "/dashboard/production": "Workshop & Production",
  "/dashboard/stitching-maggam": "Workshop & Production",
  "/dashboard/blockers": "Workshop & Production",
  "/dashboard/employees": "Management",
  "/dashboard/expenditures": "Management",
  "/dashboard/users": "Management",
};

const navSectionOrder = [
  "Overview",
  "Studio & Orders",
  "Workshop & Production",
  "Management",
];

import * as React from "react";

export function Sidebar({
  role,
  userName,
  studioName,
  logoUrl,
  deactivateAt,
  mobileHeaderVisible,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const navItems = roleNavItems[role] || [];
  const { theme, toggleTheme } = useThemeScope();
  const navSections = navSectionOrder
    .map((label) => ({
      label,
      items: navItems.filter((item) => navSectionByHref[item.href] === label),
    }))
    .filter((section) => section.items.length > 0);
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobile top bar */}
      <div
        className={cn(
          "fixed top-0 left-0 right-0 z-50 flex h-14 items-center border-b border-purple-700 bg-purple-800 px-3 transition-transform duration-200 motion-reduce:transition-none lg:hidden",
          mobileHeaderVisible
            ? "translate-y-0"
            : "-translate-y-full pointer-events-none",
        )}
      >
        <Button isIconOnly variant="ghost" size="sm" onPress={() => setOpen(true)} className="shrink-0 text-white hover:bg-white/10">
          <Menu className="h-5 w-5" />
        </Button>
        <div className="ml-2 flex items-center gap-2 min-w-0">
          {logoUrl ? (
            <img src={logoUrl} alt="" className="h-6 w-6 shrink-0 rounded object-contain" />
          ) : (
            <Scissors className="h-4 w-4 text-purple-200 shrink-0" />
          )}
          <span className="font-bold text-sm text-white truncate">{studioName}</span>
        </div>
      </div>

      {/* Mobile overlay */}
      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 lg:hidden" onClick={() => setOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-purple-600 bg-gradient-to-b from-purple-700 to-purple-950 transition-transform duration-200 lg:relative lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Header */}
        <div className="flex h-14 items-center justify-between border-b border-purple-600 px-4 lg:h-16 lg:px-6">
          <Link href="/dashboard" className="flex items-center gap-2" onClick={() => setOpen(false)}>
            {logoUrl ? (
              <img src={logoUrl} alt="" className="h-8 w-8 shrink-0 rounded object-contain" />
            ) : (
              <Scissors className="h-6 w-6 text-purple-200" />
            )}
            <span className="text-lg font-bold text-white">{studioName}</span>
          </Link>
          <Button isIconOnly variant="ghost" size="sm" className="lg:hidden text-white hover:bg-white/10" onPress={() => setOpen(false)}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto scrollbar-hide p-3">
          <div className="space-y-4">
            {navSections.map((section) => (
              <div key={section.label}>
                <p className="px-3 pb-1.5 pt-1 text-xs font-semibold uppercase tracking-small text-purple-300">
                  {section.label}
                </p>
                <div className="space-y-1">
                  {section.items.map((item) => {
                    const isActive = item.href === "/dashboard"
                      ? pathname === item.href
                      : pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className={cn(
                          "flex items-center gap-3 rounded-full px-3 py-2 text-xs font-medium transition-colors text-purple-100 hover:bg-white/10",
                          isActive && "bg-white/15 text-white hover:bg-white/15"
                        )}
                      >
                        <span className="shrink-0">{item.icon}</span>
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </nav>

        {/* Footer */}
        <div className="border-t border-purple-600 p-3">
          <div className="flex items-center gap-2 rounded-lg px-3 py-2 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 text-xs font-bold text-white">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium tracking-tight text-white">{userName}</p>
              <p className="text-xs font-medium text-purple-300">
                {role.toLowerCase()}
              </p>
              {role === "ADMIN" && deactivateAt && (
                <p className="text-xs font-medium text-yellow-300">
                  Deactivates {new Date(deactivateAt).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>
          <div className="mt-1 flex items-center justify-between">
            <Button
              isIconOnly
              variant="ghost"
              size="sm"
              onPress={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              className="text-purple-200 hover:bg-white/10"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="flex-none justify-center gap-2 text-purple-200 hover:bg-white/10"
              onPress={async () => {
                try { await fetch("/api/auth/logout", { method: "POST" }); } finally {
                  router.replace("/login");
                }
              }}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span className="truncate">Logout</span>
            </Button>
          </div>
        </div>
      </aside>
    </>
  );
}
