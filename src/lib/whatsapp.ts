import { formatCurrency, toWhatsAppNumber } from "@/lib/format";

export function waLink(number: string, message?: string) {
  const base = `https://wa.me/${number}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** Link para o WhatsApp de um lead (número salvo sem DDI) */
export function leadWaLink(storedPhone: string, message?: string) {
  return waLink(toWhatsAppNumber(storedPhone), message);
}

type TemplateLead = {
  name: string;
  business_name: string | null;
  preview_url: string | null;
  monthly_value: number | null;
};

export const TEMPLATE_PLACEHOLDERS = ["{nome}", "{negocio}", "{vendedor}", "{material}", "{link_previa}", "{valor}"] as const;

/** Preenche os campos do modelo com os dados do lead */
export function fillTemplate(body: string, lead: TemplateLead, extra: { vendedor?: string; material?: string | null } = {}) {
  // Lead do Google Maps: o "nome" é o próprio negócio, não sabemos quem atende
  const unknownContact = !lead.business_name || lead.name.trim() === lead.business_name.trim();
  const firstName = unknownContact ? "" : (lead.name.trim().split(/\s+/)[0] ?? lead.name);
  const map: Record<string, string> = {
    nome: firstName,
    negocio: lead.business_name || lead.name || "seu negócio",
    vendedor: extra.vendedor ?? "",
    material: extra.material ?? "[link do material]",
    link_previa: lead.preview_url || "[link da prévia]",
    valor: lead.monthly_value != null ? `${formatCurrency(lead.monthly_value)}/mês` : "[valor]",
  };
  return (
    body
      .replace(/\{(nome|negocio|vendedor|material|link_previa|valor)\}/g, (_, key: string) => map[key])
      // "Oi, !" -> "Oi!" e "Oi, , tudo bem?" -> "Oi, tudo bem?" quando não há nome
      .replace(/,\s*,/g, ",")
      .replace(/,\s*([!?.])/g, "$1")
      .replace(/[ \t]{2,}/g, " ")
  );
}
