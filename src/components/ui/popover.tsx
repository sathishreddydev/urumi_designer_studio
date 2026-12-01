"use client";

import * as React from "react";
import { mergeProps } from "@react-aria/utils";
import {
  PopoverRoot,
  PopoverTrigger as HeroPopoverTrigger,
  PopoverContent as HeroPopoverContent,
  PopoverDialog,
} from "@heroui/react";
import { cn } from "@/lib/utils";

interface PopoverProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}

function Popover({ open, defaultOpen, onOpenChange, children }: PopoverProps) {
  return (
    <PopoverRoot
      isOpen={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
    >
      {children}
    </PopoverRoot>
  );
}

type PopoverTriggerProps = React.HTMLAttributes<HTMLDivElement> & {
  asChild?: boolean;
};

const PopoverTrigger = React.forwardRef<HTMLDivElement, PopoverTriggerProps>(
  ({ asChild, children, className, ...props }, ref) => (
    <HeroPopoverTrigger
      ref={ref}
      className={className}
      {...(asChild && React.isValidElement(children)
        ? {
            render: (triggerProps) => {
              const child = children as React.ReactElement<PopoverTriggerProps>;
              return React.cloneElement(
                child,
                mergeProps(triggerProps, child.props)
              );
            },
          }
        : {})}
      {...props}
    >
      {asChild ? undefined : children}
    </HeroPopoverTrigger>
  )
);
PopoverTrigger.displayName = "PopoverTrigger";

type PopoverContentProps = React.HTMLAttributes<HTMLDivElement> & {
  align?: "start" | "center" | "end";
  sideOffset?: number;
};

const PopoverContent = React.forwardRef<HTMLDivElement, PopoverContentProps>(
  ({ className, align = "center", sideOffset = 4, children }, ref) => (
    <HeroPopoverContent
      ref={ref}
      placement={align === "center" ? "bottom" : `bottom ${align}`}
      offset={sideOffset}
    >
      <PopoverDialog
        className={cn("overflow-hidden rounded-xl", className)}
      >
        {children}
      </PopoverDialog>
    </HeroPopoverContent>
  )
);
PopoverContent.displayName = "PopoverContent";

export { Popover, PopoverTrigger, PopoverContent };
