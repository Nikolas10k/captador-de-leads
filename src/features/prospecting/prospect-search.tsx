"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ExternalLink, MapPin, Search, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, NativeSelect } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { SistemaIcon } from "@/components/ui/sistema-icon";
import { cn, hexAlpha } from "@/lib/utils";
import { formatPhone } from "@/lib/format";
import { useFormAction } from "@/lib/use-form-action";
import { PLAYBOOK, PRODUCT_META, segmentsOf, type ProductId } from "@/features/catalog/playbook";
import { DF_REGIONS, ENTORNO_CITIES } from "@/features/leads/options";
import { FitBadge } from "@/features/leads/components/lead-badges";
import { importProspects, searchProspects, type ProspectResult, type SearchState } from "./actions";

const PRODUCTS: ProductId[] = ["agente", "estoque", "social", "site", "sob_medida"];

export function ProspectSearch() {
  const router = useRouter();
  const [state, onSubmit, searching] = useFormAction<SearchState>(searchProspects, {});
  const [product, setProduct] = React.useState<ProductId>(state.query?.product ?? "agente");
  const [segment, setSegment] = React.useState<string | null>(state.query?.segment ?? segmentsOf("agente")[0].key);
  const [term, setTerm] = React.useState(state.query?.term ?? segmentsOf("agente")[0].searchTerms[0]);
  const [onlyNoSite, setOnlyNoSite] = React.useState(false);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [added, setAdded] = React.useState<Record<string, string>>({});
  const [importing, startImport] = React.useTransition();
  const e = state.errors ?? {};

  const segments = segmentsOf(product).filter((s) => s.searchTerms.length > 0);
  const currentSeg = segments.find((s) => s.key === segment);
  const results = (state.results ?? []).map((r) => ({ ...r, leadId: r.leadId ?? added[r.placeId] ?? null }));
  const available = results.filter((r) => !r.leadId);

  const pickProduct = (p: ProductId) => {
    setProduct(p);
    const first = segmentsOf(p).find((s) => s.searchTerms.length > 0);
    setSegment(first?.key ?? null);
    setTerm(first?.searchTerms[0] ?? "");
    setOnlyNoSite(p === "site");
  };

  const add = (items: ProspectResult[]) => {
    if (items.length === 0 || !state.query) return;
    startImport(async () => {
      const res = await importProspects(
        items.map((r) => ({
          placeId: r.placeId,
          name: r.name,
          address: r.address,
          phone: r.phone,
          isMobile: r.isMobile,
          website: r.website,
          rating: r.rating,
          reviews: r.reviews,
          mapsUrl: r.mapsUrl,
          category: r.category,
        })),
        state.query!,
      );
      if (res.ok) {
        toast.success(res.message ?? "Adicionados", { action: { label: "Ver em Hoje", onClick: () => router.push("/painel") } });
        setAdded((prev) => ({ ...prev, ...res.created }));
        setSelected(new Set());
      } else toast.error(res.message ?? "Não deu certo agora.");
    });
  };

  return (
    <div className="grid gap-6">
      <form onSubmit={onSubmit} noValidate>
        <input type="hidden" name="mode" value="new" />
        <input type="hidden" name="product" value={product} />
        <input type="hidden" name="segment" value={segment ?? ""} />
        <Card>
          <CardHeader title="O que você vai vender" description={PLAYBOOK[product].pitch} />
          <div className="grid grid-cols-2 gap-2 px-5 pt-4 sm:grid-cols-5">
            {PRODUCTS.map((p) => {
              const meta = PRODUCT_META[p];
              const active = p === product;
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={active}
                  onClick={() => pickProduct(p)}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
                    active ? "border-transparent" : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground",
                  )}
                  style={active ? { background: hexAlpha(meta.color, 0.12), color: meta.color, boxShadow: `inset 0 0 0 1.5px ${meta.color}` } : undefined}
                >
                  <SistemaIcon name={meta.icon} className="size-4 shrink-0" />
                  {meta.short}
                </button>
              );
            })}
          </div>

          {segments.length > 0 && (
            <div className="px-5 pt-5">
              <p className="mb-2 text-[13px] font-medium">Segmento-alvo</p>
              <div className="flex flex-wrap gap-1.5">
                {segments.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    aria-pressed={segment === s.key}
                    onClick={() => {
                      setSegment(s.key);
                      setTerm(s.searchTerms[0]);
                    }}
                    className={cn(
                      "rounded-full border px-3 py-1 text-[13px] transition-colors",
                      segment === s.key ? "border-primary bg-primary-soft font-medium text-primary-soft-foreground" : "border-border text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid gap-4 px-5 pb-5 pt-5 md:grid-cols-[1fr_240px_auto] md:items-end">
            <div className="grid gap-1.5">
              <label htmlFor="term" className="text-[13px] font-medium">
                Buscar no Google Maps
              </label>
              <Input id="term" name="term" value={term} onChange={(ev) => setTerm(ev.target.value)} aria-invalid={!!e.term} placeholder="Ex.: clínica odontológica" />
              {currentSeg && currentSeg.searchTerms.length > 1 && (
                <div className="flex flex-wrap gap-1">
                  {currentSeg.searchTerms.map((t) => (
                    <button key={t} type="button" onClick={() => setTerm(t)} className={cn("rounded-md px-1.5 py-0.5 text-xs", t === term ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}>
                      {t}
                    </button>
                  ))}
                </div>
              )}
              {e.term && <p className="text-xs text-negative">{e.term}</p>}
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="region" className="text-[13px] font-medium">
                Região
              </label>
              <NativeSelect id="region" name="region" defaultValue={state.query?.region ?? ""} aria-invalid={!!e.region}>
                <option value="">Selecione</option>
                <optgroup label="Distrito Federal">
                  {DF_REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Entorno (Goiás)">
                  {ENTORNO_CITIES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </optgroup>
              </NativeSelect>
              {e.region && <p className="text-xs text-negative">{e.region}</p>}
            </div>
            <Button type="submit" size="lg" disabled={searching}>
              <Search /> {searching ? "Buscando…" : "Buscar"}
            </Button>
          </div>
          <label className="flex items-center gap-3 border-t border-border px-5 py-3 text-[13px]">
            <Switch name="onlyNoSite" checked={onlyNoSite} onCheckedChange={setOnlyNoSite} value="on" />
            <span>
              Só negócios sem site próprio
              <span className="block text-xs text-muted-foreground">Quem tem só Instagram, página de agendamento ou cardápio online continua aparecendo.</span>
            </span>
          </label>
          {state.message && !state.ok && (
            <p role="alert" className="mx-5 mb-5 rounded-lg bg-negative-soft px-3 py-2 text-[13px] text-negative">
              {state.message}
            </p>
          )}
        </Card>
      </form>

      {state.ok && results.length === 0 && (
        <Card>
          <EmptyState
            variant="busca"
            title="Nenhum negócio nessa busca"
            description={state.hidden ? `Os ${state.hidden} encontrados já têm site próprio. Desligue o filtro ou tente outra região.` : "Tente um termo mais comum ou outra região."}
          />
        </Card>
      )}

      {results.length > 0 && (
        <section aria-labelledby="results-title" className="grid gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 id="results-title" className="text-[15px] font-semibold">
                {results.length} {results.length === 1 ? "negócio" : "negócios"} para {PRODUCT_META[state.query!.product].short}
              </h2>
              <p className="text-[13px] text-muted-foreground">
                Ordenados pelo encaixe com o produto.{state.hidden ? ` ${state.hidden} com site próprio ficaram de fora.` : ""}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                disabled={available.length === 0}
                onClick={() => setSelected(selected.size === available.length ? new Set() : new Set(available.map((r) => r.placeId)))}
              >
                {selected.size === available.length && available.length > 0 ? "Desmarcar todos" : "Marcar todos"}
              </Button>
              <Button size="sm" disabled={selected.size === 0 || importing} onClick={() => add(results.filter((r) => selected.has(r.placeId) && !r.leadId))}>
                {importing ? "Adicionando…" : `Adicionar ${selected.size || ""} ao pipeline`}
              </Button>
            </div>
          </div>

          <Card className="overflow-hidden">
            <ul className="divide-y divide-border">
              {results.map((r) => (
                <ResultItem
                  key={r.placeId}
                  r={r}
                  checked={selected.has(r.placeId)}
                  onCheck={(on) =>
                    setSelected((prev) => {
                      const next = new Set(prev);
                      if (on) next.add(r.placeId);
                      else next.delete(r.placeId);
                      return next;
                    })
                  }
                  onAdd={() => add([r])}
                  busy={importing}
                />
              ))}
            </ul>
          </Card>

          {state.nextPageToken && (
            <form onSubmit={onSubmit}>
              <input type="hidden" name="mode" value="more" />
              <Button type="submit" variant="outline" disabled={searching}>
                {searching ? "Buscando…" : "Carregar mais resultados"}
              </Button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}

function ResultItem({ r, checked, onCheck, onAdd, busy }: { r: ProspectResult; checked: boolean; onCheck: (on: boolean) => void; onAdd: () => void; busy: boolean }) {
  return (
    <li className={cn("flex gap-3 px-4 py-3.5 sm:px-5", checked && "bg-primary-soft/40")}>
      <div className="pt-0.5">
        {r.leadId ? (
          <span className="block size-4" />
        ) : (
          <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={checked} onChange={(e) => onCheck(e.target.checked)} aria-label={`Selecionar ${r.name}`} />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium">{r.name}</span>
            <FitBadge score={r.fit.score} temperature={r.fit.score >= 70 ? "quente" : r.fit.score >= 45 ? "morno" : "frio"} />
            {r.ownSite ? <Badge variant="outline">Tem site</Badge> : r.socialOnly ? <Badge variant="primary">Só rede social</Badge> : <Badge variant="primary">Sem site</Badge>}
          </div>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{[r.category, r.address].filter(Boolean).join(" · ")}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            {r.phone ? (
              <span>
                {formatPhone(r.phone)} <span className={r.isMobile ? "text-positive" : "text-muted-foreground"}>{r.isMobile ? "· celular" : "· fixo"}</span>
              </span>
            ) : (
              <span className="text-muted-foreground">Sem telefone no Google</span>
            )}
            {r.rating != null && (
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <Star className="size-3" /> {String(r.rating).replace(".", ",")} ({r.reviews})
              </span>
            )}
            {r.mapsUrl && (
              <a href={r.mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
                <MapPin className="size-3" /> Maps <ExternalLink className="size-3" />
              </a>
            )}
          </p>
          {r.fit.reasons.length > 0 && <p className="mt-1 text-xs text-muted-foreground">{r.fit.reasons.slice(0, 2).join(" · ")}</p>}
        </div>
        <div className="shrink-0">
          {r.leadId ? (
            <Link href={`/painel/leads/${r.leadId}`} className="text-[13px] font-medium text-primary hover:underline">
              Já no pipeline
            </Link>
          ) : (
            <Button variant="outline" size="sm" disabled={busy} onClick={onAdd}>
              Adicionar
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}
