import { Badge, StatusDot } from "@/components/ui/badge";
import { SistemaIcon } from "@/components/ui/sistema-icon";
import { hexAlpha, cn } from "@/lib/utils";
import { productMeta, segmentByKey } from "@/features/catalog/playbook";
import { STAGE_LABEL, STAGE_TONE, TEMPERATURE_LABEL, type StageId, type Temperature } from "../options";

export function ProductTag({ product, segment, className }: { product: string | null; segment?: string | null; className?: string }) {
  const meta = productMeta(product);
  if (!meta) return <Badge variant="outline" className={className}>Sem produto</Badge>;
  const seg = segmentByKey(segment);
  return (
    <span
      className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium leading-4", className)}
      style={{ background: hexAlpha(meta.color, 0.12), color: meta.color }}
    >
      <SistemaIcon name={meta.icon} className="size-3" />
      {meta.short}
      {seg && <span className="font-normal opacity-80">· {seg.label}</span>}
    </span>
  );
}

export function StageTag({ stage, className }: { stage: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground", className)}>
      <StatusDot color={STAGE_TONE[stage as StageId] ?? "var(--border-strong)"} />
      {STAGE_LABEL[stage as StageId] ?? stage}
    </span>
  );
}

const tempVariant: Record<Temperature, "negative" | "warning" | "neutral"> = { quente: "negative", morno: "warning", frio: "neutral" };

/** Nota de encaixe com o produto (0–100) */
export function FitBadge({ score, temperature, className }: { score: number; temperature: string | null; className?: string }) {
  const t = (temperature ?? "frio") as Temperature;
  return (
    <Badge variant={tempVariant[t]} className={cn("tabular", className)} title={`Encaixe ${score}/100 · ${TEMPERATURE_LABEL[t]}`}>
      {score}
      <span className="font-normal opacity-80">{TEMPERATURE_LABEL[t].toLowerCase()}</span>
    </Badge>
  );
}
