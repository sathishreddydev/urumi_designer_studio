"use client";

import * as React from "react";
import { Chip, type ChipProps } from "@heroui/react";
import { cn } from "@/lib/utils";

const variantMap: Record<
  string,
  Pick<ChipProps, "color" | "variant">
> = {
  default: { color: "accent", variant: "primary" },
  secondary: { color: "default", variant: "secondary" },
  destructive: { color: "danger", variant: "primary" },
  outline: { color: "default", variant: "tertiary" },
};

export interface BadgeProps
  extends Omit<React.HTMLAttributes<HTMLSpanElement>, "color"> {
  variant?: keyof typeof variantMap;
}

function Badge({
  className,
  variant = "default",
  children,
  ...props
}: BadgeProps) {
  return (
    <Chip
      {...variantMap[variant]}
      size="sm"
      className={cn("max-w-full", className)}
      {...props}
    >
      {children}
    </Chip>
  );
}

export function badgeVariants({
  variant = "default",
}: {
  variant?: keyof typeof variantMap;
} = {}) {
  const styles = variantMap[variant];
  return cn(
    "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
    styles.variant === "tertiary" && "border border-default-300",
    styles.variant === "secondary" && "bg-default-100 text-default-700"
  );
}

export { Badge };
