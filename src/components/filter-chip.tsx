"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

type FilterChipProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  active?: boolean;
  showClearIcon?: boolean;
};

const FilterChip = React.forwardRef<HTMLButtonElement, FilterChipProps>(
  ({ active = false, showClearIcon = false, children, className, type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      data-active={active}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-muted transition-colors hover:bg-surface-secondary sm:px-3 sm:py-1 data-[active=true]:border-accent data-[active=true]:bg-accent data-[active=true]:text-accent-foreground",
        className
      )}
      {...props}
    >
      {children}
      {active && showClearIcon && <X aria-hidden="true" className="ml-0.5 h-3 w-3 opacity-70" />}
    </button>
  )
);
FilterChip.displayName = "FilterChip";

export { FilterChip };
