import { cn } from "@/lib/utils";

/** Ilustração em traço fino e neutro (sem cartoon), para estados vazios. */
export function EmptyIllustration({ variant = "clientes", className }: { variant?: "clientes" | "busca" | "sistemas" | "grafico"; className?: string }) {
  const stroke = "var(--border-strong)";
  const accent = "var(--primary)";
  return (
    <svg viewBox="0 0 160 112" className={cn("h-28 w-40", className)} fill="none" aria-hidden>
      <rect x="20" y="14" width="120" height="84" rx="10" fill="var(--card)" stroke={stroke} />
      <rect x="20" y="14" width="120" height="18" rx="10" fill="var(--muted)" />
      <path d="M20 32h120" stroke={stroke} />
      <circle cx="31" cy="23" r="2.5" fill={stroke} />
      <circle cx="39" cy="23" r="2.5" fill={stroke} />
      {variant === "clientes" && (
        <>
          <circle cx="48" cy="56" r="9" stroke={stroke} strokeWidth="1.5" />
          <path d="M34 82c2-8 8-12 14-12s12 4 14 12" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
          <rect x="72" y="50" width="48" height="5" rx="2.5" fill="var(--muted)" />
          <rect x="72" y="61" width="32" height="5" rx="2.5" fill="var(--muted)" />
          <circle cx="118" cy="80" r="11" fill={accent} opacity="0.12" />
          <path d="M118 75v10M113 80h10" stroke={accent} strokeWidth="1.75" strokeLinecap="round" />
        </>
      )}
      {variant === "busca" && (
        <>
          <circle cx="74" cy="62" r="14" stroke={stroke} strokeWidth="1.5" />
          <path d="M84 72l12 12" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <path d="M68 62h12" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
      {variant === "sistemas" && (
        <>
          <rect x="34" y="44" width="26" height="22" rx="5" stroke={stroke} strokeWidth="1.5" />
          <rect x="67" y="44" width="26" height="22" rx="5" stroke={stroke} strokeWidth="1.5" />
          <rect x="100" y="44" width="26" height="22" rx="5" stroke={accent} strokeWidth="1.5" strokeDasharray="3 3" />
          <path d="M113 50v10M108 55h10" stroke={accent} strokeWidth="1.5" strokeLinecap="round" />
          <rect x="34" y="74" width="92" height="5" rx="2.5" fill="var(--muted)" />
        </>
      )}
      {variant === "grafico" && (
        <>
          <path d="M34 84h92" stroke={stroke} />
          <path d="M36 78l20-12 16 6 22-18 28-10" stroke={accent} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
          <path d="M36 78l20-12 16 6 22-18 28-10V84H36z" fill={accent} opacity="0.06" />
        </>
      )}
    </svg>
  );
}

export function EmptyState({
  title,
  description,
  action,
  variant,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  variant?: "clientes" | "busca" | "sistemas" | "grafico";
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <EmptyIllustration variant={variant} />
      <h3 className="mt-5 text-[15px] font-semibold tracking-tight">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
