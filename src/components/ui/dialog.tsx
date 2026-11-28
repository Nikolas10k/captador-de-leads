"use client";
import * as React from "react";
import { AlertDialog as AD, Dialog as D } from "radix-ui";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

type PanelProps = React.ComponentPropsWithoutRef<typeof motion.div> & { reduce: boolean | null };

/** Painel animado; repassa ref e props do Radix (role, foco, teclado). */
const Panel = React.forwardRef<HTMLDivElement, PanelProps>(({ children, className, reduce, ...props }, ref) => (
  <motion.div
    ref={ref}
    {...props}
    className={cn(
      "pointer-events-auto relative w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-lg outline-none sm:p-6",
      className,
    )}
    initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }}
    animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
    exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }}
    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
  >
    {children}
  </motion.div>
));
Panel.displayName = "Panel";

const overlay = (
  <motion.div
    className="fixed inset-0 z-50 bg-black/30 dark:bg-black/60"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.15 }}
  />
);

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <D.Portal forceMount>
            <D.Overlay asChild forceMount>
              {overlay}
            </D.Overlay>
            <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center p-4">
            <D.Content asChild forceMount>
              <Panel reduce={reduce} className={className}>
                <div className="mb-4 flex items-start justify-between gap-4">
                  <div>
                    <D.Title className="text-base font-semibold tracking-tight">{title}</D.Title>
                    <D.Description className={cn("mt-1 text-[13px] text-muted-foreground", !description && "sr-only")}>
                      {description ?? "Formulário"}
                    </D.Description>
                  </div>
                  <D.Close
                    aria-label="Fechar"
                    className="-mr-1.5 -mt-1 inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
                  >
                    <X className="size-4" />
                  </D.Close>
                </div>
                {children}
              </Panel>
            </D.Content>
            </div>
          </D.Portal>
        )}
      </AnimatePresence>
    </D.Root>
  );
}

/** Confirmação destrutiva que nomeia exatamente o que será afetado. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = "Voltar",
  destructive = true,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: React.ReactNode;
  description: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}) {
  const reduce = useReducedMotion();
  return (
    <AD.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <AD.Portal forceMount>
            <AD.Overlay asChild forceMount>
              {overlay}
            </AD.Overlay>
            <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center p-4">
            <AD.Content asChild forceMount>
              <Panel reduce={reduce}>
                <AD.Title className="text-base font-semibold tracking-tight">{title}</AD.Title>
                <AD.Description className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</AD.Description>
                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <AD.Cancel asChild>
                    <Button variant="outline">{cancelLabel}</Button>
                  </AD.Cancel>
                  <AD.Action asChild>
                    <Button variant={destructive ? "destructive" : "default"} onClick={onConfirm}>
                      {confirmLabel}
                    </Button>
                  </AD.Action>
                </div>
              </Panel>
            </AD.Content>
            </div>
          </AD.Portal>
        )}
      </AnimatePresence>
    </AD.Root>
  );
}
