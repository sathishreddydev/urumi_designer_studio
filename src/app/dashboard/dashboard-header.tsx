import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type DashboardHeaderProps = {
  children: ReactNode;
  className?: string;
  theme?: "light" | "dark";
};

export function DashboardHeader({
  children,
  className,
  theme,
}: DashboardHeaderProps) {
  const themeClasses = theme
    ? theme === "dark"
      ? "from-purple-950 to-black"
      : "from-white to-purple-100"
    : "from-white to-purple-100 dark:from-purple-950 dark:to-black";

  return (
    <header
      className={cn(
        "sticky top-0 z-30 -mt-4 -mx-4 border-b bg-gradient-to-b px-4 py-4 shadow-sm backdrop-blur sm:-mx-4 sm:border-0 sm:px-4 lg:-mx-6 lg:px-6 xl:-mx-8 xl:px-8",
        themeClasses,
        className
      )}
    >
      {children}
    </header>
  );
}
