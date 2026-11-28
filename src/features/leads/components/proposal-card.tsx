"use client";
import * as React from "react";
import { toast } from "sonner";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/format";
import type { Plan } from "@/features/catalog/queries";
import { setPlan } from "../actions";

const money = (v: number | null | undefined) => (v == null ? "" : String(v).replace(".", ","));

export function ProposalCard({
  leadId,
  plans,
  planId,
  setup,
  monthly,
  locked,
}: {
  leadId: string;
  plans: Plan[];
  planId: string | null;
  setup: number | null;
  monthly: number | null;
  locked: boolean;
}) {
  const [selected, setSelected] = React.useState(planId);
  const [s, setS] = React.useState(money(setup));
  const [m, setM] = React.useState(money(monthly));
  const [pending, start] = React.useTransition();

  const choose = (p: Plan) => {
    setSelected(p.id);
    setS(money(p.setup_value || null));
    setM(money(p.monthly_value || null));
  };

  const save = () =>
    start(async () => {
      const r = await setPlan(leadId, selected, s, m);
      if (r.ok) toast.success("Proposta salva");
      else toast.error(r.message ?? "Não deu certo agora.");
    });

  if (plans.length === 0) return null;
  return (
    <Card>
      <CardHeader title="Plano e proposta" description={locked ? "Valores da venda fechada." : "Escolha pelo porte do cliente. Dá para ajustar os valores."} />
      <div className="grid gap-2 px-5 pt-4">
        {plans.map((p) => {
          const active = selected === p.id;
          return (
            <button
              key={p.id}
              type="button"
              disabled={locked}
              onClick={() => choose(p)}
              aria-pressed={active}
              className={cn(
                "rounded-lg border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring disabled:cursor-default",
                active ? "border-primary bg-primary-soft" : "border-border hover:border-border-strong",
              )}
            >
              <span className="flex items-baseline justify-between gap-2">
                <span className="text-[13px] font-semibold">{p.name}</span>
                <span className="tabular text-[13px] font-medium">
                  {p.monthly_value ? `${formatCurrency(p.monthly_value)}/mês` : "a definir"}
                </span>
              </span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {[p.limits, p.setup_value ? `implantação ${formatCurrency(p.setup_value)}` : null].filter(Boolean).join(" · ")}
              </span>
              {p.ideal_for && <span className="mt-0.5 block text-xs text-subtle-foreground">{p.ideal_for}</span>}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-3 px-5 pb-5 pt-4">
        <Field label="Implantação (R$)" htmlFor="pp-setup">
          <Input id="pp-setup" inputMode="decimal" value={s} disabled={locked} onChange={(e) => setS(e.target.value)} />
        </Field>
        <Field label="Mensalidade (R$)" htmlFor="pp-monthly">
          <Input id="pp-monthly" inputMode="decimal" value={m} disabled={locked} onChange={(e) => setM(e.target.value)} />
        </Field>
        {!locked && (
          <Button variant="outline" className="col-span-2" disabled={pending} onClick={save}>
            {pending ? "Salvando…" : "Salvar proposta"}
          </Button>
        )}
      </div>
    </Card>
  );
}
