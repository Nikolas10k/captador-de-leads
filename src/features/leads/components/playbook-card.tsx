import { FileText, ShieldAlert } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { PLAYBOOK, segmentByKey, type ProductId } from "@/features/catalog/playbook";
import type { Fit } from "@/features/catalog/fit";
import { ProductTag } from "./lead-badges";

export function PlaybookCard({ product, segment, crossSell }: { product: ProductId; segment: string | null; crossSell: Fit[] }) {
  const pb = PLAYBOOK[product];
  const seg = segmentByKey(segment);
  return (
    <Card>
      <CardHeader title="Roteiro" description={pb.pitch} />
      <div className="grid gap-4 px-5 pb-5 pt-4">
        {seg?.material && (
          <a
            href={seg.material.href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5 text-[13px] transition-colors hover:border-border-strong hover:bg-muted/40"
          >
            <FileText className="size-4 text-primary" />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{seg.material.label}</span>
              <span className="block text-xs text-muted-foreground">Mande depois da reunião, retomando um número que o cliente disse.</span>
            </span>
          </a>
        )}

        {seg?.funilDoCliente && (
          <div>
            <p className="text-[13px] font-medium">Funil que o cliente vai ter no painel</p>
            <p className="mt-1 text-xs text-muted-foreground">{seg.funilDoCliente.join(" → ")}</p>
          </div>
        )}

        <div>
          <p className="text-[13px] font-medium">Objeções</p>
          <div className="mt-1.5 divide-y divide-border rounded-lg border border-border">
            {pb.objections.map(([q, a]) => (
              <details key={q} className="group px-3 py-2">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[13px] font-medium">
                  “{q}”
                  <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-1.5 text-[13px] text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
        </div>

        <div className="rounded-lg bg-warning-soft px-3 py-2.5">
          <p className="flex items-center gap-1.5 text-[13px] font-medium">
            <ShieldAlert className="size-4" /> Não prometer
          </p>
          <ul className="mt-1 list-disc pl-5 text-xs text-muted-foreground">
            {pb.neverPromise.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>

        {crossSell.length > 0 && (
          <div>
            <p className="text-[13px] font-medium">Também encaixa</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {crossSell.map((f) => (
                <span key={f.product} title={f.reasons.join(" · ")} className="inline-flex items-center gap-1">
                  <ProductTag product={f.product} />
                  <span className="tabular text-xs text-muted-foreground">{f.score}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
