"use client";

import * as React from "react";
import { Switch as HeroSwitch } from "@heroui/react";

export interface SwitchProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  id?: string;
  name?: string;
  value?: string;
  className?: string;
  children?: React.ReactNode;
  "aria-label"?: string;
}

function Switch({
  checked,
  defaultChecked,
  onCheckedChange,
  disabled,
  className,
  children,
  ...props
}: SwitchProps) {
  return (
    <HeroSwitch
      isSelected={checked}
      defaultSelected={defaultChecked}
      onChange={onCheckedChange}
      isDisabled={disabled}
      className={className}
      {...props}
    >
      <HeroSwitch.Control>
        <HeroSwitch.Thumb />
      </HeroSwitch.Control>
      {children && <HeroSwitch.Content>{children}</HeroSwitch.Content>}
    </HeroSwitch>
  );
}

export { Switch };
export type { SwitchProps as SwitchPropsType };
