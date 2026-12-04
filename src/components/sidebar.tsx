"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Button } from "@heroui/react";
import { cn } from "@/lib/utils";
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

export function Sidebar({ role, userName, studioName, logoUrl, deactivateAt }: SidebarProps) {
  const pathname = usePathname();
  const navItems = roleNavItems[role] || [];
  const { resolvedTheme, setTheme } = useTheme();
  const navSections = navSectionOrder
    .map((label) => ({
      label,
      items: navItems.filter((item) => navSectionByHref[item.href] === label),
    }))
    .filter((section) => section.items.length > 0);
  const [open, setOpen] = useState(false);

  const toggleTheme = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  return (
    <>
      {/* Mobile top bar */}
      <div className="fixed top-0 left-0 right-0 z-50 flex h-14 items-center border-b bg-surface px-3 lg:hidden">
        <Button isIconOnly variant="ghost" size="sm" onPress={() => setOpen(true)} className="shrink-0">
          <Menu className="h-5 w-5" />
        </Button>
        <div className="ml-2 flex items-center gap-2 min-w-0">
          {logoUrl ? (
            <img src={logoUrl} alt="" className="h-6 w-6 shrink-0 rounded object-contain" />
          ) : (
            <Scissors className="h-4 w-4 text-accent shrink-0" />
          )}
          <span className="font-bold text-sm truncate">{studioName}</span>
        </div>
      </div>

      {/* Mobile overlay */}
      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 lg:hidden" onClick={() => setOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r bg-surface transition-transform duration-200 lg:relative lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-14 items-center justify-between border-b px-4 lg:h-16 lg:px-6">
          <Link href="/dashboard" className="flex items-center gap-2" onClick={() => setOpen(false)}>
            {logoUrl ? (
              <img src={logoUrl} alt="" className="h-8 w-8 shrink-0 rounded object-contain" />
            ) : (
              <Scissors className="h-6 w-6 text-accent" />
            )}
            <span className="text-lg font-bold">{studioName}</span>
          </Link>
          <Button isIconOnly variant="ghost" size="sm" className="lg:hidden" onPress={() => setOpen(false)}>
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
                    const isActive = item.href === "/dashboard"
                      ? pathname === item.href
                      : pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className={cn(
                          "flex items-center gap-3 rounded-full px-3 py-2.5 text-sm font-medium transition-colors hover:bg-default-100 hover:text-default-700",
                          isActive ? "bg-accent/10 text-accent" : "text-default-600"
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

        <div className="border-t p-3">
          <div className="flex items-center gap-2 rounded-lg px-3 py-2 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-foreground">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold tracking-tight text-default-800">{userName}</p>
              <p className="text-xs font-medium tracking-wide uppercase text-default-400">{role.toLowerCase()}</p>
              {role === "ADMIN" && deactivateAt && (
                <p className="text-xs font-medium text-warning-600">
                  Deactivates {new Date(deactivateAt).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>
          <div className="mt-1 flex items-center justify-between">
            <Button isIconOnly variant="ghost" size="sm" onPress={toggleTheme}>
              {resolvedTheme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="flex-none justify-center gap-2"
              onPress={async () => {
                try { await fetch("/api/auth/logout", { method: "POST" }); } finally {
                  window.location.replace("/login");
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
