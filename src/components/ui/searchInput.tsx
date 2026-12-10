"use client";

import { Input } from "@heroui/react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface SearchInputProps {
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
  className?: string;
  containerClassName?: string;
}

export function SearchInput({
  placeholder,
  value,
  onChange,
  className,
  containerClassName,
}: SearchInputProps) {
  return (
    <div className={cn("relative w-full max-w-md", containerClassName)}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-default-400"
      />
      <Input
        placeholder={placeholder ?? "Search..."}
        value={value}
        onChange={(event) => onChange?.(event.currentTarget.value)}
        className={cn("w-full pl-9", value && "pr-9", className)}
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange?.("")}
          className="absolute right-2 top-1/2 z-10 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-default-500 hover:bg-default-100"
        >
          <X aria-hidden="true" className="size-3.5" />
        </button>
      )}
    </div>
  );
}
