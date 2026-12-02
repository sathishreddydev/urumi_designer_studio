"use client";

import * as React from "react";
import {
  ListBox,
  ListBoxItem,
  ListBoxSection,
  Select as HeroSelect,
} from "@heroui/react";
import { cn } from "@/lib/utils";

interface SelectItemData {
  value: string;
  label: React.ReactNode;
  disabled?: boolean;
  className?: string;
}

interface SelectContextValue {
  registerItem: (item: SelectItemData) => void;
  setPlaceholder: (placeholder?: string) => void;
  setValueContent: (value: React.ReactNode) => void;
  setTriggerProps: (props: { id?: string; className?: string }) => void;
  setPopoverPosition: (align: "start" | "center" | "end", sideOffset: number) => void;
  placeholder?: string;
  valueContent?: React.ReactNode;
  triggerProps: { id?: string; className?: string };
  placement: "bottom" | "bottom start" | "bottom end";
  sideOffset: number;
}

const SelectContext = React.createContext<SelectContextValue>({
  registerItem: () => {},
  setPlaceholder: () => {},
  setValueContent: () => {},
  setTriggerProps: () => {},
  setPopoverPosition: () => {},
  triggerProps: {},
  placement: "bottom start",
  sideOffset: 4,
});

export interface SelectProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  className?: string;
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
  children,
}: SelectProps) {
  const [items, setItems] = React.useState<SelectItemData[]>([]);
  const [placeholder, setPlaceholder] = React.useState<string>();
  const [valueContent, setValueContent] = React.useState<React.ReactNode>();
  const [triggerProps, setTriggerProps] = React.useState<{
    id?: string;
    className?: string;
  }>({});
  const [popoverPosition, setPopoverPosition] = React.useState<{
    align: "start" | "center" | "end";
    sideOffset: number;
  }>({ align: "start", sideOffset: 4 });
  const setPopoverAlignment = React.useCallback(
    (align: "start" | "center" | "end", sideOffset: number) => {
      setPopoverPosition((current) =>
        current.align === align && current.sideOffset === sideOffset
          ? current
          : { align, sideOffset }
      );
    },
    []
  );

  const registerItem = React.useCallback((item: SelectItemData) => {
    setItems((current) => {
      const index = current.findIndex((entry) => entry.value === item.value);
      if (index < 0) return [...current, item];
      if (
        current[index].label === item.label &&
        current[index].disabled === item.disabled &&
        current[index].className === item.className
      ) {
        return current;
      }
      const next = [...current];
      next[index] = item;
      return next;
    });
  }, []);

  const placement: SelectContextValue["placement"] =
    popoverPosition.align === "center"
      ? "bottom"
      : `bottom ${popoverPosition.align}`;

  const context = React.useMemo(
    () => ({
      registerItem,
      setPlaceholder,
      setValueContent,
      setTriggerProps,
      setPopoverPosition: setPopoverAlignment,
      placeholder,
      valueContent,
      triggerProps,
      placement,
      sideOffset: popoverPosition.sideOffset,
    }),
    [
      placeholder,
      popoverPosition,
      placement,
      registerItem,
      setPopoverAlignment,
      triggerProps,
      valueContent,
    ]
  );

  return (
    <SelectContext.Provider value={context}>
      <div hidden aria-hidden="true">
        {children}
      </div>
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
          id={triggerProps.id}
          className={cn("w-full", triggerProps.className)}
        >
          <HeroSelect.Value>{valueContent}</HeroSelect.Value>
          <HeroSelect.Indicator />
        </HeroSelect.Trigger>
        <HeroSelect.Popover
          placement={context.placement}
          offset={context.sideOffset}
        >
          <ListBox>
            {items.map((item) => (
              <ListBoxItem
                key={item.value}
                id={item.value}
                textValue={typeof item.label === "string" ? item.label : item.value}
                isDisabled={item.disabled}
                className={item.className}
              >
                {item.label}
                <ListBoxItem.Indicator />
              </ListBoxItem>
            ))}
          </ListBox>
        </HeroSelect.Popover>
      </HeroSelect>
    </SelectContext.Provider>
  );
}

const SelectGroup = ({ children }: { children?: React.ReactNode }) => (
  <>{children}</>
);

type SelectContentProps = React.HTMLAttributes<HTMLDivElement> & {
  children?: React.ReactNode;
  align?: "start" | "center" | "end";
  sideOffset?: number;
};

const SelectContent = ({
  children,
  align = "start",
  sideOffset = 4,
}: SelectContentProps) => {
  const { setPopoverPosition } = React.useContext(SelectContext);
  React.useEffect(
    () => setPopoverPosition(align, sideOffset),
    [align, setPopoverPosition, sideOffset]
  );
  return <>{children}</>;
};

type SelectTriggerProps = React.HTMLAttributes<HTMLDivElement> & {
  asChild?: boolean;
};

const SelectTrigger = ({
  children,
  className,
  id,
}: SelectTriggerProps) => {
  const { setTriggerProps } = React.useContext(SelectContext);
  React.useEffect(() => {
    setTriggerProps({ id, className });
  }, [className, id, setTriggerProps]);
  return <>{children}</>;
};

function SelectValue({
  placeholder,
  children,
}: {
  placeholder?: string;
  children?: React.ReactNode;
}) {
  const { setPlaceholder, setValueContent } = React.useContext(SelectContext);
  React.useEffect(() => {
    setPlaceholder(placeholder);
    setValueContent(children);
  }, [children, placeholder, setPlaceholder, setValueContent]);
  return null;
}

const SelectSeparator = () => null;

interface SelectItemProps {
  value: string;
  disabled?: boolean;
  children: React.ReactNode;
  className?: string;
}

function SelectItem({ value, disabled, children, className }: SelectItemProps) {
  const { registerItem } = React.useContext(SelectContext);
  React.useEffect(() => {
    registerItem({ value, label: children, disabled, className });
  }, [children, className, disabled, registerItem, value]);
  return null;
}

export {
  Select,
  SelectGroup,
  SelectContent,
  SelectTrigger,
  SelectValue,
  SelectSeparator,
  SelectItem,
  ListBoxItem,
  ListBoxSection as SelectSection,
};
