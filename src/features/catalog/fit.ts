// Nota de encaixe (0–100) de um negócio com cada produto Givance, com os motivos
// em linguagem de vendedor. Função pura: roda na busca, na migração e no cadastro.

import { classify, segmentByKey, type ProductId, type Segment } from "./playbook";

export type FitSignals = {
  name: string;
  category?: string | null;
  reviews?: number | null;
  rating?: number | null;
  phone?: string | null;
  isMobile?: boolean;
  website?: string | null;
  /** true = site próprio; false = sem site; null = não sabemos */
  ownSite?: boolean | null;
};

export type Fit = { product: ProductId; segment: string | null; score: number; reasons: string[] };

/** Links que não são site próprio */
const NOT_A_REAL_SITE = new RegExp(
  [
    "instagram\\.com", "facebook\\.com", "fb\\.com", "tiktok\\.com", "wa\\.me", "whatsapp\\.com",
    "linktr\\.ee", "linktree", "beacons\\.ai", "bio\\.link", "linkme\\.bio", "taplink",
    "appbarber", "trinks\\.com", "booksy\\.com", "avec\\.app", "agendapro", "simplesagenda",
    "ifood\\.com", "anota\\.ai", "goomer", "menudino", "cardapio", "aiqfome", "doctoralia", "boaconsulta",
    "business\\.site", "negocio\\.site", "sites\\.google\\.com", "google\\.com", "shopping[^/]*/loja",
  ].join("|"),
  "i",
);

export function isOwnSite(url: string | null | undefined) {
  return !!url && !NOT_A_REAL_SITE.test(url);
}

export function isSocialLink(url: string | null | undefined) {
  return !!url && /instagram\.com|facebook\.com|linktr|beacons|bio\.link|taplink|tiktok/i.test(url);
}

export function isMobileBR(phone: string | null | undefined) {
  return !!phone && /^\d{2}9\d{8}$/.test(phone);
}

function volume(reviews: number, steps: [number, number][]) {
  for (const [min, pts] of steps) if (reviews >= min) return pts;
  return 0;
}

const n = (v: number) => v.toLocaleString("pt-BR");

export function fitFor(product: ProductId, s: FitSignals, segment?: Segment): Fit {
  const reasons: string[] = [];
  const reviews = s.reviews ?? 0;
  const mobile = s.isMobile ?? isMobileBR(s.phone);
  const ownSite = s.ownSite ?? (s.website === undefined ? null : isOwnSite(s.website));
  const social = isSocialLink(s.website);
  const seg = segment && segment.product === product ? segment : undefined;
  let score = 0;

  if (seg) {
    score += seg.weight;
    reasons.push(`Segmento-alvo: ${seg.label.toLowerCase()}`);
  } else {
    score += 8;
  }

  switch (product) {
    case "agente": {
      const v = volume(reviews, [[300, 30], [100, 24], [40, 16], [10, 8], [1, 3]]);
      score += v;
      if (reviews >= 100) reasons.push(`${n(reviews)} avaliações no Google: muito contato chegando`);
      else if (reviews >= 10) reasons.push(`${n(reviews)} avaliações: movimento constante`);
      if (mobile) {
        score += 20;
        reasons.push("Celular público: dá para medir o tempo de resposta no WhatsApp");
      } else if (s.phone) {
        score += 6;
        reasons.push("Só telefone fixo no Google: confirmar o WhatsApp");
      }
      if ((s.rating ?? 0) >= 4.6 && reviews >= 30) {
        score += 10;
        reasons.push("Nota alta: cuida da reputação e do atendimento");
      }
      break;
    }
    case "estoque": {
      score += volume(reviews, [[300, 30], [100, 24], [40, 16], [10, 8]]);
      if (reviews >= 40) reasons.push(`${n(reviews)} avaliações: giro alto de mercadoria`);
      if (s.phone) score += 12;
      if (ownSite === false) {
        score += 8;
        reasons.push("Sem site próprio: provavelmente sem sistema de gestão");
      }
      break;
    }
    case "social": {
      if (social) {
        score += 22;
        reasons.push("Divulga pelo Instagram: o link do Google aponta para a rede social");
      }
      score += volume(reviews, [[100, 18], [30, 12], [10, 6]]);
      if (reviews >= 30) reasons.push(`${n(reviews)} avaliações: clientela ativa`);
      if (mobile) {
        score += 14;
        reasons.push("Celular público para a abordagem");
      }
      break;
    }
    case "site": {
      if (ownSite === false || ownSite === null) {
        score += social ? 40 : 45;
        reasons.push(social ? "Só tem rede social, sem site próprio" : "Não tem site próprio");
      } else {
        score += 4;
        reasons.push("Já tem site: oferecer só se o site for fraco");
      }
      score += volume(reviews, [[100, 25], [30, 18], [10, 10]]);
      if (reviews >= 30) reasons.push(`${n(reviews)} avaliações: tem o que mostrar no site`);
      if (mobile) score += 15;
      if ((s.rating ?? 0) >= 4.5 && reviews >= 10) {
        score += 8;
        reasons.push("Boa reputação para destacar");
      }
      break;
    }
    case "sob_medida": {
      score += volume(reviews, [[100, 25], [30, 15], [5, 8]]);
      if (s.phone) score += 10;
      break;
    }
  }

  return { product, segment: seg?.key ?? null, score: Math.max(0, Math.min(100, Math.round(score))), reasons: reasons.slice(0, 4) };
}

/**
 * Melhor produto para um negócio. Se o segmento é reconhecido, o produto dele
 * ganha; senão, o produto com maior nota (normalmente Site).
 */
export function bestFit(s: FitSignals, preferred?: ProductId, segmentKey?: string | null): Fit {
  const seg = segmentByKey(segmentKey) ?? classify(s.name, s.category);
  if (preferred) return fitFor(preferred, s, seg);
  if (seg) return fitFor(seg.product, s, seg);
  const all = (["agente", "estoque", "social", "site"] as ProductId[]).map((p) => fitFor(p, s));
  return all.sort((a, b) => b.score - a.score)[0];
}

/** Outros produtos que também encaixam bem (venda cruzada) */
export function crossSell(s: FitSignals, main: ProductId, segmentKey?: string | null): Fit[] {
  const seg = segmentByKey(segmentKey) ?? classify(s.name, s.category);
  return (["agente", "estoque", "social", "site"] as ProductId[])
    .filter((p) => p !== main)
    .map((p) => fitFor(p, s, seg))
    .filter((f) => f.score >= 55)
    .sort((a, b) => b.score - a.score);
}
