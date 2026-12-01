"use client";

import { toast as heroToast } from "@heroui/react";

export type ToastOptions = {
  title?: string;
  description?: string;
  variant?: "default" | "destructive";
};

export function toast({ title, description, variant }: ToastOptions) {
  heroToast(title ?? "", {
    description,
    variant: variant === "destructive" ? "danger" : "default",
  });
}

// Keep useToast so existing `const { toast } = useToast()` calls work unchanged
export function useToast() {
  return { toast };
}
