"use client";

import * as React from "react";
import { Modal } from "@heroui/react";
import { cn } from "@/lib/utils";

// ── State context (for trigger-based usage) ───────────────────────────────────
const DialogCtx = React.createContext<{
  open: boolean;
  setOpen: (v: boolean) => void;
}>({ open: false, setOpen: () => {} });

// ── Dialog root ───────────────────────────────────────────────────────────────
function Dialog({
  open: controlled,
  onOpenChange,
  defaultOpen,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}) {
  const [internal, setInternal] = React.useState(defaultOpen ?? false);
  const open = controlled !== undefined ? controlled : internal;
  const setOpen = (v: boolean) => { setInternal(v); onOpenChange?.(v); };
  return (
    <DialogCtx.Provider value={{ open, setOpen }}>
      {children}
    </DialogCtx.Provider>
  );
}

// ── DialogTrigger (supports asChild) ─────────────────────────────────────────
const DialogTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { asChild?: boolean }
>(
  ({ asChild, children, onClick, ...props }, ref) => {
    const { setOpen } = React.useContext(DialogCtx);
    const handleClick: React.MouseEventHandler<HTMLButtonElement> = (event) => {
      setOpen(true);
      onClick?.(event);
    };
    if (asChild) {
      const child = React.Children.only(children) as React.ReactElement<
        React.ButtonHTMLAttributes<HTMLButtonElement>
      >;
      return React.cloneElement(child, {
        ...props,
        onClick: (event) => {
          handleClick(event);
          child.props.onClick?.(event);
        },
      });
    }
    return (
      <button ref={ref} {...props} onClick={handleClick}>
        {children}
      </button>
    );
  }
);
DialogTrigger.displayName = "DialogTrigger";

// ── DialogClose ───────────────────────────────────────────────────────────────
const DialogClose = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  ({ children, onClick, ...props }, ref) => {
    const { setOpen } = React.useContext(DialogCtx);
    return (
      <button ref={ref} {...props} onClick={(e) => { setOpen(false); onClick?.(e); }}>
        {children}
      </button>
    );
  }
);
DialogClose.displayName = "DialogClose";

// No-ops
const DialogOverlay = () => null;
const DialogPortal = ({ children }: { children: React.ReactNode }) => <>{children}</>;

// ── DialogContent — renders the HeroUI Modal ──────────────────────────────────
const DialogContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ children, className, ...props }, ref) => {
    const { open, setOpen } = React.useContext(DialogCtx);
    return (
      <Modal isOpen={open} onOpenChange={setOpen}>
        <Modal.Backdrop>
          <Modal.Container>
            <Modal.Dialog className={cn("max-h-[90vh] overflow-y-auto rounded-xl", className)}>
              <div ref={ref} {...props}>
                {children}
              </div>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    );
  }
);
DialogContent.displayName = "DialogContent";

// ── Layout ────────────────────────────────────────────────────────────────────
const DialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex flex-col space-y-1.5 pb-3", className)} {...props} />
);
DialogHeader.displayName = "DialogHeader";

const DialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end pt-3", className)} {...props} />
);
DialogFooter.displayName = "DialogFooter";

const DialogTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h2 ref={ref} className={cn("text-lg font-semibold leading-none tracking-tight", className)} {...props} />
  )
);
DialogTitle.displayName = "DialogTitle";

const DialogDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <p ref={ref} className={cn("text-sm text-default-500", className)} {...props} />
  )
);
DialogDescription.displayName = "DialogDescription";

export {
  Dialog, DialogTrigger, DialogClose, DialogOverlay, DialogPortal,
  DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription,
};
