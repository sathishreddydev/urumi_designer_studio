import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type DashboardHeaderProps = {
  children: ReactNode;
  className?: string;
};

export function DashboardHeader({
  children,
  className,
}: DashboardHeaderProps) {
  return (
    <header
      className={cn(
        "sticky top-14 z-30 -mt-4 -mx-4 border-b bg-gradient-to-b from-white to-purple-100 px-4 py-4 shadow-sm backdrop-blur dark:from-purple-950 dark:to-black sm:-mx-4 sm:border-0 sm:px-4 lg:top-0 lg:-mx-6 lg:px-6 xl:-mx-8 xl:px-8",
        className
      )}
    >
      {children}
    </header>
  );
}
