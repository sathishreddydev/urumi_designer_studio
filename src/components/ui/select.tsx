"use client";

import * as React from "react";
import { ListBox, Select as HeroSelect } from "@heroui/react";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

interface SelectItemData {
  value: string;
  label: React.ReactNode;
  disabled?: boolean;
  className?: string;
}

interface SelectContextValue {
  registerItem: (item: SelectItemData) => void;
  unregisterItem: (value: string) => void;
  placeholder?: string;
  setPlaceholder: (p?: string) => void;
  triggerClassName?: string;
  setTriggerClassName: (c?: string) => void;
  triggerId?: string;
  setTriggerId: (id?: string) => void;
}

const SelectContext = React.createContext<SelectContextValue>({
  registerItem: () => {},
  unregisterItem: () => {},
  setPlaceholder: () => {},
  setTriggerClassName: () => {},
  setTriggerId: () => {},
});

// ─── Select (root) ────────────────────────────────────────────────────────────

export interface SelectProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  className?: string;
  placeholder?: string;
  children: React.ReactNode;
}

function Select({
  value,
  defaultValue,
  onValueChange,
  disabled,
  required,
  name,
  className,
  placeholder: placeholderProp,
  children,
}: SelectProps) {
  const [items, setItems] = React.useState<SelectItemData[]>([]);
  const [placeholder, setPlaceholder] = React.useState<string | undefined>(placeholderProp);
  const [triggerClassName, setTriggerClassName] = React.useState<string | undefined>();
  const [triggerId, setTriggerId] = React.useState<string | undefined>();

  const registerItem = React.useCallback((item: SelectItemData) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.value === item.value);
      if (idx < 0) return [...prev, item];
      if (
        prev[idx].label === item.label &&
        prev[idx].disabled === item.disabled &&
        prev[idx].className === item.className
      ) return prev;
      const next = [...prev];
      next[idx] = item;
      return next;
    });
  }, []);

  const unregisterItem = React.useCallback((val: string) => {
    setItems((prev) => prev.filter((i) => i.value !== val));
  }, []);

  const ctx = React.useMemo<SelectContextValue>(
    () => ({
      registerItem,
      unregisterItem,
      placeholder,
      setPlaceholder,
      triggerClassName,
      setTriggerClassName,
      triggerId,
      setTriggerId,
    }),
    [registerItem, unregisterItem, placeholder, triggerClassName, triggerId]
  );

  return (
    <SelectContext.Provider value={ctx}>
      {/* Hidden subtree: runs SelectTrigger / SelectValue / SelectContent / SelectItem effects */}
      <div hidden aria-hidden="true">
        {children}
      </div>

      {/* Rendered using HeroUI compound API */}
      <HeroSelect
        className={cn("w-full", className)}
        selectedKey={value}
        defaultSelectedKey={defaultValue}
        onSelectionChange={(key) => {
          if (key !== null) onValueChange?.(String(key));
        }}
        isDisabled={disabled}
        isRequired={required}
        name={name}
        placeholder={placeholder}
      >
        <HeroSelect.Trigger
          id={triggerId}
          className={cn("w-full", triggerClassName)}
        >
          <HeroSelect.Value />
          <HeroSelect.Indicator />
        </HeroSelect.Trigger>

        <HeroSelect.Popover placement="bottom start" offset={4}>
          <ListBox>
            {items.map((item) => (
              <ListBox.Item
                key={item.value}
                id={item.value}
                textValue={typeof item.label === "string" ? item.label : item.value}
                isDisabled={item.disabled}
                className={item.className}
              >
                {item.label}
                <ListBox.ItemIndicator />
              </ListBox.Item>
            ))}
          </ListBox>
        </HeroSelect.Popover>
      </HeroSelect>
    </SelectContext.Provider>
  );
}

// ─── SelectTrigger ────────────────────────────────────────────────────────────

function SelectTrigger({
  id,
  className,
  children,
}: {
  id?: string;
  className?: string;
  asChild?: boolean;
  children?: React.ReactNode;
}) {
  const { setTriggerClassName, setTriggerId } = React.useContext(SelectContext);
  React.useEffect(() => {
    setTriggerClassName(className);
    setTriggerId(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [className, id]);
  return <>{children}</>;
}

// ─── SelectValue ──────────────────────────────────────────────────────────────

function SelectValue({
  placeholder,
}: {
  placeholder?: string;
  children?: React.ReactNode;
}) {
  const { setPlaceholder } = React.useContext(SelectContext);
  React.useEffect(() => {
    if (placeholder !== undefined) setPlaceholder(placeholder);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeholder]);
  return null;
}

// ─── SelectContent ────────────────────────────────────────────────────────────
// Wrapper that lets items register themselves; placement/alignment is fixed in
// the root Select so align/sideOffset props are accepted but unused.

function SelectContent({
  children,
}: {
  children?: React.ReactNode;
  align?: string;
  sideOffset?: number;
}) {
  return <>{children}</>;
}

// ─── SelectItem ───────────────────────────────────────────────────────────────

function SelectItem({
  value,
  disabled,
  className,
  children,
}: {
  value: string;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const { registerItem, unregisterItem } = React.useContext(SelectContext);
  React.useEffect(() => {
    registerItem({ value, label: children, disabled, className });
    return () => unregisterItem(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, disabled, className, children]);
  return null;
}

// ─── Passthroughs ─────────────────────────────────────────────────────────────

const SelectGroup = ({ children }: { children?: React.ReactNode }) => <>{children}</>;
const SelectSeparator = () => null;

// ─── Exports ──────────────────────────────────────────────────────────────────

export {
  Select,
  SelectGroup,
  SelectContent,
  SelectTrigger,
  SelectValue,
  SelectSeparator,
  SelectItem,
};
