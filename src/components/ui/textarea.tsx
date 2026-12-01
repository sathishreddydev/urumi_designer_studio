"use client";

import * as React from "react";
import { TextArea as HeroTextArea } from "@heroui/react";
import { cn } from "@/lib/utils";

export interface TextareaProps extends Omit<React.ComponentProps<typeof HeroTextArea>, "onChange"> {
  onChange?: React.ChangeEventHandler<HTMLTextAreaElement>;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ onChange, className, ...props }, ref) => (
    <HeroTextArea
      ref={ref}
      className={cn("w-full", className)}
      onChange={onChange}
      {...props}
    />
  )
);
Textarea.displayName = "Textarea";

export { Textarea };
export type { TextareaProps as TextAreaProps };
