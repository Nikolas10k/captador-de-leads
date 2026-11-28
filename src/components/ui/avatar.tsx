import { cn, initials } from "@/lib/utils";

const HUES = [272, 160, 65, 15, 235, 310, 195, 120];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const h = HUES[hash(name) % HUES.length];
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tracking-wide",
        "bg-[oklch(0.94_0.04_var(--h))] text-[oklch(0.42_0.12_var(--h))] ring-1 ring-inset ring-[oklch(0.85_0.05_var(--h)/0.5)]",
        "dark:bg-[oklch(0.3_0.05_var(--h))] dark:text-[oklch(0.86_0.08_var(--h))] dark:ring-[oklch(0.45_0.06_var(--h)/0.5)]",
        className,
      )}
      style={{ ["--h" as string]: h }}
    >
      {initials(name)}
    </span>
  );
}
