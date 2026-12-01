"use client";

import * as React from "react";
import { Button as HeroButton, type ButtonProps as HeroButtonProps } from "@heroui/react";
import { buttonVariants as herouiButtonVariants } from "@heroui/styles";
import { cn } from "@/lib/utils";

const variantMap: Record<string, HeroButtonProps["variant"]> = {
  default: "primary",
  destructive: "danger",
  outline: "outline",
  secondary: "secondary",
  ghost: "ghost",
  link: "tertiary",
};

const sizeMap: Record<string, NonNullable<HeroButtonProps["size"]>> = {
  default: "md",
  sm: "sm",
  lg: "lg",
  xs: "sm",
  icon: "sm",
};

export type ButtonProps = Omit<
  HeroButtonProps,
  "variant" | "size" | "isDisabled" | "isIconOnly" | "onClick" | "children" | "className" | "type"
> &
  Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    "onClick" | "children" | "className" | "disabled" | "type"
  > & {
    variant?: keyof typeof variantMap;
    size?: keyof typeof sizeMap;
    disabled?: boolean;
    isDisabled?: boolean;
    asChild?: boolean;
    type?: "button" | "submit" | "reset";
    onClick?: HeroButtonProps["onClick"];
    children?: React.ReactNode;
    className?: string;
  };

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "default",
      size = "default",
      asChild,
      children,
      className,
      disabled,
      isDisabled,
      ...props
    },
    ref
  ) => {
    const heroVariant = variantMap[variant] ?? variantMap.default;
    const heroSize = sizeMap[size] ?? "md";

    if (asChild) {
      const child = React.Children.only(children) as React.ReactElement<
        React.HTMLAttributes<HTMLElement>
      >;
      return React.cloneElement(child, {
        ...props,
        className: cn(
          herouiButtonVariants({
            variant: heroVariant,
            size: heroSize,
            isIconOnly: size === "icon",
          }),
          child.props.className,
          className
        ),
        "aria-disabled": disabled || isDisabled || undefined,
      });
    }

    return (
      <HeroButton
        ref={ref}
        variant={heroVariant}
        size={heroSize}
        isIconOnly={size === "icon"}
        isDisabled={disabled || isDisabled}
        className={className}
        {...props}
      >
        {children}
      </HeroButton>
    );
  }
);
Button.displayName = "Button";

export function buttonVariants({
  variant = "default",
  size = "default",
}: {
  variant?: string;
  size?: string;
} = {}) {
  const mappedVariant = variantMap[variant] ?? variantMap.default;
  const mappedSize = sizeMap[size] ?? "md";
  return herouiButtonVariants({
    variant: mappedVariant,
    size: mappedSize,
    isIconOnly: size === "icon",
  });
}

export { Button };
