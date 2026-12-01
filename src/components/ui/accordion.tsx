"use client";

import * as React from "react";
import { Accordion as HeroAccordion } from "@heroui/react";
import { cn } from "@/lib/utils";

interface AccordionProps {
  type?: "single" | "multiple";
  collapsible?: boolean;
  value?: string | string[];
  defaultValue?: string | string[];
  onValueChange?: (value: string | string[]) => void;
  className?: string;
  children: React.ReactNode;
}

function Accordion({
  type = "single",
  collapsible: _collapsible,
  value,
  defaultValue,
  onValueChange,
  className,
  children,
}: AccordionProps) {
  return (
    <HeroAccordion
      allowsMultipleExpanded={type === "multiple"}
      expandedKeys={value === undefined ? undefined : new Set(Array.isArray(value) ? value : [value])}
      defaultExpandedKeys={
        defaultValue === undefined
          ? undefined
          : new Set(Array.isArray(defaultValue) ? defaultValue : [defaultValue])
      }
      onExpandedChange={(keys) => {
        onValueChange?.(type === "multiple" ? Array.from(keys, String) : String(Array.from(keys)[0] ?? ""));
      }}
      className={cn("w-full", className)}
    >
      {children}
    </HeroAccordion>
  );
}

interface AccordionItemProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
}

function AccordionItem({ value, className, children, ...props }: AccordionItemProps) {
  return (
    <HeroAccordion.Item id={value} className={className} {...props}>
      {children}
    </HeroAccordion.Item>
  );
}

type AccordionTriggerProps = Omit<
  React.ComponentProps<typeof HeroAccordion.Trigger>,
  "children" | "className" | "isDisabled"
> & {
  className?: string;
  children?: React.ReactNode;
  disabled?: boolean;
};

function AccordionTrigger({
  className,
  children,
  disabled,
  ...props
}: AccordionTriggerProps) {
  return (
    <HeroAccordion.Heading>
      <HeroAccordion.Trigger
        className={className}
        isDisabled={disabled}
        {...props}
      >
        {children}
      </HeroAccordion.Trigger>
    </HeroAccordion.Heading>
  );
}

function AccordionContent({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <HeroAccordion.Panel>
      <HeroAccordion.Body className={className}>{children}</HeroAccordion.Body>
    </HeroAccordion.Panel>
  );
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
