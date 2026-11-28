"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getMember } from "@/features/auth/session";
import { fitFor, isOwnSite, isSocialLink, type Fit } from "@/features/catalog/fit";
import { classify, PRODUCT_IDS, segmentByKey, type ProductId } from "@/features/catalog/playbook";
import { isEntornoCity, REGIONS } from "@/features/leads/options";
import { PlacesError, searchPlaces, type Place } from "./google-places";

export type ProspectResult = Place & { ownSite: boolean; socialOnly: boolean; fit: Fit; leadId: string | null };

export type SearchQuery = { product: ProductId; segment: string | null; term: string; region: string; onlyNoSite: boolean };

export type SearchState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
  query?: SearchQuery;
  results?: ProspectResult[];
  hidden?: number;
  nextPageToken?: string | null;
};

const searchSchema = z.object({
  product: z.enum(PRODUCT_IDS, { error: "Escolha o produto." }),
  segment: z.string().max(40).nullable(),
  term: z.string().trim().min(2, { error: "Diga que tipo de negócio procurar, ex.: clínica odontológica." }).max(80),
  region: z.enum(REGIONS, { error: "Escolha a região." }),
  onlyNoSite: z.boolean(),
  pageToken: z.string().max(2000).optional(),
});

function buildQuery(term: string, region: string) {
  if (region === "Entorno do DF (GO)") return `${term} no entorno do Distrito Federal`;
  if (region === "Outra cidade") return `${term} em Brasília DF`;
  if (isEntornoCity(region)) return `${term} em ${region} - GO`;
  return `${term} em ${region}, Brasília - DF`;
}

/** Marca o que já está no pipeline (por place_id ou telefone) */
async function existingLeads(places: Place[]) {
  const supabase = await createClient();
  const ids = places.map((p) => p.placeId);
  const phones = places.map((p) => p.phone).filter(Boolean) as string[];
  const [byPlace, byPhone] = await Promise.all([
    supabase.from("leads").select("id, google_place_id").in("google_place_id", ids),
    phones.length ? supabase.from("leads").select("id, whatsapp").in("whatsapp", phones) : Promise.resolve({ data: [] as { id: string; whatsapp: string | null }[] }),
  ]);
  const placeMap = new Map((byPlace.data ?? []).map((l) => [l.google_place_id, l.id]));
  const phoneMap = new Map((byPhone.data ?? []).map((l) => [l.whatsapp, l.id]));
  return (p: Place) => placeMap.get(p.placeId) ?? (p.phone ? phoneMap.get(p.phone) : undefined) ?? null;
}

export async function searchProspects(prev: SearchState, formData: FormData): Promise<SearchState> {
  if (!(await getMember())) return { ok: false, message: "Sua sessão expirou. Entre de novo para continuar." };

  const loadMore = formData.get("mode") === "more";
  const parsed = searchSchema.safeParse(
    loadMore && prev.query
      ? { ...prev.query, pageToken: prev.nextPageToken ?? undefined }
      : {
          product: formData.get("product"),
          segment: (formData.get("segment") as string) || null,
          term: formData.get("term"),
          region: formData.get("region"),
          onlyNoSite: formData.get("onlyNoSite") === "on",
        },
  );
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    return { ...prev, ok: false, errors, message: undefined };
  }
  const { product, segment, term, region, onlyNoSite, pageToken } = parsed.data;

  try {
    const { places, nextPageToken } = await searchPlaces(buildQuery(term, region), pageToken);
    const leadOf = await existingLeads(places);
    const chosenSeg = segmentByKey(segment);
    const enriched = places.map<ProspectResult>((p) => {
      // Segmento escolhido, ou o que o Google indica pela categoria
      const seg = chosenSeg ?? classify(p.name, p.category);
      return {
        ...p,
        ownSite: isOwnSite(p.website),
        socialOnly: isSocialLink(p.website),
        fit: fitFor(product, { name: p.name, category: p.category, reviews: p.reviews, rating: p.rating, phone: p.phone, isMobile: p.isMobile, website: p.website }, seg),
        leadId: leadOf(p),
      };
    });
    const visible = onlyNoSite ? enriched.filter((p) => !p.ownSite) : enriched;
    visible.sort((a, b) => b.fit.score - a.fit.score);

    const previous = loadMore ? (prev.results ?? []) : [];
    const seen = new Set(previous.map((p) => p.placeId));
    return {
      ok: true,
      query: { product, segment, term, region, onlyNoSite },
      results: [...previous, ...visible.filter((p) => !seen.has(p.placeId))],
      hidden: (loadMore ? (prev.hidden ?? 0) : 0) + (enriched.length - visible.length),
      nextPageToken,
    };
  } catch (e) {
    return { ...prev, ok: false, message: e instanceof PlacesError ? e.message : "A busca falhou agora. Tente de novo em instantes." };
  }
}

const importSchema = z
  .array(
    z.object({
      placeId: z.string().min(1).max(300),
      name: z.string().trim().min(1).max(160),
      address: z.string().max(300).nullable(),
      phone: z.string().regex(/^\d{10,11}$/).nullable(),
      isMobile: z.boolean(),
      website: z.string().max(300).nullable(),
      rating: z.number().min(0).max(5).nullable(),
      reviews: z.number().int().min(0),
      mapsUrl: z.string().max(500).nullable(),
      category: z.string().max(120).nullable(),
    }),
  )
  .min(1)
  .max(60);

export type ImportResult = { ok: boolean; message?: string; created?: Record<string, string> };

export async function importProspects(places: unknown, query: SearchQuery): Promise<ImportResult> {
  const member = await getMember();
  if (!member) return { ok: false, message: "Sua sessão expirou. Entre de novo para continuar." };
  const parsed = importSchema.safeParse(places);
  const q = searchSchema.omit({ pageToken: true }).safeParse(query);
  if (!parsed.success || !q.success) return { ok: false, message: "Não conseguimos ler esses resultados. Faça a busca de novo." };

  const supabase = await createClient();
  const list = parsed.data;
  const { data: existing } = await supabase.from("leads").select("google_place_id").in("google_place_id", list.map((p) => p.placeId));
  const already = new Set((existing ?? []).map((e) => e.google_place_id));
  const toInsert = list.filter((p) => !already.has(p.placeId));
  if (toInsert.length === 0) return { ok: true, message: "Esses negócios já estão no pipeline.", created: {} };

  const chosenSeg = segmentByKey(q.data.segment);
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("leads")
    .insert(
      toInsert.map((p) => {
        const seg = chosenSeg ?? classify(p.name, p.category);
        // Recalcula no servidor: não confia na nota que veio do navegador
        const fit = fitFor(q.data.product, { name: p.name, category: p.category, reviews: p.reviews, rating: p.rating, phone: p.phone, isMobile: p.isMobile, website: p.website }, seg);
        return {
          name: p.name,
          business_name: p.name,
          whatsapp: p.phone,
          city_region: q.data.region,
          address: p.address,
          website_url: p.website,
          has_own_site: isOwnSite(p.website),
          product_id: q.data.product,
          segment: fit.segment,
          score: fit.score,
          fit_reasons: fit.reasons,
          source: "google_maps" as const,
          google_place_id: p.placeId,
          google_maps_url: p.mapsUrl,
          google_rating: p.rating,
          google_reviews: p.reviews,
          google_category: p.category,
          owner_id: member.id,
          next_action: p.isMobile ? "Primeiro contato pelo WhatsApp" : "Ligar e pedir o WhatsApp",
          next_action_at: now,
        };
      }),
    )
    .select("id, google_place_id");

  if (error || !data) {
    console.error("[importProspects]", error);
    return { ok: false, message: "Não conseguimos adicionar agora. Tente de novo em instantes." };
  }
  return {
    ok: true,
    message: `${data.length} ${data.length === 1 ? "negócio adicionado" : "negócios adicionados"} ao pipeline, com primeiro contato para hoje.`,
    created: Object.fromEntries(data.map((l) => [l.google_place_id!, l.id])),
  };
}
