"use client";

import * as React from "react";
import { Tooltip as HeroTooltip } from "@heroui/react";

const TooltipDelayContext = React.createContext(500);

export function TooltipProvider({
  children,
  delayDuration = 500,
}: {
  children: React.ReactNode;
  delayDuration?: number;
}) {
  return (
    <TooltipDelayContext.Provider value={delayDuration}>
      {children}
    </TooltipDelayContext.Provider>
  );
}

export function Tooltip({
  children,
  delayDuration,
}: {
  children: React.ReactNode;
  delayDuration?: number;
}) {
  const providerDelay = React.useContext(TooltipDelayContext);
  return (
    <HeroTooltip delay={delayDuration ?? providerDelay}>
      {children}
    </HeroTooltip>
  );
}

export const TooltipTrigger = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { asChild?: boolean }
>(({ children, asChild, ...props }, ref) => (
  <HeroTooltip.Trigger
    ref={ref}
    {...(asChild && React.isValidElement(children)
      ? {
          render: (triggerProps) =>
            React.cloneElement(
              children as React.ReactElement<React.HTMLAttributes<HTMLDivElement>>,
              triggerProps
            ),
        }
      : {})}
    {...props}
  >
    {asChild ? undefined : children}
  </HeroTooltip.Trigger>
));
TooltipTrigger.displayName = "TooltipTrigger";

export const TooltipContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    side?: "left" | "right" | "top" | "bottom";
  }
>(({ children, className, side, ...props }, ref) => (
  <HeroTooltip.Content
    ref={ref}
    className={className}
    placement={side}
    {...props}
  >
    {children}
  </HeroTooltip.Content>
));
TooltipContent.displayName = "TooltipContent";

export { HeroTooltip };
