"use client";

import * as React from "react";
import { Tabs as HeroTabs } from "@heroui/react";
import { cn } from "@/lib/utils";

interface TabsProps {
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  className?: string;
  children: React.ReactNode;
}

function Tabs({
  defaultValue,
  value,
  onValueChange,
  className,
  children,
}: TabsProps) {
  return (
    <HeroTabs
      className={cn("w-full", className)}
      selectedKey={value}
      defaultSelectedKey={defaultValue}
      onSelectionChange={(key) => onValueChange?.(String(key))}
    >
      {children}
    </HeroTabs>
  );
}

const TabsList = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, children, ...props }, ref) => (
  <HeroTabs.ListContainer>
    <HeroTabs.List
      ref={ref}
      className={cn(
        "flex h-10 items-center justify-start overflow-x-auto rounded-lg bg-default-100 p-1 text-default-500 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className
      )}
      {...props}
    >
      {children}
    </HeroTabs.List>
  </HeroTabs.ListContainer>
));
TabsList.displayName = "TabsList";

interface TabsTriggerProps
  extends Omit<React.ComponentProps<typeof HeroTabs.Tab>, "id" | "children"> {
  value: string;
  children: React.ReactNode;
}

const TabsTrigger = React.forwardRef<HTMLDivElement, TabsTriggerProps>(
  ({ className, value, children, ...props }, ref) => (
    <HeroTabs.Tab
      ref={ref}
      id={value}
      className={cn("shrink-0", className)}
      {...props}
    >
      {children}
      <HeroTabs.Indicator />
    </HeroTabs.Tab>
  )
);
TabsTrigger.displayName = "TabsTrigger";

interface TabsContentProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
}

const TabsContent = React.forwardRef<HTMLDivElement, TabsContentProps>(
  ({ className, value, children, ...props }, ref) => (
    <HeroTabs.Panel
      ref={ref}
      id={value}
      className={cn("mt-2", className)}
      {...props}
    >
      {children}
    </HeroTabs.Panel>
  )
);
TabsContent.displayName = "TabsContent";

export { Tabs, TabsList, TabsTrigger, TabsContent };
