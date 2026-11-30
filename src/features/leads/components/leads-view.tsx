"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Download, Search, UserRoundCheck, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, NativeSelect } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { formatCurrency, formatDate, relativeFromNow } from "@/lib/format";
import { PRODUCT_META, SEGMENTS } from "@/features/catalog/playbook";
import type { TeamMember } from "@/features/catalog/queries";
import { bulkAssign } from "../actions";
import { STAGES, TEMPERATURES, REGIONS } from "../options";
import type { LeadCard, LeadFilters } from "../queries";
import { FitBadge, ProductTag, StageTag } from "./lead-badges";

type Props = { leads: LeadCard[]; counts: { sem: number; com: number }; filters: LeadFilters; team: TeamMember[]; isAdmin: boolean; now: number };

export function LeadsView({ leads, counts, filters, team, isAdmin, now }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = React.useState(filters.q ?? "");
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [pending, start] = React.useTransition();
  const people = Object.fromEntries(team.map((t) => [t.user_id, t.display_name]));

  const setParam = React.useCallback(
    (key: string, value: string | undefined) => {
      const next = new URLSearchParams(params.toString());
      if (value) next.set(key, value);
      else next.delete(key);
      router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
    },
    [params, pathname, router],
  );

  // Busca com atraso curto enquanto digita
  React.useEffect(() => {
    if ((filters.q ?? "") === q) return;
    const t = setTimeout(() => setParam("q", q.trim() || undefined), 300);
    return () => clearTimeout(t);
  }, [q, filters.q, setParam]);

  const activeFilters = Object.entries(filters).filter(([k, v]) => v && k !== "ordem" && k !== "q" && k !== "acao").length;
  const allSelected = leads.length > 0 && selected.size === leads.length;
  const clearFilters = () => router.replace(filters.acao ? `${pathname}?acao=${filters.acao}` : pathname);
  const exportHref = `/painel/leads/exportar${params.size ? `?${params}` : ""}`;

  return (
    <div className="flex flex-col gap-4">
      {/* Abas: separa quem ainda não foi trabalhado de quem já teve contato */}
      <Segmented
        ariaLabel="Mostrar leads"
        layoutId="leads-acao"
        value={filters.acao ?? "todos"}
        onChange={(v) => {
          const next = new URLSearchParams(params.toString());
          if (v === "todos") next.delete("acao");
          else next.set("acao", v);
          next.delete("ordem");
          router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
        }}
        className="self-start max-w-full overflow-x-auto scrollbar-none"
        options={[
          { value: "todos", label: <>Todos <Count n={counts.sem + counts.com} /></> },
          { value: "sem", label: <>Sem ação <Count n={counts.sem} /></>, title: "Ninguém mandou mensagem, ligou ou anotou nada ainda" },
          { value: "com", label: <>Com ação <Count n={counts.com} /></>, title: "Já teve contato, nota, ação concluída ou mudança de etapa" },
        ]}
      />

      {/* Filtros */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              data-search-input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por nome, Instagram, categoria ou telefone"
              className="pl-9"
              aria-label="Buscar leads"
            />
          </div>
          <div className="flex gap-2">
            <NativeSelect aria-label="Ordenar" value={filters.ordem ?? (filters.acao === "com" ? "ultima" : "recentes")} onChange={(e) => setParam("ordem", e.target.value)} className="w-auto">
              <option value="recentes">Mais recentes</option>
              <option value="nota">Melhor encaixe</option>
              <option value="acao">Próxima ação</option>
              <option value="ultima">Última ação</option>
            </NativeSelect>
            <Button variant="outline" asChild>
              <a href={exportHref} download>
                <Download /> <span className="hidden sm:inline">CSV</span>
              </a>
            </Button>
          </div>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          <FilterSelect label="Produto" value={filters.produto} onChange={(v) => setParam("produto", v)}>
            {Object.entries(PRODUCT_META).map(([id, m]) => (
              <option key={id} value={id}>
                {m.short}
              </option>
            ))}
            <option value="sem">Sem produto</option>
          </FilterSelect>
          <FilterSelect label="Segmento" value={filters.segmento} onChange={(v) => setParam("segmento", v)}>
            {SEGMENTS.filter((s) => !filters.produto || s.product === filters.produto).map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect label="Etapa" value={filters.etapa} onChange={(v) => setParam("etapa", v)}>
            {STAGES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect label="Temperatura" value={filters.temperatura} onChange={(v) => setParam("temperatura", v)}>
            {TEMPERATURES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect label="Responsável" value={filters.dono} onChange={(v) => setParam("dono", v)}>
            <option value="meus">Meus leads</option>
            {team.map((t) => (
              <option key={t.user_id} value={t.user_id}>
                {t.display_name}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect label="Região" value={filters.regiao} onChange={(v) => setParam("regiao", v)}>
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </FilterSelect>
          {activeFilters > 0 && (
            <Button variant="ghost" size="sm" className="h-9 shrink-0" onClick={clearFilters}>
              <X /> Limpar
            </Button>
          )}
        </div>
      </div>

      {/* Ação em lote */}
      {isAdmin && selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 shadow-sm">
          <span className="text-[13px] font-medium">{selected.size} selecionados</span>
          <span className="text-[13px] text-muted-foreground">· atribuir a</span>
          {team.map((t) => (
            <Button
              key={t.user_id}
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await bulkAssign([...selected], t.user_id);
                  if (r.ok) {
                    toast.success(r.message ?? "Atribuídos");
                    setSelected(new Set());
                  } else toast.error(r.message ?? "Não deu certo.");
                })
              }
            >
              <UserRoundCheck /> {t.display_name}
            </Button>
          ))}
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
            Cancelar
          </Button>
        </div>
      )}

      {leads.length === 0 ? (
        <Card>
          <EmptyState
            variant={activeFilters || filters.q ? "busca" : "clientes"}
            title={activeFilters || filters.q ? "Nenhum lead com esses filtros" : "Nenhum lead ainda"}
            description={activeFilters || filters.q ? "Tente outro termo ou limpe os filtros." : "Encontre negócios no Google Maps ou cadastre um lead com a tecla N."}
            action={
              activeFilters || filters.q ? (
                <Button variant="outline" onClick={clearFilters}>
                  Limpar filtros
                </Button>
              ) : (
                <Button asChild>
                  <Link href="/painel/buscar">Encontrar clientes</Link>
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <>
          {/* Desktop: tabela */}
          <Card className="hidden overflow-hidden md:block">
            <table className="w-full text-[13px]">
              <thead className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
                <tr>
                  {isAdmin && (
                    <th className="w-10 px-4 py-2.5">
                      <input
                        type="checkbox"
                        aria-label="Selecionar todos"
                        checked={allSelected}
                        onChange={(e) => setSelected(e.target.checked ? new Set(leads.map((l) => l.id)) : new Set())}
                        className="size-4 accent-[var(--primary)]"
                      />
                    </th>
                  )}
                  <th className="px-4 py-2.5 font-medium">Lead</th>
                  <th className="px-4 py-2.5 font-medium">Produto</th>
                  <th className="px-4 py-2.5 font-medium">Encaixe</th>
                  <th className="px-4 py-2.5 font-medium">Etapa</th>
                  <th className="px-4 py-2.5 font-medium">Última ação</th>
                  <th className="px-4 py-2.5 font-medium">Próxima ação</th>
                  <th className="px-4 py-2.5 font-medium">Responsável</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {leads.map((l) => (
                  <tr key={l.id} className={cn("transition-colors hover:bg-muted/40", selected.has(l.id) && "bg-primary-soft/50")}>
                    {isAdmin && (
                      <td className="px-4 py-2.5">
                        <input
                          type="checkbox"
                          aria-label={`Selecionar ${l.name}`}
                          checked={selected.has(l.id)}
                          onChange={(e) => {
                            const next = new Set(selected);
                            if (e.target.checked) next.add(l.id);
                            else next.delete(l.id);
                            setSelected(next);
                          }}
                          className="size-4 accent-[var(--primary)]"
                        />
                      </td>
                    )}
                    <td className="max-w-72 px-4 py-2.5">
                      <Link href={`/painel/leads/${l.id}`} className="flex items-center gap-2.5">
                        <Avatar name={l.name} className="size-7 text-[10px]" />
                        <span className="min-w-0">
                          <span className="block truncate font-medium hover:underline">{l.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">{[l.google_category, l.city_region].filter(Boolean).join(" · ") || "—"}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-2.5">
                      <ProductTag product={l.product_id} />
                    </td>
                    <td className="px-4 py-2.5">
                      <FitBadge score={l.score} temperature={l.temperature} />
                    </td>
                    <td className="px-4 py-2.5">
                      <StageTag stage={l.stage_id} />
                      {l.monthly_value != null && <span className="block text-xs text-muted-foreground">{formatCurrency(l.monthly_value)}/mês</span>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5">
                      <LastAction at={l.last_action_at} now={now} />
                    </td>
                    <td className="max-w-56 px-4 py-2.5">
                      {l.next_action_at ? (
                        <span className={cn("block truncate", new Date(l.next_action_at).getTime() < now && "text-negative")}>
                          {relativeFromNow(l.next_action_at, now)}
                          <span className="block truncate text-xs text-muted-foreground">{l.next_action}</span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">{(l.owner_id && people[l.owner_id]) || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          {/* Celular: cartões */}
          <ul className="grid gap-2 md:hidden">
            {leads.map((l) => (
              <li key={l.id}>
                <Link href={`/painel/leads/${l.id}`} className="flex items-start gap-3 rounded-xl border border-border bg-card p-3.5 shadow-xs active:bg-muted/40">
                  <Avatar name={l.name} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">{l.name}</span>
                      <FitBadge score={l.score} temperature={l.temperature} />
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <ProductTag product={l.product_id} />
                      <StageTag stage={l.stage_id} />
                    </span>
                    <span className="mt-1 block text-xs">
                      <LastAction at={l.last_action_at} now={now} />
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                      {l.next_action_at ? `${l.next_action ?? "Ação"} · ${formatDate(l.next_action_at)}` : [l.google_category, l.city_region].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function Count({ n }: { n: number }) {
  return <span className="tabular-nums text-muted-foreground">{n.toLocaleString("pt-BR")}</span>;
}

function LastAction({ at, now }: { at: string | null; now: number }) {
  if (!at) return <span className="inline-flex items-center gap-1.5 font-medium text-foreground"><span aria-hidden className="size-1.5 rounded-full bg-warning" />Nenhuma ação ainda</span>;
  return <span className="text-muted-foreground">{relativeFromNow(at, now)}</span>;
}

function FilterSelect({ label, value, onChange, children }: { label: string; value?: string; onChange: (v: string | undefined) => void; children: React.ReactNode }) {
  return (
    <NativeSelect
      aria-label={label}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value || undefined)}
      className={cn("h-9 w-auto shrink-0 text-[13px]", value && "border-primary text-primary")}
    >
      <option value="">{label}</option>
      {children}
    </NativeSelect>
  );
}
