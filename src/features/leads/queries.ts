import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";
import { startOfTodayBR } from "@/lib/format";
import { requireMember } from "@/features/auth/session";
import { PRODUCT_IDS, SEGMENTS, type ProductId } from "@/features/catalog/playbook";
import { OPEN_STAGES, REGIONS, STAGE_IDS, TEMPERATURE_IDS, type StageId, type Temperature } from "./options";

export type Lead = Tables<"leads">;
export type Interaction = Tables<"interactions">;
export type MessageTemplate = Tables<"message_templates">;

export const LEAD_CARD_COLUMNS =
  "id, name, business_name, whatsapp, product_id, segment, stage_id, score, temperature, monthly_value, plan_id, next_action, next_action_at, meeting_at, trial_ends_at, created_at, first_contact_at, last_action_at, stage_changed_at, city_region, owner_id, google_category, google_reviews, google_rating, fit_reasons" as const;

export type LeadCard = Pick<
  Lead,
  | "id" | "name" | "business_name" | "whatsapp" | "product_id" | "segment" | "stage_id" | "score" | "temperature"
  | "monthly_value" | "plan_id" | "next_action" | "next_action_at" | "meeting_at" | "trial_ends_at" | "created_at"
  | "first_contact_at" | "last_action_at" | "stage_changed_at" | "city_region" | "owner_id" | "google_category" | "google_reviews"
  | "google_rating" | "fit_reasons"
>;

// ---------------------------------------------------------------------------
// Filtros (vêm da URL)
// ---------------------------------------------------------------------------
export type LeadFilters = {
  q?: string;
  etapa?: StageId;
  produto?: ProductId | "sem";
  segmento?: string;
  temperatura?: Temperature;
  regiao?: string;
  /** "meus" = do usuário logado; uuid = de um vendedor */
  dono?: string;
  ordem?: "recentes" | "nota" | "acao" | "ultima";
  /** "sem" = ninguém fez nada ainda; "com" = já teve contato ou alguma ação */
  acao?: "sem" | "com";
};

type RawParams = Record<string, string | string[] | undefined>;
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const pick = <T extends string>(v: unknown, allowed: readonly T[]) => (typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : undefined);

export function parseLeadFilters(p: RawParams): LeadFilters {
  const dono = str(p.dono);
  return {
    q: str(p.q)?.slice(0, 80),
    etapa: pick(p.etapa, STAGE_IDS),
    produto: pick(p.produto, [...PRODUCT_IDS, "sem"] as const),
    segmento: pick(p.segmento, SEGMENTS.map((s) => s.key)),
    temperatura: pick(p.temperatura, TEMPERATURE_IDS),
    regiao: pick(p.regiao, REGIONS),
    dono: dono === "meus" || /^[0-9a-f-]{36}$/i.test(dono ?? "") ? dono : undefined,
    ordem: pick(p.ordem, ["recentes", "nota", "acao", "ultima"] as const),
    acao: pick(p.acao, ["sem", "com"] as const),
  };
}

export function filtersToQuery(f: LeadFilters, extra?: Record<string, string>) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v) qs.set(k, v);
  for (const [k, v] of Object.entries(extra ?? {})) qs.set(k, v);
  const s = qs.toString();
  return s ? `?${s}` : "";
}

/** Escapa caracteres especiais do filtro .or() do PostgREST */
function orSafe(term: string) {
  return term.replace(/[,()*%\\]/g, " ").trim();
}

/**
 * Aplica os filtros da URL num select de leads. Síncrona de propósito: devolve o
 * builder sem executar (um await aqui dispararia a consulta antes do .order()).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function applyFilters<Q extends { eq: any; is: any; or: any }>(query: Q, f: LeadFilters, memberId: string): Q {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let q: any = query;
  if (f.etapa) q = q.eq("stage_id", f.etapa);
  if (f.acao === "sem") q = q.is("last_action_at", null);
  else if (f.acao === "com") q = q.not("last_action_at", "is", null);
  if (f.produto === "sem") q = q.is("product_id", null);
  else if (f.produto) q = q.eq("product_id", f.produto);
  if (f.segmento) q = q.eq("segment", f.segmento);
  if (f.temperatura) q = q.eq("temperature", f.temperatura);
  if (f.regiao) q = q.eq("city_region", f.regiao);
  if (f.dono === "meus") q = q.eq("owner_id", memberId);
  else if (f.dono) q = q.eq("owner_id", f.dono);
  if (f.q) {
    const term = orSafe(f.q);
    const digits = term.replace(/\D/g, "");
    const ors = [`name.ilike.*${term}*`, `business_name.ilike.*${term}*`, `instagram.ilike.*${term}*`, `google_category.ilike.*${term}*`];
    if (digits.length >= 4) ors.push(`whatsapp.ilike.*${digits}*`);
    if (term) q = q.or(ors.join(","));
  }
  return q as Q;
}

export async function listLeads(f: LeadFilters, limit = 1000) {
  const me = await requireMember();
  const supabase = await createClient();
  let q = applyFilters(supabase.from("leads").select(LEAD_CARD_COLUMNS), f, me.id);
  const ordem = f.ordem ?? (f.acao === "com" ? "ultima" : "recentes");
  if (ordem === "ultima") q = q.order("last_action_at", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false });
  else if (ordem === "nota") q = q.order("score", { ascending: false }).order("created_at", { ascending: false });
  else if (ordem === "acao") q = q.order("next_action_at", { ascending: true, nullsFirst: false });
  else q = q.order("created_at", { ascending: false });
  const { data, error } = await q.limit(limit);
  if (error) throw error;
  return data as unknown as LeadCard[];
}

/** Quantos leads (com os outros filtros) ainda estão sem nenhuma ação e quantos já tiveram. */
export async function countByAction(f: LeadFilters) {
  const me = await requireMember();
  const supabase = await createClient();
  const base = { ...f, acao: undefined };
  const [sem, com] = await Promise.all(
    (["sem", "com"] as const).map((acao) => applyFilters(supabase.from("leads").select("id", { count: "exact", head: true }), { ...base, acao }, me.id)),
  );
  return { sem: sem.count ?? 0, com: com.count ?? 0 };
}

export async function listLeadsFull(f: LeadFilters) {
  const me = await requireMember();
  const supabase = await createClient();
  const q = applyFilters(supabase.from("leads").select("*"), f, me.id);
  const { data, error } = await q.order("created_at", { ascending: false }).limit(5000);
  if (error) throw error;
  return data as unknown as Lead[];
}

export async function getPipelineLeads(f: LeadFilters) {
  const me = await requireMember();
  // Fechados e perdidos só dos últimos 60 dias, para o quadro não crescer sem fim
  const since = new Date(Date.now() - 60 * 86400000).toISOString();
  const supabase = await createClient();
  const q = applyFilters(supabase.from("leads").select(LEAD_CARD_COLUMNS), { ...f, etapa: undefined }, me.id);
  const { data, error } = await q
    .or(`stage_id.in.(${OPEN_STAGES.join(",")}),stage_changed_at.gte.${since}`)
    .order("score", { ascending: false })
    .limit(2000);
  if (error) throw error;
  return data as unknown as LeadCard[];
}

export async function getLead(id: string) {
  await requireMember();
  const supabase = await createClient();
  const { data: lead, error } = await supabase.from("leads").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!lead) return null;
  const [interactions, templates] = await Promise.all([
    supabase.from("interactions").select("*").eq("lead_id", id).order("occurred_at", { ascending: false }).limit(200),
    supabase.from("message_templates").select("*").order("position"),
  ]);
  const usable = (templates.data ?? []).filter(
    (t) => (!t.product_id || t.product_id === lead.product_id) && (!t.segment || t.segment === lead.segment),
  );
  return { lead, interactions: interactions.data ?? [], templates: usable };
}

export async function getTemplates() {
  await requireMember();
  const supabase = await createClient();
  const { data, error } = await supabase.from("message_templates").select("*").order("product_id", { nullsFirst: true }).order("position");
  if (error) throw error;
  return data;
}

// ---------------------------------------------------------------------------
// Tela Hoje: a fila de trabalho do vendedor
// ---------------------------------------------------------------------------
export async function getToday(requested?: "meus" | "todos") {
  const me = await requireMember();
  // Admin abre vendo a equipe; vendedor abre vendo os próprios leads
  const scope = requested ?? (me.role === "admin" ? "todos" : "meus");
  const supabase = await createClient();
  const start = startOfTodayBR();
  const end = new Date(start.getTime() + 86400000);
  const afterTomorrow = new Date(start.getTime() + 2 * 86400000);
  const open = `(${OPEN_STAGES.join(",")})`;
  const own = <Q extends { eq: (c: "owner_id", v: string) => Q }>(q: Q) => (scope === "meus" ? q.eq("owner_id", me.id) : q);
  const base = () => supabase.from("leads").select(LEAD_CARD_COLUMNS);

  const [meetings, trials, overdue, today, queue, queueCount] = await Promise.all([
    own(base().eq("stage_id", "reuniao").gte("meeting_at", start.toISOString()).lt("meeting_at", end.toISOString())).order("meeting_at"),
    own(base().eq("stage_id", "teste").lt("trial_ends_at", afterTomorrow.toISOString())).order("trial_ends_at"),
    own(base().filter("stage_id", "in", open).lt("next_action_at", start.toISOString())).order("next_action_at").limit(50),
    own(base().filter("stage_id", "in", open).gte("next_action_at", start.toISOString()).lt("next_action_at", end.toISOString())).order("next_action_at"),
    own(base().eq("stage_id", "novo").is("first_contact_at", null)).order("score", { ascending: false }).order("created_at", { ascending: false }).limit(12),
    own(supabase.from("leads").select("id", { count: "exact", head: true }).eq("stage_id", "novo").is("first_contact_at", null)),
  ]);
  for (const r of [meetings, trials, overdue, today, queue]) if (r.error) throw r.error;

  // Quem já está numa seção de cima não repete na fila
  const seen = new Set([...(meetings.data ?? []), ...(trials.data ?? []), ...(overdue.data ?? []), ...(today.data ?? [])].map((l) => l.id));
  return {
    me,
    scope,
    now: Date.now(),
    meetings: (meetings.data ?? []) as unknown as LeadCard[],
    trials: (trials.data ?? []) as unknown as LeadCard[],
    overdue: (overdue.data ?? []) as unknown as LeadCard[],
    today: (today.data ?? []) as unknown as LeadCard[],
    queue: ((queue.data ?? []) as unknown as LeadCard[]).filter((l) => !seen.has(l.id)),
    queueTotal: queueCount.count ?? 0,
  };
}

// ---------------------------------------------------------------------------
// Resultados
// ---------------------------------------------------------------------------
export type DashboardMetrics = {
  leads_created: number;
  contacts: number;
  meetings: number;
  trials: number;
  won: number;
  won_mrr: number;
  won_setup: number;
  pipeline_mrr: number;
  avg_days_to_close: number | null;
  stages: { stage: StageId; name: string; count: number }[];
  funnel: { stage: StageId; name: string; reached: number }[];
  by_product: { product: string; leads: number; open: number; won: number; won_mrr: number; pipeline_mrr: number }[];
  by_owner: { owner_id: string; name: string; leads: number; contacts: number; meetings: number; won: number; won_mrr: number }[];
  lost_reasons: { reason: string; count: number }[];
};

export async function getDashboard(from: Date, to: Date, owner?: string) {
  await requireMember();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("dashboard_metrics", {
    p_from: from.toISOString(),
    p_to: to.toISOString(),
    p_owner: owner ?? null,
  });
  if (error) throw error;
  return data as unknown as DashboardMetrics;
}
