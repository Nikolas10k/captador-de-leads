"use client";
import * as React from "react";
import { Calculator, Check } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PLAYBOOK, segmentByKey, type ProductId, type Question } from "@/features/catalog/playbook";
import type { Plan } from "@/features/catalog/queries";
import { saveDiscovery } from "../actions";

type Answers = Record<string, string>;

const num = (v: string | undefined) => {
  if (!v) return null;
  const n = Number(v.replace(/[R$\s.]/g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : null;
};

export function DiscoveryCard({
  leadId,
  product,
  segment,
  discovery,
  plans,
  planId,
}: {
  leadId: string;
  product: ProductId;
  segment: string | null;
  discovery: Answers;
  plans: Plan[];
  planId: string | null;
}) {
  const [answers, setAnswers] = React.useState<Answers>(discovery);
  const [saved, setSaved] = React.useState<string | null>(null);
  const questions = PLAYBOOK[product].discovery;
  const answered = questions.filter((q) => answers[q.key]).length;

  const save = (key: string, value: string) => {
    if ((discovery[key] ?? "") === value) return;
    saveDiscovery(leadId, key, value).then((r) => {
      if (r.ok) {
        setSaved(key);
        setTimeout(() => setSaved((s) => (s === key ? null : s)), 1600);
      }
    });
  };

  return (
    <Card>
      <CardHeader
        title="Descoberta"
        description="Pergunte mais do que fala. Os números viram o argumento do fechamento."
        action={<span className="tabular text-xs text-muted-foreground">{answered}/{questions.length} respondidas</span>}
      />
      <div className="grid gap-4 px-5 pb-5 pt-4">
        {questions.map((q) => (
          <QuestionField
            key={q.key}
            q={q}
            value={answers[q.key] ?? ""}
            saved={saved === q.key}
            onChange={(v) => setAnswers((a) => ({ ...a, [q.key]: v }))}
            onCommit={(v) => save(q.key, v)}
          />
        ))}
        <RoiBox product={product} segment={segment} answers={answers} plans={plans} planId={planId} />
      </div>
    </Card>
  );
}

function QuestionField({
  q,
  value,
  saved,
  onChange,
  onCommit,
}: {
  q: Question;
  value: string;
  saved: boolean;
  onChange: (v: string) => void;
  onCommit: (v: string) => void;
}) {
  const id = `dq-${q.key}`;
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-medium">
          {q.label}
        </label>
        <span className={cn("flex items-center gap-1 text-xs text-positive transition-opacity", saved ? "opacity-100" : "opacity-0")} aria-live="polite">
          <Check className="size-3" /> salvo
        </span>
      </div>
      {q.kind === "choice" ? (
        <NativeSelect
          id={id}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            onCommit(e.target.value);
          }}
        >
          <option value="">Ainda não sei</option>
          {q.options!.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </NativeSelect>
      ) : q.kind === "text" ? (
        <Textarea id={id} rows={2} className="min-h-0" value={value} onChange={(e) => onChange(e.target.value)} onBlur={(e) => onCommit(e.target.value)} />
      ) : (
        <Input
          id={id}
          inputMode={q.kind === "money" ? "decimal" : "numeric"}
          placeholder={q.kind === "money" ? "R$" : ""}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={(e) => onCommit(e.target.value)}
          className="sm:max-w-48"
        />
      )}
      {q.hint && <p className="text-xs text-muted-foreground">{q.hint}</p>}
    </div>
  );
}

/** Conta do fechamento com os números do cliente (ou da referência do segmento) */
function RoiBox({ product, segment, answers, plans, planId }: { product: ProductId; segment: string | null; answers: Answers; plans: Plan[]; planId: string | null }) {
  const plan = plans.find((p) => p.id === planId) ?? plans.find((p) => p.name === "Profissional") ?? plans[0];
  const monthly = plan?.monthly_value ?? 0;
  const seg = segmentByKey(segment);
  let lines: React.ReactNode[] = [];
  let usesReference = false;

  if (product === "agente") {
    const ref = seg?.roi ?? { contatos: 200, foraPct: 35, taxa: 7, valor: 450, rotuloValor: "Cliente fechado" };
    const contatos = num(answers.contatos_mes) ?? ref.contatos;
    const valor = num(answers.valor_medio) ?? ref.valor;
    usesReference = !num(answers.contatos_mes) || !num(answers.valor_medio);
    const fora = Math.round((contatos * ref.foraPct) / 100);
    const recuperados = Math.max(1, Math.round(fora / ref.taxa));
    const receita = recuperados * valor;
    lines = [
      <>Cerca de <b>{fora}</b> dos {contatos} contatos/mês chegam fora do horário ({ref.foraPct}%).</>,
      <>Se o agente converter só 1 em {ref.taxa}, são <b>{recuperados} clientes</b> a mais por mês.</>,
      <>A {formatCurrency(valor)} cada: <b className="text-positive">{formatCurrency(receita)}/mês</b> recuperados.</>,
      monthly > 0 && <>O plano {plan?.name} custa {formatCurrency(monthly)}/mês: <b>se paga {Math.max(1, Math.floor(receita / monthly))}x</b>.</>,
    ];
  } else if (product === "estoque") {
    const perdas = num(answers.perdas_mes);
    if (perdas) {
      const ganho = Math.round(perdas * 0.3);
      lines = [
        <>Perda estimada de <b>{formatCurrency(perdas)}/mês</b>.</>,
        <>Reduzindo só 30% com perdas registradas e alertas: <b className="text-positive">{formatCurrency(ganho)}/mês</b>.</>,
        monthly > 0 && <>O plano {plan?.name} custa {formatCurrency(monthly)}/mês: <b>{ganho >= monthly ? `se paga ${Math.floor(ganho / monthly)}x` : "quase se paga só com isso"}</b>.</>,
      ];
    }
  } else if (product === "social") {
    const ticket = num(answers.ticket);
    if (ticket && monthly > 0) {
      const vendas = Math.max(1, Math.ceil(monthly / ticket));
      lines = [<>Com ticket de {formatCurrency(ticket)}, <b>{vendas} {vendas === 1 ? "venda" : "vendas"} a mais por mês</b> pagam o plano {plan?.name} ({formatCurrency(monthly)}/mês).</>];
    }
  } else if (product === "site") {
    const ticket = num(answers.ticket);
    if (ticket) lines = [<>Um cliente novo por mês vindo do Google já vale <b className="text-positive">{formatCurrency(ticket)}</b>.</>];
  }

  const shown = lines.filter(Boolean);
  if (shown.length === 0) return null;
  return (
    <div className="rounded-xl border border-border bg-muted/40 p-4">
      <p className="flex items-center gap-2 text-[13px] font-semibold">
        <Calculator className="size-4 text-primary" /> A conta do fechamento
      </p>
      <ul className="mt-2 grid gap-1 text-[13px] text-muted-foreground [&_b]:font-semibold [&_b]:text-foreground">
        {shown.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ul>
      {usesReference && (
        <p className="mt-2 text-xs text-subtle-foreground">
          Usando números de referência{seg?.roi ? ` de ${seg.label.toLowerCase()} (${seg.roi.rotuloValor.toLowerCase()})` : ""}. Preencha com os números do cliente.
        </p>
      )}
    </div>
  );
}
