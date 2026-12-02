
"use client";

import * as React from "react";
import { Tabs as HeroTabs } from "@heroui/react";
import { cn } from "@/lib/utils";

export type TabsVariant = "primary" | "secondary";

export interface TabDefinition {
  key: string;
  label: React.ReactNode;
  content?: React.ReactNode;
  disabled?: boolean;
}

interface TabsProps {
  tabs: TabDefinition[];
  selectedKey?: string;
  defaultSelectedKey?: string;
  onSelectionChange?: (key: React.Key) => void;
  ariaLabel?: string;
  panelClassName?: string;
  className?: string;
  variant?: TabsVariant;
}

export function Tabs({
  tabs,
  selectedKey,
  defaultSelectedKey,
  onSelectionChange,
  ariaLabel = "Tabs",
  panelClassName,
  className,
  variant = "secondary",
}: TabsProps) {
  return (
    <HeroTabs
      selectedKey={selectedKey}
      defaultSelectedKey={defaultSelectedKey ?? tabs[0]?.key}
      onSelectionChange={onSelectionChange}
      className={cn("w-full", className)}
      variant={variant}
    >
      <HeroTabs.ListContainer>
        <HeroTabs.List
          aria-label={ariaLabel}
          className="rounded-xl bg-default-100 p-1"
        >
          {tabs.map((tab) => (
            <HeroTabs.Tab
              key={tab.key}
              id={tab.key}
              isDisabled={tab.disabled}
              className={cn(
                "px-4 py-2 text-sm font-medium transition-colors",
                "text-gray-600 hover:text-gray-900",
                "data-[selected=true]:text-gray-900",
                "data-[selected=true]:font-semibold"
              )}
            >
              <span className="inline-flex items-center gap-1.5">
                {tab.label}
              </span>

              <HeroTabs.Indicator className="rounded-lg bg-white shadow-sm" />
            </HeroTabs.Tab>
          ))}
        </HeroTabs.List>
      </HeroTabs.ListContainer>

      {tabs.map((tab) => (
        <HeroTabs.Panel
          key={tab.key}
          id={tab.key}
          className={cn("w-full", panelClassName)}
        >
          {tab.content}
        </HeroTabs.Panel>
      ))}
    </HeroTabs>
  );
}
