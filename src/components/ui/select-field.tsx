"use client";

import type { ReactNode } from "react";
import { Label, ListBox, Select as HeroSelect } from "@heroui/react";
import { cn } from "@/lib/utils";

export interface SelectFieldOption {
  id: string;
  textValue: string;
  content: ReactNode;
  className?: string;
  isDisabled?: boolean;
}

interface SelectFieldProps {
  options: SelectFieldOption[];
  variant?: "primary" | "secondary";
  size?: "default" | "compact";
  label?: ReactNode;
  labelClassName?: string;
  value?: string | null;
  defaultValue?: string;
  onChange?: (value: string) => void;
  name?: string;
  isRequired?: boolean;
  isDisabled?: boolean;
  placeholder?: string;
  emptyContent?: ReactNode;
  className?: string;
  triggerClassName?: string;
  triggerStartContent?: ReactNode;
  triggerId?: string;
  placement?: "bottom start" | "bottom end";
}

export function SelectField({
  options,
  variant = "primary",
  size = "default",
  label,
  labelClassName,
  value,
  defaultValue,
  onChange,
  name,
  isRequired,
  isDisabled,
  placeholder,
  emptyContent,
  className,
  triggerClassName,
  triggerStartContent,
  triggerId,
  placement = "bottom start",
}: SelectFieldProps) {
  return (
    <HeroSelect
      variant={variant}
      value={value}
      defaultValue={defaultValue}
      onChange={(key) => {
        if (key !== null) onChange?.(String(key));
      }}
      name={name}
      isRequired={isRequired}
      isDisabled={isDisabled}
      placeholder={placeholder}
      className={cn("w-full", className)}
    >
      {label && <Label className={labelClassName}>{label}</Label>}
      <HeroSelect.Trigger
        id={triggerId}
        className={cn(
          "w-full",
          size === "compact" ? "h-8 text-xs" : "h-9 text-sm",
          triggerClassName,
        )}
      >
        {triggerStartContent}
        <HeroSelect.Value />
        <HeroSelect.Indicator />
      </HeroSelect.Trigger>
      <HeroSelect.Popover placement={placement} offset={4}>
        <ListBox renderEmptyState={() => emptyContent ?? null}>
          {options.map((option) => (
            <ListBox.Item
              key={option.id}
              id={option.id}
              textValue={option.textValue}
              isDisabled={option.isDisabled}
              className={option.className}
            >
              {option.content}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </HeroSelect.Popover>
    </HeroSelect>
  );
}
