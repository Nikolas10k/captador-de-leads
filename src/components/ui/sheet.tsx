"use client";
import * as React from "react";
import { Dialog } from "radix-ui";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Painel lateral (drawer) com animação de entrada/saída. */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-black/25 dark:bg-black/55"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={description ? undefined : undefined}>
              <motion.div
                className={cn(
                  "fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-border bg-card shadow-lg outline-none sm:max-w-[560px] sm:rounded-l-2xl",
                  className,
                )}
                initial={reduce ? { opacity: 0 } : { x: "100%" }}
                animate={reduce ? { opacity: 1 } : { x: 0 }}
                exit={reduce ? { opacity: 0 } : { x: "100%" }}
                transition={{ type: "tween", ease: [0.22, 1, 0.36, 1], duration: 0.32 }}
              >
                <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
                  <div className="min-w-0">
                    <Dialog.Title className="text-base font-semibold tracking-tight">{title}</Dialog.Title>
                    {description ? (
                      <Dialog.Description className="mt-0.5 text-[13px] text-muted-foreground">{description}</Dialog.Description>
                    ) : (
                      <Dialog.Description className="sr-only">Formulário</Dialog.Description>
                    )}
                  </div>
                  <Dialog.Close
                    className="-mr-1.5 inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
                    aria-label="Fechar painel"
                  >
                    <X className="size-4" />
                  </Dialog.Close>
                </div>
                {footer ? (
                  <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
                ) : (
                  <div className="flex min-h-0 flex-1 flex-col">{children}</div>
                )}
                {footer && <div className="border-t border-border bg-card px-5 py-4 sm:px-6">{footer}</div>}
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
