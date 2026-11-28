import Link from "next/link";
import { Suspense } from "react";
import { CalendarClock, FlaskConical, Radar, TimerReset } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { cn } from "@/lib/utils";
import { formatTime, relativeFromNow } from "@/lib/format";
import { getToday, type LeadCard } from "@/features/leads/queries";
import { getCatalog } from "@/features/catalog/queries";
import { LeadRow } from "@/features/leads/components/lead-row";

export const metadata = { title: "Hoje" };

export default function TodayPage({ searchParams }: PageProps<"/painel">) {
  return (
    <Suspense fallback={<TodaySkeleton />}>
      <TodayContent searchParams={searchParams} />
    </Suspense>
  );
}

function greeting(now: number) {
  const h = Number(new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "numeric", hourCycle: "h23" }).format(now));
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

async function TodayContent({ searchParams }: { searchParams: PageProps<"/painel">["searchParams"] }) {
  const { ver } = await searchParams;
  const data = await getToday(ver === "equipe" ? "todos" : ver === "meus" ? "meus" : undefined);
  const effective = data.scope;
  const { team } = await getCatalog();
  const ownerName = (id: string | null) => (effective === "todos" ? team.find((t) => t.user_id === id)?.display_name : undefined);
  const { now } = data;

  const dateLabel = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long", day: "numeric", month: "long" }).format(now);
  const stats = [
    { label: "Reuniões hoje", value: data.meetings.length, icon: CalendarClock },
    { label: "Testes terminando", value: data.trials.length, icon: FlaskConical },
    { label: "Follow-ups atrasados", value: data.overdue.length, icon: TimerReset, alert: data.overdue.length > 0 },
    { label: "Prospects sem contato", value: data.queueTotal, icon: Radar },
  ];

  return (
    <>
      <PageHeader
        title={`${greeting(now)}, ${data.me.name.split(" ")[0]}`}
        description={<span className="first-letter:uppercase">{dateLabel}</span>}
        actions={
          <div role="tablist" aria-label="De quem" className="inline-flex items-center rounded-lg border border-border bg-muted/70 p-0.5">
            {(
              [
                ["meus", "Meus leads"],
                ["equipe", "Equipe"],
              ] as const
            ).map(([v, label]) => {
              const active = (v === "equipe") === (effective === "todos");
              return (
                <Link
                  key={v}
                  href={`/painel?ver=${v}`}
                  role="tab"
                  aria-selected={active}
                  className={cn(
                    "inline-flex h-8 items-center rounded-md px-3 text-[13px] font-medium transition-colors",
                    active ? "border border-border bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {label}
                </Link>
              );
            })}
          </div>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-4">
            <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
              <s.icon className={cn("size-4", s.alert && "text-negative")} />
              {s.label}
            </div>
            <p className={cn("tabular mt-2 text-2xl font-semibold tracking-tight", s.alert && "text-negative")}>{s.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <div className="flex flex-col gap-6">
          <Section
            title="Reuniões de hoje"
            description="Abra a ficha antes: a descoberta e as objeções estão lá."
            leads={data.meetings}
            empty="Nenhuma reunião marcada para hoje."
            context={(l) => <span className="font-medium text-foreground">{formatTime(l.meeting_at)}</span>}
            ownerName={ownerName}
          />
          <Section
            title="Testes grátis terminando"
            description="Fale com o cliente e mande a proposta antes do fim do teste."
            leads={data.trials}
            empty="Nenhum teste terminando nos próximos dois dias."
            context={(l) => (
              <span className={cn("font-medium", new Date(l.trial_ends_at!).getTime() < now ? "text-negative" : "text-foreground")}>
                Termina {relativeFromNow(l.trial_ends_at!, now)}
              </span>
            )}
            ownerName={ownerName}
          />
          <Section
            title="Follow-ups"
            description="Atrasados primeiro, depois os de hoje."
            leads={[...data.overdue, ...data.today]}
            empty="Nenhum follow-up pendente. Bom momento para prospectar."
            withDone
            context={(l) => {
              const late = new Date(l.next_action_at!).getTime() < now - 60_000;
              return (
                <span className="min-w-0 truncate">
                  <span className={cn("font-medium", late ? "text-negative" : "text-foreground")}>
                    {late ? `Venceu ${relativeFromNow(l.next_action_at!, now)}` : formatTime(l.next_action_at)}
                  </span>
                  {l.next_action && <span> · {l.next_action}</span>}
                </span>
              );
            }}
            ownerName={ownerName}
          />
        </div>

        <Section
          title="Comece por estes"
          description={`Os prospects com melhor encaixe que ainda não receberam contato${data.queueTotal > data.queue.length ? ` (de ${data.queueTotal})` : ""}.`}
          leads={data.queue}
          showReason
          empty="Todos os prospects já receberam contato. Hora de encontrar novos clientes."
          emptyAction={
            <Button asChild size="sm">
              <Link href="/painel/buscar">Encontrar clientes</Link>
            </Button>
          }
          footer={
            data.queueTotal > data.queue.length ? (
              <Link
                href={`/painel/leads?etapa=novo&ordem=nota${effective === "meus" ? "&dono=meus" : ""}`}
                className="block border-t border-border px-5 py-3 text-center text-[13px] font-medium text-primary hover:bg-muted/40"
              >
                Ver todos os {data.queueTotal} prospects
              </Link>
            ) : null
          }
          ownerName={ownerName}
        />
      </div>
    </>
  );
}

function Section({
  title,
  description,
  leads,
  empty,
  emptyAction,
  context,
  showReason,
  withDone,
  footer,
  ownerName,
}: {
  title: string;
  description: string;
  leads: LeadCard[];
  empty: string;
  emptyAction?: React.ReactNode;
  context?: (l: LeadCard) => React.ReactNode;
  showReason?: boolean;
  withDone?: boolean;
  footer?: React.ReactNode;
  ownerName: (id: string | null) => string | undefined;
}) {
  return (
    <Card className="overflow-hidden">
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            {title}
            <span className="tabular rounded-md bg-muted px-1.5 text-xs font-medium text-muted-foreground">{leads.length}</span>
          </span>
        }
        description={description}
        className="pb-3"
      />
      {leads.length === 0 ? (
        <div className="flex flex-col items-start gap-3 px-5 pb-5 text-sm text-muted-foreground">
          <p>{empty}</p>
          {emptyAction}
        </div>
      ) : (
        <ul className="divide-y divide-border border-t border-border">
          {leads.map((l) => (
            <LeadRow key={l.id} lead={l} context={context?.(l)} showReason={showReason} withDone={withDone} owner={ownerName(l.owner_id)} />
          ))}
        </ul>
      )}
      {footer}
    </Card>
  );
}

function TodaySkeleton() {
  return (
    <div>
      <Skeleton className="h-8 w-56" />
      <Skeleton className="mt-2 h-4 w-40" />
      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[84px] rounded-xl" />
        ))}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Skeleton className="h-80 rounded-xl" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
    </div>
  );
}
