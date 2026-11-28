import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7 shrink-0", className)} aria-hidden>
      <rect width="32" height="32" rx="8" fill="var(--primary)" />
      <path d="M21.5 11.2A7 7 0 1 0 23 16h-6.5" fill="none" stroke="var(--primary-foreground)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ collapsed }: { collapsed?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      {!collapsed && (
        <span className="flex flex-col leading-none">
          <span className="text-[15px] font-semibold tracking-tight">Givance</span>
          <span className="mt-0.5 text-[11px] font-medium text-muted-foreground">Comercial</span>
        </span>
      )}
    </span>
  );
}
