"use client";

import type { ReactNode } from "react";

interface CalculatorKeyProps {
  children: ReactNode;
  onClick: () => void;
  variant?: "number" | "operator" | "action" | "equals";
  className?: string;
}

export function CalculatorKey({
  children,
  onClick,
  variant = "number",
  className = "",
}: CalculatorKeyProps) {
  const base =
    "h-8 rounded-2xl flex items-center justify-center text-base font-semibold select-none transition-all duration-100 active:scale-95 focus:outline-none focus:ring-2 focus:ring-accent/40";

  const variants = {
    number:
      "bg-background border border-border text-foreground hover:bg-surface-secondary shadow-sm",
    operator:
      "bg-accent/10 border border-accent/20 text-accent hover:bg-accent/20",
    action:
      "bg-surface-secondary border border-border text-muted hover:bg-surface-secondary/70",
    equals:
      "bg-accent text-accent-foreground hover:bg-accent/90 shadow-md",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`${base} ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}