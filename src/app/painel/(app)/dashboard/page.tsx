import Link from "next/link";
import { Suspense } from "react";
import { CalendarCheck, FlaskConical, MessageCircle, Trophy } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar } from "@/components/ui/avatar";
import { PageHeader } from "@/components/layout/page-header";
import { cn } from "@/lib/utils";
import { formatCurrency, startOfTodayBR } from "@/lib/format";
import { requireMember } from "@/features/auth/session";
import { getCatalog } from "@/features/catalog/queries";
import { getDashboard } from "@/features/leads/queries";
import { productMeta } from "@/features/catalog/playbook";
import { ProductTag } from "@/features/leads/components/lead-badges";

export const metadata = { title: "Resultados" };

const PERIODS = [
  { value: "7d", label: "7 dias" },
  { value: "30d", label: "30 dias" },
  { value: "mes", label: "Este mês" },
  { value: "90d", label: "90 dias" },
] as const;
type Period = (typeof PERIODS)[number]["value"];

function rangeFor(period: Period) {
  const to = new Date(Date.now() + 60_000);
  const today = startOfTodayBR();
  if (period === "mes") {
    const ymd = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(today);
    return { from: new Date(`${ymd.slice(0, 8)}01T00:00:00-03:00`), to };
  }
  const days = period === "7d" ? 7 : period === "90d" ? 90 : 30;
  return { from: new Date(today.getTime() - (days - 1) * 86400000), to };
}

export default function DashboardPage({ searchParams }: PageProps<"/painel/dashboard">) {
  return (
    <Suspense fallback={<DashSkeleton />}>
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}

const pct = (n: number, d: number) => (d > 0 ? `${Math.round((n / d) * 100)}%` : "—");

async function DashboardContent({ searchParams }: { searchParams: PageProps<"/painel/dashboard">["searchParams"] }) {
  const sp = await searchParams;
  const period: Period = PERIODS.some((p) => p.value === sp.periodo) ? (sp.periodo as Period) : "30d";
  const [me, catalog] = await Promise.all([requireMember(), getCatalog()]);
  const dono = typeof sp.dono === "string" && catalog.team.some((t) => t.user_id === sp.dono) ? sp.dono : undefined;
  const { from, to } = rangeFor(period);
  const m = await getDashboard(from, to, dono);
  const link = (extra: Record<string, string | undefined>) => {
    const qs = new URLSearchParams();
    const merged = { periodo: period, dono, ...extra };
    for (const [k, v] of Object.entries(merged)) if (v) qs.set(k, v);
    return `/painel/dashboard?${qs}`;
  };

  const kpis = [
    { label: "Primeiros contatos", value: String(m.contacts), sub: `${m.leads_created} leads novos no período`, icon: MessageCircle },
    { label: "Reuniões marcadas", value: String(m.meetings), sub: `${pct(m.meetings, m.contacts)} dos contatos`, icon: CalendarCheck },
    { label: "Testes iniciados", value: String(m.trials), sub: `${pct(m.trials, m.meetings)} das reuniões`, icon: FlaskConical },
    { label: "Vendas fechadas", value: String(m.won), sub: m.won ? `${formatCurrency(m.won_mrr)}/mês · ${formatCurrency(m.won_setup)} de implantação` : "Nenhuma ainda", icon: Trophy, accent: m.won > 0 },
  ];
  const funnelMax = Math.max(1, ...m.funnel.map((f) => f.reached));

  return (
    <>
      <PageHeader
        title="Resultados"
        description={dono ? `De ${catalog.team.find((t) => t.user_id === dono)?.display_name}` : "Da equipe toda"}
        actions={
          <>
            <Tabs items={catalog.team.length > 1 ? [{ href: link({ dono: undefined }), label: "Equipe", active: !dono }, ...catalog.team.map((t) => ({ href: link({ dono: t.user_id }), label: t.display_name.split(" ")[0], active: dono === t.user_id }))] : []} />
            <Tabs items={PERIODS.map((p) => ({ href: link({ periodo: p.value }), label: p.label, active: p.value === period }))} />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label} className="p-5">
            <p className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
              <k.icon className={cn("size-4", k.accent && "text-positive")} /> {k.label}
            </p>
            <p className={cn("tabular mt-3 text-[28px] font-semibold leading-none tracking-tight", k.accent && "text-positive")}>{k.value}</p>
            <p className="mt-2 truncate text-xs text-muted-foreground">{k.sub}</p>
          </Card>
        ))}
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Card className="p-5">
          <p className="text-[13px] font-medium text-muted-foreground">Em negociação (reunião, teste e proposta)</p>
          <p className="tabular mt-2 text-2xl font-semibold tracking-tight">{formatCurrency(m.pipeline_mrr)}/mês</p>
          <p className="mt-1 text-xs text-muted-foreground">Soma das mensalidades propostas. Defina o plano na ficha para entrar aqui.</p>
        </Card>
        <Card className="p-5">
          <p className="text-[13px] font-medium text-muted-foreground">Tempo médio até fechar</p>
          <p className="tabular mt-2 text-2xl font-semibold tracking-tight">{m.avg_days_to_close != null ? `${String(m.avg_days_to_close).replace(".", ",")} dias` : "—"}</p>
          <p className="mt-1 text-xs text-muted-foreground">Da entrada do lead até a venda, no período.</p>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Conversão por etapa" description="Leads do período que chegaram a cada etapa." />
          <ul className="grid gap-3 px-5 pb-5 pt-4">
            {m.funnel.map((f, i) => (
              <li key={f.stage}>
                <div className="flex items-baseline justify-between text-[13px]">
                  <span>{f.name}</span>
                  <span className="tabular">
                    <b className="font-semibold">{f.reached}</b>
                    {i > 0 && <span className="text-muted-foreground"> · {pct(f.reached, m.funnel[i - 1].reached)}</span>}
                  </span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary/80" style={{ width: `${Math.max(f.reached > 0 ? 2 : 0, (f.reached / funnelMax) * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Por produto" description="Leads em aberto, vendas e receita no período." />
          <div className="overflow-x-auto px-5 pb-5 pt-3">
            <table className="w-full text-[13px]">
              <thead className="text-left text-xs text-muted-foreground">
                <tr>
                  <th className="py-2 font-medium">Produto</th>
                  <th className="py-2 text-right font-medium">Em aberto</th>
                  <th className="py-2 text-right font-medium">Vendas</th>
                  <th className="py-2 text-right font-medium">MRR fechado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {m.by_product.map((p) => (
                  <tr key={p.product}>
                    <td className="py-2">{productMeta(p.product) ? <ProductTag product={p.product} /> : <span className="text-muted-foreground">Sem produto</span>}</td>
                    <td className="tabular py-2 text-right">{p.open}</td>
                    <td className="tabular py-2 text-right">{p.won}</td>
                    <td className="tabular py-2 text-right">{formatCurrency(p.won_mrr)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {!dono && m.by_owner.length > 1 && (
          <Card>
            <CardHeader title="Equipe" description="Atividade e vendas de cada vendedor no período." />
            <ul className="divide-y divide-border px-5 pb-3 pt-2">
              {m.by_owner.map((o, i) => (
                <li key={o.owner_id} className="flex items-center gap-3 py-2.5">
                  <span className="tabular w-4 text-xs text-muted-foreground">{i + 1}</span>
                  <Avatar name={o.name} className="size-7 text-[10px]" />
                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{o.name}</span>
                  <span className="tabular grid grid-cols-4 gap-4 text-right text-xs text-muted-foreground">
                    <span title="Leads novos">{o.leads}<span className="block text-[10px]">leads</span></span>
                    <span title="Primeiros contatos">{o.contacts}<span className="block text-[10px]">contatos</span></span>
                    <span title="Reuniões">{o.meetings}<span className="block text-[10px]">reuniões</span></span>
                    <span title="Vendas" className="text-foreground">{o.won}<span className="block text-[10px] text-muted-foreground">vendas</span></span>
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Card>
          <CardHeader title="Onde estão os leads agora" description="Todas as etapas, independente do período." />
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2 px-5 pb-5 pt-4 text-[13px] sm:grid-cols-3">
            {m.stages.map((s) => (
              <li key={s.stage}>
                <Link href={`/painel/leads?etapa=${s.stage}${dono ? `&dono=${dono}` : ""}`} className="flex justify-between gap-2 hover:text-primary">
                  <span className="text-muted-foreground">{s.name}</span>
                  <span className="tabular font-semibold">{s.count}</span>
                </Link>
              </li>
            ))}
          </ul>
          {m.lost_reasons.length > 0 && (
            <div className="border-t border-border px-5 py-4">
              <p className="text-[13px] font-medium">Motivos de perda no período</p>
              <ul className="mt-2 grid gap-1 text-[13px]">
                {m.lost_reasons.map((r) => (
                  <li key={r.reason} className="flex justify-between gap-3">
                    <span className="truncate text-muted-foreground">{r.reason}</span>
                    <span className="tabular">{r.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </div>
      <p className="mt-6 text-xs text-subtle-foreground">
        {me.role === "admin" ? "Vendas fechadas aqui viram contratos no Givance Gestão automaticamente." : "Suas vendas fechadas entram na carteira da Givance automaticamente."}
      </p>
    </>
  );
}

function Tabs({ items }: { items: { href: string; label: string; active: boolean }[] }) {
  if (items.length === 0) return null;
  return (
    <nav className="inline-flex items-center rounded-lg border border-border bg-muted/70 p-0.5">
      {items.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.active ? "page" : undefined}
          className={cn(
            "inline-flex h-8 items-center whitespace-nowrap rounded-md px-3 text-[13px] font-medium transition-colors",
            t.active ? "border border-border bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

function DashSkeleton() {
  return (
    <div>
      <Skeleton className="h-8 w-40" />
      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  );
}
