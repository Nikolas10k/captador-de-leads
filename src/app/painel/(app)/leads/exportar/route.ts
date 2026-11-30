import type { NextRequest } from "next/server";
import { getMember } from "@/features/auth/session";
import { getCatalog } from "@/features/catalog/queries";
import { productMeta, segmentByKey } from "@/features/catalog/playbook";
import { listLeadsFull, parseLeadFilters } from "@/features/leads/queries";
import { SOURCE_LABEL, STAGE_LABEL, TEMPERATURE_LABEL } from "@/features/leads/options";

const label = <T extends string>(map: Record<T, string>, v: string | null) => (v ? (map[v as T] ?? v) : "");

/** CSV com ";" e BOM: abre direto no Excel em português */
function csvCell(value: unknown) {
  if (value == null) return "";
  let s = String(value);
  // evita injeção de fórmula ao abrir no Excel/Sheets
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(req: NextRequest) {
  const member = await getMember();
  if (!member) return new Response("Sessão expirada. Entre de novo no painel.", { status: 401 });

  const filters = parseLeadFilters(Object.fromEntries(req.nextUrl.searchParams));
  const [leads, catalog] = await Promise.all([listLeadsFull(filters), getCatalog()]);
  const people = Object.fromEntries(catalog.team.map((t) => [t.user_id, t.display_name]));
  const plans = Object.fromEntries(catalog.products.flatMap((p) => p.plans).map((p) => [p.id, p.name]));
  const brl = (v: number | null) => (v != null ? String(v).replace(".", ",") : "");

  const columns: Array<[string, (l: (typeof leads)[number]) => unknown]> = [
    ["Criado em", (l) => l.created_at],
    ["Nome", (l) => l.name],
    ["Negócio", (l) => l.business_name],
    ["WhatsApp", (l) => l.whatsapp],
    ["Instagram", (l) => l.instagram],
    ["E-mail", (l) => l.email],
    ["Região", (l) => l.city_region],
    ["Endereço", (l) => l.address],
    ["Produto", (l) => productMeta(l.product_id)?.name ?? ""],
    ["Segmento", (l) => segmentByKey(l.segment)?.label ?? ""],
    ["Encaixe", (l) => l.score],
    ["Temperatura", (l) => label(TEMPERATURE_LABEL, l.temperature)],
    ["Motivos do encaixe", (l) => l.fit_reasons.join(" | ")],
    ["Etapa", (l) => label(STAGE_LABEL, l.stage_id)],
    ["Responsável", (l) => (l.owner_id ? people[l.owner_id] : "")],
    ["Plano", (l) => (l.plan_id ? plans[l.plan_id] : "")],
    ["Implantação", (l) => brl(l.setup_value)],
    ["Mensalidade", (l) => brl(l.monthly_value)],
    ["Última ação", (l) => l.last_action_at],
    ["Reunião", (l) => l.meeting_at],
    ["Fim do teste", (l) => l.trial_ends_at],
    ["Próxima ação", (l) => l.next_action],
    ["Data da próxima ação", (l) => l.next_action_at],
    ["Motivo da perda", (l) => l.lost_reason],
    ["Origem", (l) => label(SOURCE_LABEL, l.source)],
    ["Categoria Google", (l) => l.google_category],
    ["Nota Google", (l) => (l.google_rating != null ? String(l.google_rating).replace(".", ",") : "")],
    ["Avaliações Google", (l) => l.google_reviews],
    ["Site", (l) => l.website_url],
    ["Google Maps", (l) => l.google_maps_url],
    ["Fechado em", (l) => l.won_at],
  ];

  const lines = [columns.map(([h]) => csvCell(h)).join(";"), ...leads.map((l) => columns.map(([, get]) => csvCell(get(l))).join(";"))];
  const date = new Date().toISOString().slice(0, 10);
  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="leads-givance-${date}.csv"`,
      "cache-control": "no-store",
    },
  });
}
