"use client";
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from "@dnd-kit/core";
import { Columns3, List } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { Input, NativeSelect } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { cn } from "@/lib/utils";
import { formatCurrency, formatDate, fromLocalInputValue } from "@/lib/format";
import type { Catalog } from "@/features/catalog/queries";
import { moveStage, scheduleMeeting, startTrial } from "@/features/leads/actions";
import { STAGES, STAGE_LABEL, STAGE_TONE, type StageId } from "@/features/leads/options";
import type { LeadCard } from "@/features/leads/queries";
import { FitBadge, ProductTag } from "@/features/leads/components/lead-badges";
import { CloseDealDialog } from "@/features/leads/components/close-deal-dialog";
import { LostReasonDialog } from "./lost-reason-dialog";

type View = "quadro" | "lista";
type Pending = { lead: LeadCard; to: StageId } | null;

export function KanbanBoard({ initialLeads, catalog }: { initialLeads: LeadCard[]; catalog: Catalog }) {
  const [leads, setLeads] = React.useState(initialLeads);
  const [prev, setPrev] = React.useState(initialLeads);
  if (initialLeads !== prev) {
    setPrev(initialLeads);
    setLeads(initialLeads);
  }
  const [view, setView] = React.useState<View>("quadro");
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [dialog, setDialog] = React.useState<Pending>(null);
  const [meetingAt, setMeetingAt] = React.useState("");
  const [busy, start] = React.useTransition();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );

  const byStage = React.useMemo(() => {
    const map = Object.fromEntries(STAGES.map((s) => [s.value, [] as LeadCard[]])) as Record<StageId, LeadCard[]>;
    for (const l of leads) map[l.stage_id as StageId]?.push(l);
    return map;
  }, [leads]);

  const setLocal = (id: string, stage: string) => setLeads((p) => p.map((l) => (l.id === id ? { ...l, stage_id: stage } : l)));

  const commit = (lead: LeadCard, to: StageId, fn: () => Promise<{ ok?: boolean; message?: string; errors?: Record<string, string> }>, ok: string) => {
    const from = lead.stage_id;
    setLocal(lead.id, to);
    start(async () => {
      const r = await fn();
      if (r.ok) toast.success(ok, { description: lead.name });
      else {
        setLocal(lead.id, from);
        toast.error(r.errors?.lost_reason ?? r.message ?? "Não conseguimos mover o lead.");
      }
    });
  };

  const requestMove = (lead: LeadCard, to: StageId) => {
    if (to === lead.stage_id) return;
    if (to === "perdido" || to === "ganho" || to === "reuniao") {
      setMeetingAt("");
      setDialog({ lead, to });
      return;
    }
    if (to === "teste") return commit(lead, to, () => startTrial(lead.id), "Teste grátis iniciado");
    commit(lead, to, () => moveStage(lead.id, to), `Movido para ${STAGE_LABEL[to]}`);
  };

  const onDragEnd = (e: DragEndEvent) => {
    setActiveId(null);
    const lead = leads.find((l) => l.id === e.active.id);
    if (lead && e.over) requestMove(lead, e.over.id as StageId);
  };

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Movendo ${leads.find((l) => l.id === active.id)?.name ?? "lead"}.`,
    onDragOver: ({ over }) => (over ? `Sobre ${STAGE_LABEL[over.id as StageId]}.` : "Fora das colunas."),
    onDragEnd: ({ over }) => (over ? `Solto em ${STAGE_LABEL[over.id as StageId]}.` : "Movimento cancelado."),
    onDragCancel: () => "Movimento cancelado.",
  };

  const activeLead = activeId ? leads.find((l) => l.id === activeId) : undefined;
  const plansOf = (product: string | null) => catalog.products.find((p) => p.id === product)?.plans ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented<View>
          ariaLabel="Visualização"
          layoutId="pipeline-view"
          value={view}
          onChange={setView}
          options={[
            { value: "quadro", label: <><Columns3 /> Quadro</> },
            { value: "lista", label: <><List /> Lista</> },
          ]}
        />
        <p className="text-[13px] text-muted-foreground" aria-live="polite">
          {busy ? "Salvando…" : `${leads.length} leads`}
        </p>
      </div>

      {view === "quadro" ? (
        <DndContext
          sensors={sensors}
          onDragStart={(e) => setActiveId(String(e.active.id))}
          onDragEnd={onDragEnd}
          onDragCancel={() => setActiveId(null)}
          accessibility={{
            announcements,
            screenReaderInstructions: {
              draggable: "Para mover, pressione espaço, use as setas para trocar de coluna e espaço para soltar. Esc cancela.",
            },
          }}
        >
          <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
            {STAGES.map((s) => (
              <Column key={s.value} stage={s.value} label={s.label} leads={byStage[s.value]} />
            ))}
          </div>
          <DragOverlay>{activeLead ? <CardBody lead={activeLead} dragging /> : null}</DragOverlay>
        </DndContext>
      ) : (
        <div className="grid gap-5">
          {STAGES.map((s) => (
            <section key={s.value} aria-labelledby={`l-${s.value}`}>
              <h2 id={`l-${s.value}`} className="mb-2 flex items-center gap-2 text-[13px] font-semibold">
                <span className="size-2 rounded-full" style={{ background: STAGE_TONE[s.value] }} />
                {s.label} <span className="font-normal text-muted-foreground">{byStage[s.value].length}</span>
              </h2>
              {byStage[s.value].length === 0 ? (
                <p className="text-[13px] text-muted-foreground">Nenhum lead nesta etapa.</p>
              ) : (
                <ul className="grid gap-2">
                  {byStage[s.value].map((l) => (
                    <li key={l.id} className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3 shadow-xs sm:flex-row sm:items-center sm:justify-between">
                      <CardText lead={l} />
                      <NativeSelect
                        aria-label={`Mover ${l.name} para`}
                        value={l.stage_id}
                        onChange={(e) => requestMove(l, e.target.value as StageId)}
                        className="h-8 w-full text-[13px] sm:w-44"
                      >
                        {STAGES.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </NativeSelect>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}

      {/* Reunião: pede a data */}
      <Modal
        open={dialog?.to === "reuniao"}
        onOpenChange={(v) => !v && setDialog(null)}
        title={`Reunião com ${dialog?.lead.name ?? ""}`}
        description="Marque dia e hora para ela aparecer na tela Hoje."
      >
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const iso = fromLocalInputValue(meetingAt);
            if (!dialog || !iso) return toast.error("Escolha dia e hora.");
            const lead = dialog.lead;
            setDialog(null);
            commit(lead, "reuniao", () => scheduleMeeting(lead.id, iso), "Reunião marcada");
          }}
        >
          <Input type="datetime-local" aria-label="Dia e hora" value={meetingAt} onChange={(e) => setMeetingAt(e.target.value)} autoFocus />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDialog(null)}>
              Voltar
            </Button>
            <Button type="submit">Marcar reunião</Button>
          </div>
        </form>
      </Modal>

      <LostReasonDialog
        open={dialog?.to === "perdido"}
        leadName={dialog?.lead.name ?? ""}
        onCancel={() => setDialog(null)}
        onConfirm={(reason) => {
          if (!dialog) return;
          const lead = dialog.lead;
          setDialog(null);
          commit(lead, "perdido", () => moveStage(lead.id, "perdido", reason), "Marcado como perdido");
        }}
      />

      {dialog?.to === "ganho" && (
        <CloseDealDialog
          open
          onOpenChange={(v) => !v && setDialog(null)}
          leadId={dialog.lead.id}
          leadName={dialog.lead.name}
          plans={plansOf(dialog.lead.product_id)}
          planId={dialog.lead.plan_id}
          setup={null}
          monthly={dialog.lead.monthly_value}
        />
      )}
    </div>
  );
}

function Column({ stage, label, leads }: { stage: StageId; label: string; leads: LeadCard[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const total = leads.reduce((sum, l) => sum + (l.monthly_value ?? 0), 0);
  return (
    <section
      ref={setNodeRef}
      aria-labelledby={`col-${stage}`}
      className={cn(
        "flex max-h-[calc(100dvh-220px)] w-[82vw] max-w-[296px] shrink-0 snap-start flex-col rounded-xl border bg-muted/50 sm:w-[296px]",
        isOver ? "border-primary" : "border-border",
      )}
    >
      <header className="flex items-center justify-between gap-2 px-3 py-2.5">
        <h2 id={`col-${stage}`} className="flex items-center gap-2 text-[13px] font-semibold">
          <span className="size-2 rounded-full" style={{ background: STAGE_TONE[stage] }} />
          {label}
          <span className="tabular font-normal text-muted-foreground">{leads.length}</span>
        </h2>
        {total > 0 && <span className="tabular text-xs text-muted-foreground">{formatCurrency(total)}/mês</span>}
      </header>
      <ul className="flex min-h-24 flex-col gap-2 overflow-y-auto px-2 pb-2">
        {leads.slice(0, 150).map((l) => (
          <DraggableCard key={l.id} lead={l} />
        ))}
        {leads.length > 150 && (
          <li className="px-2 py-2 text-center text-xs text-muted-foreground">
            +{leads.length - 150} na lista de{" "}
            <Link href={`/painel/leads?etapa=${stage}&ordem=nota`} className="font-medium text-primary hover:underline">
              Leads
            </Link>
          </li>
        )}
        {leads.length === 0 && <li className="px-2 py-6 text-center text-xs text-subtle-foreground">Arraste um lead para cá</li>}
      </ul>
    </section>
  );
}

function DraggableCard({ lead }: { lead: LeadCard }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: lead.id });
  return (
    <li ref={setNodeRef} className={cn(isDragging && "opacity-40")} {...attributes} {...listeners} aria-roledescription="lead arrastável">
      <CardBody lead={lead} />
    </li>
  );
}

function CardBody({ lead, dragging }: { lead: LeadCard; dragging?: boolean }) {
  return (
    <div
      className={cn(
        "cursor-grab touch-manipulation rounded-lg border border-border bg-card p-3 shadow-xs transition-shadow hover:shadow-sm active:cursor-grabbing",
        dragging && "rotate-1 shadow-lg",
      )}
    >
      <CardText lead={lead} />
    </div>
  );
}

function CardText({ lead }: { lead: LeadCard }) {
  return (
    <div className="flex min-w-0 gap-2.5">
      <Avatar name={lead.name} className="size-7 text-[10px]" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/painel/leads/${lead.id}`}
            onPointerDown={(e) => e.stopPropagation()}
            className="line-clamp-2 text-[13px] font-medium leading-snug hover:underline"
          >
            {lead.name}
          </Link>
          <FitBadge score={lead.score} temperature={lead.temperature} className="shrink-0" />
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <ProductTag product={lead.product_id} />
          {lead.next_action_at && <span className="text-[11px] text-muted-foreground">Próx.: {formatDate(lead.next_action_at)}</span>}
        </div>
      </div>
    </div>
  );
}
