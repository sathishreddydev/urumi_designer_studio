"use client";

import * as React from "react";
import { Input as HeroInput, type InputProps as HeroInputProps } from "@heroui/react";
import { cn } from "@/lib/utils";

// Shim that accepts the native HTMLInput onChange signature
// (used everywhere in the app via react-hook-form register())
// while rendering HeroUI's styled Input underneath.

export interface InputProps extends Omit<HeroInputProps, "onChange"> {
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ onChange, className, fullWidth = true, ...props }, ref) => {
    return (
      <HeroInput
        ref={ref}
        fullWidth={fullWidth}
        className={cn("w-full", className)}
        onChange={onChange}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
