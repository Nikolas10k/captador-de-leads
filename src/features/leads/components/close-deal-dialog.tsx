"use client";
import * as React from "react";
import { toast } from "sonner";
import { PartyPopper } from "lucide-react";
import { Modal } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, Input, NativeSelect } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { formatCurrency } from "@/lib/format";
import type { Plan } from "@/features/catalog/queries";
import { closeDeal } from "../actions";

const money = (v: number | null | undefined) => (v == null ? "" : String(v).replace(".", ","));

export function CloseDealDialog({
  open,
  onOpenChange,
  leadId,
  leadName,
  plans,
  planId,
  setup,
  monthly,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  leadId: string;
  leadName: string;
  plans: Plan[];
  planId: string | null;
  setup: number | null;
  monthly: number | null;
}) {
  const initialPlan = plans.find((p) => p.id === planId) ?? plans[1] ?? plans[0];
  const [plan, setPlan] = React.useState(initialPlan?.id ?? "");
  const [setupValue, setSetup] = React.useState(money(setup ?? initialPlan?.setup_value));
  const [monthlyValue, setMonthly] = React.useState(money(monthly ?? initialPlan?.monthly_value));
  const [paid, setPaid] = React.useState(false);
  const [error, setError] = React.useState<string>();
  const [pending, start] = React.useTransition();

  return (
    <Modal open={open} onOpenChange={onOpenChange} title={`Fechar venda com ${leadName}`} description="O cliente e o contrato entram direto no Givance Gestão.">
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          setError(undefined);
          start(async () => {
            const r = await closeDeal(leadId, plan || null, setupValue, monthlyValue, paid);
            if (!r.ok) {
              setError(r.message);
              return;
            }
            onOpenChange(false);
            toast.success("Venda fechada!", { description: "Cliente e contrato registrados no Givance Gestão.", icon: <PartyPopper className="size-4" /> });
          });
        }}
      >
        {plans.length > 0 && (
          <Field label="Plano" htmlFor="cd-plan">
            <NativeSelect
              id="cd-plan"
              value={plan}
              onChange={(e) => {
                setPlan(e.target.value);
                const p = plans.find((x) => x.id === e.target.value);
                if (p) {
                  setSetup(money(p.setup_value));
                  setMonthly(money(p.monthly_value));
                }
              }}
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {p.monthly_value ? `${formatCurrency(p.monthly_value)}/mês` : "preço a definir"}
                </option>
              ))}
            </NativeSelect>
          </Field>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Implantação (R$)" htmlFor="cd-setup">
            <Input id="cd-setup" inputMode="decimal" value={setupValue} onChange={(e) => setSetup(e.target.value)} />
          </Field>
          <Field label="Mensalidade (R$)" htmlFor="cd-monthly">
            <Input id="cd-monthly" inputMode="decimal" value={monthlyValue} onChange={(e) => setMonthly(e.target.value)} />
          </Field>
        </div>
        <label className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5 text-[13px]">
          <span>
            <span className="font-medium">Implantação já foi paga</span>
            <span className="block text-xs text-muted-foreground">Se ainda não, aparece como “a receber” no Gestão.</span>
          </span>
          <Switch checked={paid} onCheckedChange={setPaid} aria-label="Implantação já foi paga" />
        </label>
        {error && (
          <p role="alert" className="rounded-lg bg-negative-soft px-3 py-2 text-[13px] text-negative">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Voltar
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Registrando…" : "Fechar venda"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
