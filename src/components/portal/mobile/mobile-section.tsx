"use client";

import React from "react";
import { ChevronRight } from "lucide-react";

export function MobileSection({
  icon,
  title,
  subtitle,
  badge,
  onChevron,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  onChevron?: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border bg-surface shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-7 w-7 rounded-lg bg-surface-secondary flex items-center justify-center shrink-0">
            {icon}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <p className="text-sm font-semibold">{title}</p>
              {badge}
            </div>
            {subtitle && <p className="text-[10px] text-muted">{subtitle}</p>}
          </div>
        </div>
        {onChevron && (
          <button onClick={onChevron} className="shrink-0 p-0.5">
            <ChevronRight className="h-4 w-4 text-muted" />
          </button>
        )}
      </div>
      <div className="px-4 py-3">{children}</div>
    </div>
  );
}
