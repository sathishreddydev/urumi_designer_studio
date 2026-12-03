"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ListBox, Select } from "@heroui/react";

const DEPENDENCY_TYPES = [
  "FABRIC",
  "LINING",
  "DYEING",
  "ACCESSORIES",
  "STONES",
  "CANVAS",
  "CUPS",
];

const CUSTOM_SENTINEL = "__custom__";

interface DependencyTypeSelectProps {
  value?: string;
  defaultValue?: string;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  onValueChange?: (value: string) => void;
}

export function DependencyTypeSelect({
  value,
  defaultValue,
  name,
  required,
  disabled,
  onValueChange,
}: DependencyTypeSelectProps) {
  // Determine if the current value is a custom (non-list) type
  const isCustomValue = (v?: string) => !!v && !DEPENDENCY_TYPES.includes(v);

  const [customMode, setCustomMode] = useState(() => isCustomValue(value ?? defaultValue));
  const [customText, setCustomText] = useState(() =>
    isCustomValue(value ?? defaultValue) ? (value ?? defaultValue ?? "") : "",
  );

  const inputRef = useRef<HTMLInputElement>(null);

  // Sync if parent changes value externally (e.g. form reset)
  useEffect(() => {
    if (value !== undefined) {
      if (isCustomValue(value)) {
        setCustomMode(true);
        setCustomText(value);
      } else {
        setCustomMode(false);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    if (customMode) inputRef.current?.focus();
  }, [customMode]);

  function handleSelectChange(val: string) {
    if (val === CUSTOM_SENTINEL) {
      setCustomMode(true);
      setCustomText("");
      onValueChange?.("");
    } else {
      onValueChange?.(val);
    }
  }

  function handleCustomInput(e: React.ChangeEvent<HTMLInputElement>) {
    setCustomText(e.target.value);
    onValueChange?.(e.target.value);
  }

  function clearCustom() {
    setCustomMode(false);
    setCustomText("");
    onValueChange?.("");
  }

  // ── Custom text input mode ────────────────────────────────────────────────

  if (customMode) {
    return (
      <div className="relative">
        <Input
          ref={inputRef}
          value={customText}
          onChange={handleCustomInput}
          placeholder="Type dependency type..."
          disabled={disabled}
          required={required}
          className="pr-8 text-xs h-8"
        />
        {name && (
          <input type="hidden" name={name} value={customText} />
        )}
        {!disabled && (
          <button
            type="button"
            onClick={clearCustom}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-foreground transition-colors"
            title="Back to list"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    );
  }

  // ── Normal select mode ────────────────────────────────────────────────────

  return (
    <Select
      value={value ?? undefined}
      defaultValue={defaultValue}
      name={name}
      isRequired={required}
      isDisabled={disabled}
      onChange={(newValue) => handleSelectChange(String(newValue))}
      className="w-full"
      variant="secondary"
    >
      <Select.Trigger className="h-8 text-xs w-full">
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>

      <Select.Popover placement="bottom start" offset={4}>
        <ListBox>
          {DEPENDENCY_TYPES.map((t) => (
            <ListBox.Item key={t} id={t} textValue={t} className="text-xs">
              {t}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
          <div className="border-t mt-1 pt-1">
            <ListBox.Item
              id={CUSTOM_SENTINEL}
              textValue="Custom type"
              className="text-xs text-accent"
            >
              + Custom type...
              <ListBox.ItemIndicator />
            </ListBox.Item>
          </div>
        </ListBox>
      </Select.Popover>
    </Select>
  );
}
