"use client";
import * as React from "react";
import { Tooltip as T } from "radix-ui";
import { cn } from "@/lib/utils";
import { Shortcut } from "./kbd";

export const TooltipProvider = ({ children }: { children: React.ReactNode }) => (
  <T.Provider delayDuration={350} skipDelayDuration={200}>
    {children}
  </T.Provider>
);

export function Tooltip({
  content,
  shortcut,
  side = "top",
  children,
  className,
}: {
  content: React.ReactNode;
  shortcut?: string[];
  side?: "top" | "right" | "bottom" | "left";
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <T.Root>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content
          side={side}
          sideOffset={6}
          className={cn(
            "z-[60] flex items-center gap-2 rounded-md border border-border bg-elevated px-2 py-1 text-xs font-medium text-foreground shadow-md",
            "data-[state=delayed-open]:animate-in origin-(--radix-tooltip-content-transform-origin)",
            className,
          )}
        >
          {content}
          {shortcut && <Shortcut keys={shortcut} />}
        </T.Content>
      </T.Portal>
    </T.Root>
  );
}
