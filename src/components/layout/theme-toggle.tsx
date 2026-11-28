"use client";
import * as React from "react";
import { useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";
import { Dropdown, DropdownContent, DropdownItem, DropdownTrigger } from "@/components/ui/dropdown";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className, side = "right" }: { className?: string; side?: "right" | "top" | "bottom" }) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const Icon = !mounted ? Sun : resolvedTheme === "dark" ? Moon : Sun;
  const options = [
    { value: "light", label: "Claro", icon: Sun },
    { value: "dark", label: "Escuro", icon: Moon },
    { value: "system", label: "Seguir o sistema", icon: Monitor },
  ];
  return (
    <Dropdown>
      <Tooltip content="Tema" side={side}>
        <DropdownTrigger
          aria-label="Alterar tema"
          className={cn(
            "inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
            className,
          )}
        >
          <Icon className="size-4" />
        </DropdownTrigger>
      </Tooltip>
      <DropdownContent align="start" side={side === "right" ? "right" : "bottom"}>
        {options.map((o) => (
          <DropdownItem key={o.value} onSelect={() => setTheme(o.value)} className={cn(mounted && theme === o.value && "bg-muted")}>
            <o.icon />
            {o.label}
          </DropdownItem>
        ))}
      </DropdownContent>
    </Dropdown>
  );
}
