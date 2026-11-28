import Link from "next/link";
import { Suspense } from "react";
import { FileText, Radar } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SistemaIcon } from "@/components/ui/sistema-icon";
import { PageHeader } from "@/components/layout/page-header";
import { hexAlpha } from "@/lib/utils";
import { formatCurrency } from "@/lib/format";
import { requireMember } from "@/features/auth/session";
import { getCatalog } from "@/features/catalog/queries";
import { PLAYBOOK, PRODUCT_META, segmentsOf, type ProductId } from "@/features/catalog/playbook";
import { PlanPriceEditor } from "@/features/catalog/plan-price-editor";

export const metadata = { title: "Produtos" };

export default function ProductsPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Produtos" description="O que a Givance vende, para quem e por quanto. Os preços aparecem nas propostas e no fechamento." />
      <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
        <ProductsContent />
      </Suspense>
    </div>
  );
}

async function ProductsContent() {
  const [catalog, me] = await Promise.all([getCatalog(), requireMember()]);
  const isAdmin = me.role === "admin";
  return (
    <div className="grid gap-6">
      {catalog.products.map((p) => {
        const meta = PRODUCT_META[p.id as ProductId];
        const pb = PLAYBOOK[p.id as ProductId];
        const segs = segmentsOf(p.id as ProductId);
        const materials = segs.filter((s) => s.material).map((s) => s.material!);
        const uniqueMaterials = materials.filter((m, i) => materials.findIndex((x) => x.href === m.href) === i);
        return (
          <Card key={p.id} className="overflow-hidden">
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex gap-3">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl" style={{ background: hexAlpha(meta.color, 0.12), color: meta.color }}>
                  <SistemaIcon name={meta.icon} className="size-5" />
                </span>
                <div>
                  <h2 className="text-base font-semibold tracking-tight">{p.name}</h2>
                  <p className="mt-0.5 max-w-xl text-[13px] text-muted-foreground">{p.tagline}</p>
                </div>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href="/painel/buscar">
                  <Radar /> Encontrar clientes
                </Link>
              </Button>
            </div>

            <div className="grid gap-6 border-t border-border p-5 lg:grid-cols-[1.2fr_1fr]">
              <div>
                <p className="text-[13px] font-medium">Planos</p>
                <ul className="mt-2 divide-y divide-border rounded-lg border border-border">
                  {p.plans.map((pl) => (
                    <li key={pl.id} className="grid gap-2 px-3 py-2.5">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-[13px] font-semibold">{pl.name}</span>
                        <span className="tabular text-[13px]">
                          {pl.monthly_value || pl.setup_value ? (
                            <>
                              {pl.monthly_value ? `${formatCurrency(pl.monthly_value)}/mês` : ""}
                              {pl.setup_value ? <span className="text-muted-foreground"> + {formatCurrency(pl.setup_value)} implantação</span> : ""}
                            </>
                          ) : (
                            <span className="text-warning">Preço a definir</span>
                          )}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">{[pl.limits, pl.ideal_for].filter(Boolean).join(" · ")}</p>
                      {isAdmin && <PlanPriceEditor planId={pl.id} setup={pl.setup_value} monthly={pl.monthly_value} />}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="grid content-start gap-4">
                <div>
                  <p className="text-[13px] font-medium">Para quem</p>
                  <p className="mt-1 text-[13px] text-muted-foreground">{segs.map((s) => s.label).join(", ")}</p>
                </div>
                <div>
                  <p className="text-[13px] font-medium">Objetivo da reunião</p>
                  <p className="mt-1 text-[13px] text-muted-foreground">{pb.meetingGoal}</p>
                </div>
                {uniqueMaterials.length > 0 && (
                  <div>
                    <p className="text-[13px] font-medium">Materiais</p>
                    <ul className="mt-1 grid gap-1">
                      {uniqueMaterials.map((m) => (
                        <li key={m.href}>
                          <a href={m.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[13px] text-primary hover:underline">
                            <FileText className="size-3.5" /> {m.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
