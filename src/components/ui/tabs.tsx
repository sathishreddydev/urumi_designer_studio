"use client";

import type { ReactNode } from "react";
import { Tabs as HeroTabs } from "@heroui/react";

export interface TabDefinition<Key extends string> {
  key: Key;
  label: ReactNode;
  content: ReactNode;
}

interface TabsProps<Key extends string> {
  ariaLabel: string;
  tabs: readonly TabDefinition<Key>[];
  selectedKey?: Key;
  defaultSelectedKey?: Key;
  onSelectionChange?: (key: Key) => void;
  className?: string;
  panelClassName?: string;
}

export function Tabs<Key extends string>({
  ariaLabel,
  tabs,
  selectedKey,
  defaultSelectedKey,
  onSelectionChange,
  className,
  panelClassName,
}: TabsProps<Key>) {
  return (
    <HeroTabs
      selectedKey={selectedKey}
      defaultSelectedKey={defaultSelectedKey}
      onSelectionChange={(key) => {
        const selectedTab = tabs.find((tab) => tab.key === String(key));
        if (selectedTab) onSelectionChange?.(selectedTab.key);
      }}
      className={className}
    >
      <HeroTabs.ListContainer>
        <HeroTabs.List aria-label={ariaLabel}>
          {tabs.map((tab) => (
            <HeroTabs.Tab
              key={tab.key}
              id={tab.key}
              className="text-default-600 data-[selected=true]:text-foreground"
            >
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                {tab.label}
              </span>
              <HeroTabs.Indicator />
            </HeroTabs.Tab>
          ))}
        </HeroTabs.List>
      </HeroTabs.ListContainer>
      {tabs.map((tab) => (
        <HeroTabs.Panel key={tab.key} id={tab.key} className={panelClassName}>
          {tab.content}
        </HeroTabs.Panel>
      ))}
    </HeroTabs>
  );
}
