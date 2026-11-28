// Vocabulário do funil comercial. Os valores batem com os CHECKs do schema comercial.

type Option<T extends string = string> = { value: T; label: string };

const labelsOf = <T extends string>(options: readonly Option<T>[]) =>
  Object.fromEntries(options.map((o) => [o.value, o.label])) as Record<T, string>;

const valuesOf = <T extends string>(options: readonly Option<T>[]) => options.map((o) => o.value) as [T, ...T[]];

export const STAGES = [
  { value: "novo", label: "Prospect" },
  { value: "contato_feito", label: "Primeiro contato" },
  { value: "reuniao", label: "Reunião marcada" },
  { value: "teste", label: "Teste grátis" },
  { value: "proposta_enviada", label: "Proposta" },
  { value: "ganho", label: "Fechado" },
  { value: "perdido", label: "Perdido" },
] as const satisfies readonly Option[];
export type StageId = (typeof STAGES)[number]["value"];
export const STAGE_IDS = valuesOf(STAGES);
export const STAGE_LABEL = labelsOf(STAGES);
export const OPEN_STAGES: StageId[] = ["novo", "contato_feito", "reuniao", "teste", "proposta_enviada"];

/** Cor de cada etapa (indicador discreto nos cartões) */
export const STAGE_TONE: Record<StageId, string> = {
  novo: "var(--subtle-foreground)",
  contato_feito: "oklch(0.62 0.14 240)",
  reuniao: "oklch(0.6 0.16 290)",
  teste: "var(--warning)",
  proposta_enviada: "var(--primary)",
  ganho: "var(--positive)",
  perdido: "var(--negative)",
};

export const SOURCES = [
  { value: "google_maps", label: "Google Maps" },
  { value: "prospeccao_ativa", label: "Prospecção ativa" },
  { value: "instagram", label: "Instagram" },
  { value: "indicacao", label: "Indicação" },
  { value: "whatsapp", label: "Chegou no WhatsApp" },
  { value: "site", label: "Site da Givance" },
  { value: "evento", label: "Evento" },
  { value: "formulario", label: "Formulário" },
  { value: "trafego_pago", label: "Tráfego pago" },
] as const satisfies readonly Option[];
export type SourceId = (typeof SOURCES)[number]["value"];
export const SOURCE_IDS = valuesOf(SOURCES);
export const SOURCE_LABEL = labelsOf(SOURCES);

export const TEMPERATURES = [
  { value: "quente", label: "Quente" },
  { value: "morno", label: "Morno" },
  { value: "frio", label: "Frio" },
] as const satisfies readonly Option[];
export type Temperature = (typeof TEMPERATURES)[number]["value"];
export const TEMPERATURE_IDS = valuesOf(TEMPERATURES);
export const TEMPERATURE_LABEL = labelsOf(TEMPERATURES);

export const INTERACTION_TYPES = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "ligacao", label: "Ligação" },
  { value: "reuniao", label: "Reunião" },
  { value: "nota", label: "Nota" },
] as const satisfies readonly Option[];
export type InteractionType = (typeof INTERACTION_TYPES)[number]["value"] | "sistema";
export const INTERACTION_TYPE_IDS = valuesOf(INTERACTION_TYPES);
export const INTERACTION_LABEL: Record<InteractionType, string> = { ...labelsOf(INTERACTION_TYPES), sistema: "Sistema" };

export const LOST_REASONS = [
  "Preço acima do esperado",
  "Não respondeu mais",
  "Já usa outra solução",
  "Adiou para depois",
  "Não viu valor no teste",
  "Fechou com concorrente",
];

/** Regiões administrativas e bairros do DF */
export const DF_REGIONS = [
  "Plano Piloto (Asa Sul / Asa Norte)",
  "Asa Sul",
  "Asa Norte",
  "Noroeste",
  "Sudoeste / Octogonal",
  "Cruzeiro",
  "Lago Sul",
  "Lago Norte",
  "Jardim Botânico",
  "Park Way",
  "Águas Claras",
  "Arniqueira",
  "Taguatinga",
  "Vicente Pires",
  "Ceilândia",
  "Sol Nascente / Pôr do Sol",
  "Samambaia",
  "Recanto das Emas",
  "Riacho Fundo",
  "Riacho Fundo II",
  "Guará",
  "Núcleo Bandeirante",
  "Candangolândia",
  "SIA",
  "SCIA / Estrutural",
  "Gama",
  "Santa Maria",
  "Água Quente",
  "Brazlândia",
  "Sobradinho",
  "Sobradinho II",
  "Fercal",
  "Planaltina",
  "Arapoanga",
  "Paranoá",
  "Itapoã",
  "São Sebastião",
  "Varjão",
] as const;

/** Cidades do entorno (Goiás) */
export const ENTORNO_CITIES = [
  "Águas Lindas de Goiás",
  "Valparaíso de Goiás",
  "Luziânia",
  "Novo Gama",
  "Cidade Ocidental",
  "Santo Antônio do Descoberto",
  "Planaltina de Goiás",
  "Formosa",
  "Padre Bernardo",
  "Cristalina",
  "Alexânia",
  "Cocalzinho de Goiás",
  "Corumbá de Goiás",
  "Pirenópolis",
] as const;

/** Valores antigos continuam aceitos para não quebrar leads já salvos */
const OTHER_REGIONS = ["Entorno do DF (GO)", "Outra cidade"] as const;

export const REGIONS = [...DF_REGIONS, ...ENTORNO_CITIES, ...OTHER_REGIONS] as const;

export function isEntornoCity(region: string) {
  return (ENTORNO_CITIES as readonly string[]).includes(region);
}
