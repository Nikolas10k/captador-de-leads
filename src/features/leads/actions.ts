"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { Json, TablesUpdate } from "@/lib/supabase/database.types";
import { getMember } from "@/features/auth/session";
import { fitFor, bestFit, isOwnSite } from "@/features/catalog/fit";
import { PRODUCT_IDS, segmentByKey, type ProductId } from "@/features/catalog/playbook";
import { STAGE_IDS, type StageId } from "./options";
import {
  formToObject,
  interactionSchema,
  issuesToErrors,
  leadFormSchema,
  moneySchema,
  newLeadExtrasSchema,
  templateSchema,
  type ActionState,
} from "./schema";

const NOT_ALLOWED: ActionState = { ok: false, message: "Sua sessão expirou. Entre de novo para continuar." };
const SAVE_FAILED = "Não conseguimos salvar agora. O que você digitou continua na tela: tente de novo em instantes.";
const uuid = z.uuid();

async function authed() {
  const member = await getMember();
  if (!member) return null;
  return { member, supabase: await createClient() };
}

async function updateLeadRow(id: string, patch: TablesUpdate<"leads">, failMsg = SAVE_FAILED): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx || !uuid.safeParse(id).success) return NOT_ALLOWED;
  const { error } = await ctx.supabase.from("leads").update(patch).eq("id", id);
  if (error) {
    console.error("[lead update]", error);
    return { ok: false, message: failMsg };
  }
  refresh();
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Cadastro e dados
// ---------------------------------------------------------------------------
export async function createLead(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx) return NOT_ALLOWED;

  const raw = formToObject(formData);
  const lead = leadFormSchema.safeParse(raw);
  const extras = newLeadExtrasSchema.safeParse(raw);
  if (!lead.success || !extras.success) {
    return {
      ok: false,
      message: "Alguns campos precisam de ajuste.",
      errors: { ...(lead.success ? {} : issuesToErrors(lead.error)), ...(extras.success ? {} : issuesToErrors(extras.error)) },
    };
  }

  const d = lead.data;
  const fit = bestFit(
    { name: d.business_name ?? d.name, phone: d.whatsapp, website: d.website_url, ownSite: d.website_url ? isOwnSite(d.website_url) : null },
    (d.product_id as ProductId) ?? undefined,
    d.segment,
  );
  const { note, ...followUp } = extras.data;
  const { data, error } = await ctx.supabase
    .from("leads")
    .insert({
      ...d,
      product_id: d.product_id ?? fit.product,
      segment: d.segment ?? fit.segment,
      score: fit.score,
      fit_reasons: fit.reasons,
      has_own_site: d.website_url ? isOwnSite(d.website_url) : null,
      owner_id: d.owner_id ?? ctx.member.id,
      next_action: followUp.next_action ?? "Fazer o primeiro contato",
      next_action_at: followUp.next_action_at ?? new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error || !data) {
    console.error("[createLead]", error);
    return { ok: false, message: SAVE_FAILED };
  }
  if (note) await ctx.supabase.from("interactions").insert({ lead_id: data.id, type: "nota", content: note, created_by: ctx.member.id });
  refresh();
  return { ok: true, id: data.id, message: "Lead cadastrado." };
}

export async function updateLead(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx || !uuid.safeParse(id).success) return NOT_ALLOWED;

  const parsed = leadFormSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, message: "Alguns campos precisam de ajuste.", errors: issuesToErrors(parsed.error) };

  const { data: current } = await ctx.supabase
    .from("leads")
    .select("google_category, google_reviews, google_rating, product_id, segment")
    .eq("id", id)
    .maybeSingle();
  const d = parsed.data;
  const patch: TablesUpdate<"leads"> = { ...d, has_own_site: d.website_url ? isOwnSite(d.website_url) : current ? null : null };

  // Mudou produto ou segmento: recalcula a nota de encaixe
  if (current && (d.product_id !== current.product_id || d.segment !== current.segment) && d.product_id) {
    const fit = fitFor(
      d.product_id as ProductId,
      {
        name: d.business_name ?? d.name,
        category: current.google_category,
        reviews: current.google_reviews,
        rating: current.google_rating,
        phone: d.whatsapp,
        website: d.website_url,
      },
      segmentByKey(d.segment),
    );
    patch.score = fit.score;
    patch.fit_reasons = fit.reasons;
  }

  const { error } = await ctx.supabase.from("leads").update(patch).eq("id", id);
  if (error) {
    console.error("[updateLead]", error);
    return { ok: false, message: SAVE_FAILED };
  }
  refresh();
  return { ok: true, message: "Dados salvos." };
}

export async function assignOwner(id: string, ownerId: string | null) {
  if (ownerId && !uuid.safeParse(ownerId).success) return { ok: false, message: "Responsável inválido." };
  return updateLeadRow(id, { owner_id: ownerId });
}

export async function bulkAssign(ids: string[], ownerId: string): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx) return NOT_ALLOWED;
  const list = z.array(uuid).max(500).safeParse(ids);
  if (!list.success || !uuid.safeParse(ownerId).success) return { ok: false, message: "Seleção inválida." };
  const { error } = await ctx.supabase.from("leads").update({ owner_id: ownerId }).in("id", list.data);
  if (error) return { ok: false, message: SAVE_FAILED };
  refresh();
  return { ok: true, message: `${list.data.length} leads atribuídos.` };
}

export async function deleteLead(id: string): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx || !uuid.safeParse(id).success) return NOT_ALLOWED;
  const { error } = await ctx.supabase.from("leads").delete().eq("id", id);
  if (error) return { ok: false, message: "Não conseguimos excluir agora. Tente de novo." };
  redirect("/painel/leads");
}

// ---------------------------------------------------------------------------
// Funil
// ---------------------------------------------------------------------------
export async function moveStage(id: string, stage: StageId, lostReason?: string): Promise<ActionState> {
  if (!STAGE_IDS.includes(stage)) return { ok: false, message: "Etapa desconhecida." };
  if (stage === "ganho") return { ok: false, message: "Use “Fechar venda” para registrar o plano e os valores." };
  const reason = lostReason?.trim();
  if (stage === "perdido" && !reason) {
    return { ok: false, errors: { lost_reason: "Conte o motivo da perda. Isso ajuda a melhorar as próximas abordagens." } };
  }
  const patch: TablesUpdate<"leads"> = { stage_id: stage };
  if (stage === "perdido") Object.assign(patch, { lost_reason: reason!.slice(0, 500), next_action: null, next_action_at: null });
  if (stage === "contato_feito") Object.assign(patch, { next_action: "Marcar a reunião", next_action_at: new Date(Date.now() + 2 * 86400000).toISOString() });
  return updateLeadRow(id, patch, "Não conseguimos mover o lead agora. Tente de novo.");
}

export async function scheduleMeeting(id: string, meetingAtIso: string): Promise<ActionState> {
  const when = new Date(meetingAtIso);
  if (Number.isNaN(when.getTime())) return { ok: false, message: "Escolha dia e hora da reunião." };
  return updateLeadRow(id, {
    stage_id: "reuniao",
    meeting_at: when.toISOString(),
    next_action: "Reunião",
    next_action_at: when.toISOString(),
  });
}

export async function startTrial(id: string): Promise<ActionState> {
  // O banco marca o fim do teste em 7 dias; o follow-up fica para a metade
  return updateLeadRow(id, {
    stage_id: "teste",
    trial_started_at: null,
    trial_ends_at: null,
    next_action: "Falar com o cliente na metade do teste",
    next_action_at: new Date(Date.now() + 3 * 86400000).toISOString(),
  });
}

export async function setNextAction(id: string, text: string | null, atIso: string | null): Promise<ActionState> {
  const t = text?.trim().slice(0, 200) || null;
  if (atIso && Number.isNaN(new Date(atIso).getTime())) return { ok: false, message: "Data inválida." };
  if (atIso && !t) return { ok: false, errors: { next_action: "Diga qual é a próxima ação para essa data." } };
  return updateLeadRow(id, { next_action: t, next_action_at: atIso });
}

export async function completeNextAction(id: string): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx || !uuid.safeParse(id).success) return NOT_ALLOWED;
  const { data: lead } = await ctx.supabase.from("leads").select("next_action").eq("id", id).maybeSingle();
  if (!lead) return { ok: false, message: "Lead não encontrado." };
  await ctx.supabase.from("interactions").insert({
    lead_id: id,
    type: "nota",
    content: `Concluído: ${lead.next_action ?? "próxima ação"}`,
    created_by: ctx.member.id,
  });
  const { error } = await ctx.supabase.from("leads").update({ next_action: null, next_action_at: null }).eq("id", id);
  if (error) return { ok: false, message: SAVE_FAILED };
  refresh();
  return { ok: true };
}

export async function setPlan(id: string, planId: string | null, setup: string, monthly: string): Promise<ActionState> {
  const s = moneySchema.safeParse(setup);
  const m = moneySchema.safeParse(monthly);
  if (!s.success || !m.success) return { ok: false, message: "Confira os valores." };
  if (planId && !uuid.safeParse(planId).success) return { ok: false, message: "Plano inválido." };
  return updateLeadRow(id, { plan_id: planId, setup_value: s.data, monthly_value: m.data });
}

export async function closeDeal(id: string, planId: string | null, setup: string, monthly: string, setupPaid: boolean): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx || !uuid.safeParse(id).success) return NOT_ALLOWED;
  const s = moneySchema.safeParse(setup);
  const m = moneySchema.safeParse(monthly);
  if (!s.success || !m.success) return { ok: false, message: "Confira os valores da venda." };
  if (planId && !uuid.safeParse(planId).success) return { ok: false, message: "Plano inválido." };
  const { error } = await ctx.supabase.rpc("close_deal", {
    p_lead_id: id,
    p_plan_id: planId,
    p_setup_value: s.data ?? 0,
    p_monthly_value: m.data ?? 0,
    p_setup_paid: setupPaid,
  });
  if (error) {
    console.error("[closeDeal]", error);
    return { ok: false, message: error.message.length < 120 ? error.message : "Não conseguimos fechar a venda agora. Tente de novo." };
  }
  refresh();
  return { ok: true, message: "Venda fechada! Cliente e contrato já estão no Givance Gestão." };
}

export async function changeProduct(id: string, product: string, segment: string | null): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx || !uuid.safeParse(id).success) return NOT_ALLOWED;
  if (!(PRODUCT_IDS as string[]).includes(product)) return { ok: false, message: "Produto inválido." };
  const { data: l } = await ctx.supabase
    .from("leads")
    .select("name, business_name, google_category, google_reviews, google_rating, whatsapp, website_url")
    .eq("id", id)
    .maybeSingle();
  if (!l) return { ok: false, message: "Lead não encontrado." };
  const seg = segmentByKey(segment);
  const fit = fitFor(
    product as ProductId,
    { name: l.business_name ?? l.name, category: l.google_category, reviews: l.google_reviews, rating: l.google_rating, phone: l.whatsapp, website: l.website_url },
    seg,
  );
  return updateLeadRow(id, { product_id: product, segment: seg?.product === product ? seg.key : null, plan_id: null, score: fit.score, fit_reasons: fit.reasons });
}

// ---------------------------------------------------------------------------
// Roteiro: teste de resposta, descoberta, checklist
// ---------------------------------------------------------------------------
export async function responseTest(id: string, step: "sent" | "replied" | "reset"): Promise<ActionState> {
  const now = new Date().toISOString();
  const patch: TablesUpdate<"leads"> =
    step === "sent"
      ? { response_test_sent_at: now, response_test_replied_at: null }
      : step === "replied"
        ? { response_test_replied_at: now }
        : { response_test_sent_at: null, response_test_replied_at: null };
  return updateLeadRow(id, patch);
}

async function mergeJson(id: string, column: "discovery" | "checklist", key: string, value: Json): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx || !uuid.safeParse(id).success) return NOT_ALLOWED;
  if (!/^[a-z_]{1,40}$/.test(key)) return { ok: false, message: "Campo inválido." };
  const { data } = await ctx.supabase.from("leads").select(column).eq("id", id).maybeSingle();
  if (!data) return { ok: false, message: "Lead não encontrado." };
  const current = ((data as Record<string, unknown>)[column] ?? {}) as Record<string, Json>;
  const next = { ...current, [key]: value };
  if (value === null || value === "") delete next[key];
  const patch: TablesUpdate<"leads"> = column === "discovery" ? { discovery: next } : { checklist: next };
  const { error } = await ctx.supabase.from("leads").update(patch).eq("id", id);
  if (error) return { ok: false, message: SAVE_FAILED };
  return { ok: true };
}

export async function saveDiscovery(id: string, key: string, value: string): Promise<ActionState> {
  return mergeJson(id, "discovery", key, value.trim().slice(0, 500));
}

export async function toggleChecklist(id: string, key: string, done: boolean): Promise<ActionState> {
  return mergeJson(id, "checklist", key, done ? true : null);
}

// ---------------------------------------------------------------------------
// Linha do tempo e WhatsApp
// ---------------------------------------------------------------------------
export async function addInteraction(leadId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx || !uuid.safeParse(leadId).success) return NOT_ALLOWED;
  const parsed = interactionSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, errors: issuesToErrors(parsed.error) };
  const { error } = await ctx.supabase.from("interactions").insert({
    lead_id: leadId,
    type: parsed.data.type,
    content: parsed.data.content,
    created_by: ctx.member.id,
  });
  if (error) return { ok: false, message: SAVE_FAILED };
  refresh();
  return { ok: true, message: "Registrado na linha do tempo." };
}

/** Registra a mensagem aberta no WhatsApp. No primeiro envio, o lead vai para "Primeiro contato". */
export async function logWhatsAppSent(leadId: string, templateName: string, message: string): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx || !uuid.safeParse(leadId).success) return NOT_ALLOWED;
  await ctx.supabase.from("interactions").insert({
    lead_id: leadId,
    type: "whatsapp",
    content: `Mensagem “${templateName.slice(0, 60)}” aberta no WhatsApp:\n${message.slice(0, 3800)}`,
    created_by: ctx.member.id,
  });
  const { data: lead } = await ctx.supabase.from("leads").select("stage_id").eq("id", leadId).maybeSingle();
  let moved = false;
  if (lead?.stage_id === "novo") {
    await ctx.supabase
      .from("leads")
      .update({ stage_id: "contato_feito", next_action: "Cobrar resposta e marcar a reunião", next_action_at: new Date(Date.now() + 86400000).toISOString() })
      .eq("id", leadId);
    moved = true;
  }
  refresh();
  return { ok: true, message: moved ? "Lead movido para Primeiro contato." : undefined };
}

// ---------------------------------------------------------------------------
// Busca rápida (Ctrl+K)
// ---------------------------------------------------------------------------
export type QuickLead = { id: string; name: string; product: string | null; region: string | null; stage: string };

export async function quickSearchLeads(q: string): Promise<QuickLead[]> {
  const ctx = await authed();
  if (!ctx) return [];
  const term = q.replace(/[,()*%\\]/g, " ").trim().slice(0, 60);
  if (term.length < 2) return [];
  const digits = term.replace(/\D/g, "");
  const ors = [`name.ilike.*${term}*`, `business_name.ilike.*${term}*`, `instagram.ilike.*${term}*`];
  if (digits.length >= 4) ors.push(`whatsapp.ilike.*${digits}*`);
  const { data } = await ctx.supabase
    .from("leads")
    .select("id, name, product_id, city_region, stage_id, products(name)")
    .or(ors.join(","))
    .order("score", { ascending: false })
    .limit(8);
  return (data ?? []).map((l) => ({
    id: l.id,
    name: l.name,
    product: (l.products as { name: string } | null)?.name ?? null,
    region: l.city_region,
    stage: l.stage_id,
  }));
}

// ---------------------------------------------------------------------------
// Modelos de mensagem e catálogo
// ---------------------------------------------------------------------------
export async function updateTemplate(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx || !uuid.safeParse(id).success) return NOT_ALLOWED;
  const parsed = templateSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, errors: issuesToErrors(parsed.error) };
  const { error } = await ctx.supabase.from("message_templates").update(parsed.data).eq("id", id);
  if (error) return { ok: false, message: SAVE_FAILED };
  refresh();
  return { ok: true, message: "Modelo salvo." };
}

export async function updatePlanPrices(planId: string, setup: string, monthly: string): Promise<ActionState> {
  const ctx = await authed();
  if (!ctx || ctx.member.role !== "admin") return { ok: false, message: "Só o administrador altera preços." };
  if (!uuid.safeParse(planId).success) return { ok: false, message: "Plano inválido." };
  const s = moneySchema.safeParse(setup);
  const m = moneySchema.safeParse(monthly);
  if (!s.success || !m.success) return { ok: false, message: "Confira os valores." };
  const { error } = await ctx.supabase
    .from("plans")
    .update({ setup_value: s.data ?? 0, monthly_value: m.data ?? 0 })
    .eq("id", planId);
  if (error) return { ok: false, message: SAVE_FAILED };
  refresh();
  return { ok: true, message: "Preço atualizado." };
}
