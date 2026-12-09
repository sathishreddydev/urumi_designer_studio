"use client";

import { useContext } from "react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { MobileHeaderVisibilityContext } from "@/components/mobile-header-visibility";

export function OwnerPageHeader({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const mobileHeaderVisible = useContext(MobileHeaderVisibilityContext);

  return (
    <header
      className={cn(
        "sticky z-30 bg-surface shadow-sm transition-[top] duration-200 motion-reduce:transition-none -mx-3 px-3 sm:-mx-5 sm:px-5 lg:static lg:mx-0 lg:bg-transparent lg:px-0 lg:shadow-none",
        mobileHeaderVisible ? "top-14" : "top-0",
        className,
      )}
    >
      {children}
    </header>
  );
}
