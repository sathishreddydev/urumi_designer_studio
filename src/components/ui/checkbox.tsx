"use client";

import * as React from "react";
import { Checkbox as HeroCheckbox } from "@heroui/react";

export interface CheckboxProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  id?: string;
  name?: string;
  value?: string;
  required?: boolean;
  className?: string;
  children?: React.ReactNode;
  "aria-label"?: string;
  variant?: "primary" | "secondary"
}

function Checkbox({
  checked,
  defaultChecked,
  onCheckedChange,
  disabled,
  className,
  children,
  variant = "primary",
  ...props
}: CheckboxProps) {
  return (
    <HeroCheckbox
      isSelected={checked}
      defaultSelected={defaultChecked}
      onChange={onCheckedChange}
      isDisabled={disabled}
      className={className}
      variant={variant}
      {...props}
    >
      <HeroCheckbox.Content>
        <HeroCheckbox.Control>
          <HeroCheckbox.Indicator />
        </HeroCheckbox.Control>
        {children}
      </HeroCheckbox.Content>
    </HeroCheckbox>
  );
}

export { Checkbox };
