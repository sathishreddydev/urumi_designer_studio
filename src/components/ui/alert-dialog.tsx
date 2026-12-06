"use client";

import * as React from "react";
import { Modal, Button } from "@heroui/react";
import { cn } from "@/lib/utils";

const AlertDialogContext = React.createContext<{
  open: boolean;
  setOpen: (v: boolean) => void;
}>({ open: false, setOpen: () => {} });

function AlertDialog({
  open: controlledOpen,
  onOpenChange,
  children,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}) {
  const [internal, setInternal] = React.useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internal;
  const setOpen = (v: boolean) => { setInternal(v); onOpenChange?.(v); };
  return (
    <AlertDialogContext.Provider value={{ open, setOpen }}>
      {children}
    </AlertDialogContext.Provider>
  );
}

const AlertDialogTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { asChild?: boolean }
>(({ children, onClick, asChild, ...props }, ref) => {
  const { setOpen } = React.useContext(AlertDialogContext);
  if (asChild) {
    const child = React.Children.only(children) as React.ReactElement<
      React.ButtonHTMLAttributes<HTMLButtonElement>
    >;
    return React.cloneElement(child, {
      ...props,
      onClick: (event) => {
        setOpen(true);
        onClick?.(event);
        child.props.onClick?.(event);
      },
    });
  }
  return (
    <button ref={ref} {...props} onClick={(e) => { setOpen(true); onClick?.(e); }}>
      {children}
    </button>
  );
});
AlertDialogTrigger.displayName = "AlertDialogTrigger";

function AlertDialogContent({ children, className }: { children: React.ReactNode; className?: string }) {
  const { open, setOpen } = React.useContext(AlertDialogContext);
  return (
    <Modal isOpen={open} onOpenChange={setOpen}>
      <Modal.Backdrop>
        <Modal.Container>
          <Modal.Dialog className={cn("rounded-xl bg-background p-6 shadow-xl max-w-md w-full mx-4", className)}>
            {children}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}

const AlertDialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex flex-col space-y-2 pb-4", className)} {...props} />
);

const AlertDialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end", className)} {...props} />
);

const AlertDialogTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h2 ref={ref} className={cn("text-lg font-semibold leading-none tracking-tight", className)} {...props} />
  )
);
AlertDialogTitle.displayName = "AlertDialogTitle";

const AlertDialogDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <p ref={ref} className={cn("text-sm text-muted", className)} {...props} />
  )
);
AlertDialogDescription.displayName = "AlertDialogDescription";

// ── AlertDialogAction ──────────────────────────────────────────────────────
// Closes the dialog then fires the caller's onClick.
// Styled as a solid HeroUI Button. Passes through className so callers can
// override colour (e.g. bg-danger for destructive actions).
const AlertDialogAction = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ children, onClick, className, disabled, ...props }, ref) => {
  const { setOpen } = React.useContext(AlertDialogContext);
  return (
    <Button 
      variant="danger"
      ref={ref}
      className={cn(
        "min-w-[80px]",
        className,
      )}
      isDisabled={disabled}
      onPress={(e) => {
        // Only close the dialog if the action doesn't handle its own close logic.
        // We close first so the mutation fires after the dialog is gone.
        setOpen(false);
        // Synthesise a mouse event so onClick callers work normally.
        onClick?.(e as unknown as React.MouseEvent<HTMLButtonElement>);
      }}
      {...(props as any)}
    >
      {children}
    </Button>
  );
});
AlertDialogAction.displayName = "AlertDialogAction";

// ── AlertDialogCancel ──────────────────────────────────────────────────────
// Closes the dialog. Styled as a bordered/ghost HeroUI Button.
const AlertDialogCancel = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ children, onClick, className, disabled, ...props }, ref) => {
  const { setOpen } = React.useContext(AlertDialogContext);
  return (
    <Button
      ref={ref}
      variant="outline"
      className={cn("min-w-[80px]", className)}
      isDisabled={disabled}
      onPress={(e) => {
        setOpen(false);
        onClick?.(e as unknown as React.MouseEvent<HTMLButtonElement>);
      }}
      {...(props as any)}
    >
      {children}
    </Button>
  );
});
AlertDialogCancel.displayName = "AlertDialogCancel";

export {
  AlertDialog, AlertDialogTrigger, AlertDialogContent,
  AlertDialogHeader, AlertDialogFooter, AlertDialogTitle,
  AlertDialogDescription, AlertDialogAction, AlertDialogCancel,
};
