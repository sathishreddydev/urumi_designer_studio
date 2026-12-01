"use client";

import * as React from "react";
import {
  Toast as HeroToast,
  ToastProvider as HeroToastProvider,
  ToastTitle as HeroToastTitle,
  ToastDescription as HeroToastDescription,
  ToastActionButton as HeroToastActionButton,
  ToastCloseButton as HeroToastCloseButton,
} from "@heroui/react";

export type ToastProps = React.ComponentProps<typeof HeroToast>;
export type ToastActionElement = React.ReactElement;

export const ToastProvider = HeroToastProvider;
export const ToastViewport = () => null;
export const Toast = HeroToast;
export const ToastTitle = HeroToastTitle;
export const ToastDescription = HeroToastDescription;
export const ToastAction = HeroToastActionButton;
export const ToastClose = HeroToastCloseButton;
