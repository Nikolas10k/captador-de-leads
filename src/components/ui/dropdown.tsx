"use client";
import * as React from "react";
import { DropdownMenu as M } from "radix-ui";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** Não-modal: permite abrir dialogs a partir dos itens sem conflito de foco. */
export function Dropdown(props: React.ComponentProps<typeof M.Root>) {
  return <M.Root modal={false} {...props} />;
}
export const DropdownTrigger = M.Trigger;

export function DropdownContent({ className, align = "end", ...props }: React.ComponentProps<typeof M.Content>) {
  return (
    <M.Portal>
      <M.Content
        align={align}
        sideOffset={6}
        collisionPadding={12}
        className={cn(
          "z-50 min-w-44 rounded-xl border border-border bg-elevated p-1 text-sm shadow-lg outline-none",
          "data-[state=open]:animate-[pop-in_140ms_var(--ease-out-soft)]",
          className,
        )}
        {...props}
      />
    </M.Portal>
  );
}

const itemCls =
  "relative flex h-8 cursor-default select-none items-center gap-2 rounded-md px-2 text-[13px] text-foreground outline-none data-[disabled]:opacity-50 data-[highlighted]:bg-muted [&_svg]:size-4 [&_svg]:text-muted-foreground";

export function DropdownItem({
  className,
  destructive,
  ...props
}: React.ComponentProps<typeof M.Item> & { destructive?: boolean }) {
  return <M.Item className={cn(itemCls, destructive && "text-negative [&_svg]:text-negative", className)} {...props} />;
}

export function DropdownCheckItem({ className, children, ...props }: React.ComponentProps<typeof M.CheckboxItem>) {
  return (
    <M.CheckboxItem className={cn(itemCls, "pl-8", className)} {...props}>
      <M.ItemIndicator className="absolute left-2 inline-flex">
        <Check />
      </M.ItemIndicator>
      {children}
    </M.CheckboxItem>
  );
}

export function DropdownLabel({ className, ...props }: React.ComponentProps<typeof M.Label>) {
  return <M.Label className={cn("px-2 pb-1 pt-1.5 text-xs font-medium text-muted-foreground", className)} {...props} />;
}

export function DropdownSeparator() {
  return <M.Separator className="-mx-1 my-1 h-px bg-border" />;
}
