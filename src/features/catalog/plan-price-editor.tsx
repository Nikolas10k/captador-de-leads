"use client";
import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updatePlanPrices } from "@/features/leads/actions";

const money = (v: number) => (v ? String(v).replace(".", ",") : "");

/** Preço editável do plano (só admin) */
export function PlanPriceEditor({ planId, setup, monthly }: { planId: string; setup: number; monthly: number }) {
  const [s, setS] = React.useState(money(setup));
  const [m, setM] = React.useState(money(monthly));
  const [pending, start] = React.useTransition();
  const dirty = s !== money(setup) || m !== money(monthly);
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await updatePlanPrices(planId, s, m);
          if (r.ok) toast.success("Preço atualizado");
          else toast.error(r.message ?? "Não deu certo.");
        });
      }}
    >
      <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
        Implantação
        <Input value={s} onChange={(e) => setS(e.target.value)} inputMode="decimal" placeholder="0" className="h-8 w-24 text-[13px]" />
      </label>
      <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
        Mensal
        <Input value={m} onChange={(e) => setM(e.target.value)} inputMode="decimal" placeholder="0" className="h-8 w-24 text-[13px]" />
      </label>
      {dirty && (
        <Button type="submit" size="sm" disabled={pending}>
          Salvar
        </Button>
      )}
    </form>
  );
}
