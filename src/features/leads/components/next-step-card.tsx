"use client";
import * as React from "react";
import { toast } from "sonner";
import { ArrowRight, CalendarPlus, Check, FlaskConical, MessageCircle, RotateCcw, Send, Trophy } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { formatDateTime, fromLocalInputValue, relativeFromNow, toLocalInputValue } from "@/lib/format";
import { PLAYBOOK, STAGE_GUIDE, type ProductId } from "@/features/catalog/playbook";
import type { Plan } from "@/features/catalog/queries";
import { LostReasonDialog } from "@/features/pipeline/lost-reason-dialog";
import { moveStage, scheduleMeeting, setNextAction, startTrial } from "../actions";
import { STAGES, type StageId } from "../options";
import type { Lead } from "../queries";
import { CloseDealDialog } from "./close-deal-dialog";

const FLOW: StageId[] = ["novo", "contato_feito", "reuniao", "teste", "proposta_enviada", "ganho"];

type Props = {
  lead: Pick<
    Lead,
    "id" | "name" | "stage_id" | "product_id" | "meeting_at" | "trial_started_at" | "trial_ends_at" | "next_action" | "next_action_at" | "plan_id" | "setup_value" | "monthly_value" | "lost_reason" | "won_at"
  >;
  plans: Plan[];
};

export function NextStepCard({ lead, plans }: Props) {
  const [pending, start] = React.useTransition();
  const [lostOpen, setLostOpen] = React.useState(false);
  const [closeOpen, setCloseOpen] = React.useState(false);
  const [meeting, setMeeting] = React.useState(toLocalInputValue(lead.meeting_at));
  const stage = lead.stage_id as StageId;
  const product = lead.product_id as ProductId | null;
  const trial = product ? PLAYBOOK[product].trial : true;
  const guide = STAGE_GUIDE[stage];
  const flow = trial ? FLOW : FLOW.filter((s) => s !== "teste");
  const currentIdx = flow.indexOf(stage);

  const run = (fn: () => Promise<{ ok?: boolean; message?: string }>, success?: string) =>
    start(async () => {
      const r = await fn();
      if (r.ok) {
        if (success || r.message) toast.success(success ?? r.message!);
      } else toast.error(r.message ?? "Não deu certo agora. Tente de novo.");
    });

  return (
    <Card className="overflow-hidden">
      {/* Progresso no funil */}
      <ol className="flex border-b border-border bg-muted/40" aria-label="Etapas do funil">
        {flow.map((s, i) => {
          const done = stage !== "perdido" && i < currentIdx;
          const current = s === stage;
          return (
            <li
              key={s}
              aria-current={current ? "step" : undefined}
              className={cn(
                "relative flex flex-1 items-center justify-center gap-1 px-1 py-2.5 text-center text-[11px] font-medium sm:text-xs",
                current ? "text-foreground" : done ? "text-positive" : "text-subtle-foreground",
              )}
            >
              {done && <Check className="hidden size-3 sm:block" />}
              <span className="truncate">{STAGES.find((x) => x.value === s)?.label}</span>
              {current && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-primary" />}
            </li>
          );
        })}
      </ol>

      <div className="p-5">
        <p className="text-xs font-medium uppercase tracking-wider text-subtle-foreground">Próximo passo</p>
        <h2 className="mt-1 text-lg font-semibold tracking-tight">{guide.title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{guide.text}</p>
        {product && ["contato_feito", "reuniao"].includes(stage) && (
          <p className="mt-2 rounded-lg bg-primary-soft px-3 py-2 text-[13px] text-primary-soft-foreground">
            <span className="font-medium">Objetivo da reunião:</span> {PLAYBOOK[product].meetingGoal}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {stage === "novo" && (
            <>
              <Button asChild>
                <a href="#whatsapp">
                  <MessageCircle /> Abordar no WhatsApp
                </a>
              </Button>
              <Button variant="outline" disabled={pending} onClick={() => run(() => moveStage(lead.id, "contato_feito"), "Movido para Primeiro contato")}>
                Já fiz contato <ArrowRight />
              </Button>
            </>
          )}

          {(stage === "contato_feito" || stage === "reuniao") && (
            <form
              className="flex flex-wrap items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const iso = fromLocalInputValue(meeting);
                if (!iso) return toast.error("Escolha dia e hora da reunião.");
                run(() => scheduleMeeting(lead.id, iso), stage === "reuniao" ? "Reunião remarcada" : "Reunião marcada");
              }}
            >
              <label htmlFor="meeting-at" className="sr-only">
                Dia e hora da reunião
              </label>
              <Input id="meeting-at" type="datetime-local" value={meeting} onChange={(e) => setMeeting(e.target.value)} className="w-auto" />
              <Button type="submit" variant={stage === "reuniao" ? "outline" : "default"} disabled={pending}>
                <CalendarPlus /> {stage === "reuniao" ? "Remarcar" : "Marcar reunião"}
              </Button>
            </form>
          )}

          {stage === "reuniao" && (
            <>
              {trial ? (
                <Button disabled={pending} onClick={() => run(() => startTrial(lead.id), "Teste grátis de 7 dias iniciado")}>
                  <FlaskConical /> Começar teste de 7 dias
                </Button>
              ) : (
                <Button disabled={pending} onClick={() => run(() => moveStage(lead.id, "proposta_enviada"), "Proposta registrada")}>
                  <Send /> Enviei a proposta
                </Button>
              )}
            </>
          )}

          {stage === "teste" && (
            <>
              <Button disabled={pending} onClick={() => run(() => moveStage(lead.id, "proposta_enviada"), "Proposta registrada")}>
                <Send /> Enviei a proposta
              </Button>
              <Button variant="outline" onClick={() => setCloseOpen(true)}>
                <Trophy /> Fechar venda
              </Button>
            </>
          )}

          {stage === "proposta_enviada" && (
            <Button onClick={() => setCloseOpen(true)}>
              <Trophy /> Fechar venda
            </Button>
          )}

          {stage === "perdido" && (
            <Button variant="outline" disabled={pending} onClick={() => run(() => moveStage(lead.id, "contato_feito"), "Lead reaberto")}>
              <RotateCcw /> Reabrir negociação
            </Button>
          )}

          {!["ganho", "perdido"].includes(stage) && (
            <Button variant="ghost" className="text-negative hover:text-negative" onClick={() => setLostOpen(true)}>
              Perdido
            </Button>
          )}
        </div>

        {stage === "reuniao" && lead.meeting_at && (
          <p className="mt-3 text-[13px] text-muted-foreground">
            Reunião {formatDateTime(lead.meeting_at)} ({relativeFromNow(lead.meeting_at)})
          </p>
        )}
        {stage === "teste" && lead.trial_ends_at && <TrialBar start={lead.trial_started_at} end={lead.trial_ends_at} />}
        {stage === "perdido" && lead.lost_reason && (
          <p className="mt-3 rounded-lg bg-negative-soft px-3 py-2 text-[13px] text-negative">Motivo: {lead.lost_reason}</p>
        )}

        {!["ganho", "perdido"].includes(stage) && <NextActionEditor lead={lead} />}
      </div>

      <LostReasonDialog
        open={lostOpen}
        leadName={lead.name}
        pending={pending}
        onCancel={() => setLostOpen(false)}
        onConfirm={(reason) => {
          setLostOpen(false);
          run(() => moveStage(lead.id, "perdido", reason), "Marcado como perdido");
        }}
      />
      {closeOpen && (
        <CloseDealDialog
          open={closeOpen}
          onOpenChange={setCloseOpen}
          leadId={lead.id}
          leadName={lead.name}
          plans={plans}
          planId={lead.plan_id}
          setup={lead.setup_value}
          monthly={lead.monthly_value}
        />
      )}
    </Card>
  );
}

function TrialBar({ start, end }: { start: string | null; end: string }) {
  const [now] = React.useState(() => Date.now());
  const s = start ? new Date(start).getTime() : new Date(end).getTime() - 7 * 86400000;
  const e = new Date(end).getTime();
  const pct = Math.min(100, Math.max(0, ((now - s) / (e - s)) * 100));
  const late = now > e;
  return (
    <div className="mt-4">
      <div className="flex justify-between text-[13px]">
        <span className="text-muted-foreground">Teste grátis</span>
        <span className={cn("font-medium", late && "text-negative")}>{late ? `Terminou ${relativeFromNow(end, now)}` : `Termina ${relativeFromNow(end, now)}`}</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", late ? "bg-negative" : "bg-warning")} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function NextActionEditor({ lead }: { lead: Props["lead"] }) {
  const [text, setText] = React.useState(lead.next_action ?? "");
  const [at, setAt] = React.useState(toLocalInputValue(lead.next_action_at));
  const [pending, start] = React.useTransition();
  const dirty = text !== (lead.next_action ?? "") || at !== toLocalInputValue(lead.next_action_at);

  return (
    <form
      className="mt-5 grid gap-2 border-t border-border pt-4 sm:grid-cols-[1fr_auto_auto] sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await setNextAction(lead.id, text, fromLocalInputValue(at));
          if (r.ok) toast.success("Próxima ação salva");
          else toast.error(r.errors?.next_action ?? r.message ?? "Não deu certo agora.");
        });
      }}
    >
      <div className="grid gap-1.5">
        <label htmlFor="na-text" className="text-[13px] font-medium">
          Lembrete
        </label>
        <Input id="na-text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ex.: ligar para confirmar a reunião" />
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="na-at" className="text-[13px] font-medium">
          Quando
        </label>
        <Input id="na-at" type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} className="sm:w-52" />
      </div>
      <Button type="submit" variant="outline" disabled={pending || !dirty}>
        Salvar
      </Button>
    </form>
  );
}
