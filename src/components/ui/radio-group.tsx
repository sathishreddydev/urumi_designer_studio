"use client";

import * as React from "react";
import { RadioGroup as HeroRadioGroup, Radio } from "@heroui/react";
import { cn } from "@/lib/utils";

interface RadioGroupProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}

const RadioGroup = React.forwardRef<HTMLDivElement, RadioGroupProps>(
  ({ value, defaultValue, onValueChange, disabled, className, children }, _ref) => (
    <HeroRadioGroup
      value={value}
      defaultValue={defaultValue}
      onChange={onValueChange}
      isDisabled={disabled}
      className={cn("gap-2", className)}
    >
      {children}
    </HeroRadioGroup>
  )
);
RadioGroup.displayName = "RadioGroup";

// RadioGroupItem = Radio (Radix-style alias)
const RadioGroupItem = React.forwardRef<
  HTMLDivElement,
  { value: string; id?: string; disabled?: boolean; className?: string; children?: React.ReactNode }
>(({ value, id, disabled, className, children }, _ref) => (
  <Radio value={value} id={id} isDisabled={disabled} className={className}>
    <Radio.Control>
      <Radio.Indicator />
    </Radio.Control>
    {children && <Radio.Content>{children}</Radio.Content>}
  </Radio>
));
RadioGroupItem.displayName = "RadioGroupItem";

export { RadioGroup, RadioGroupItem, Radio };
