// Playbook comercial dos produtos Givance.
// Fonte: material de vendas (givance-material), roteiro de reunião e especificações
// de cada produto. Preços ficam no banco (comercial.plans); aqui fica o "como vender".

export type ProductId = "agente" | "estoque" | "social" | "site" | "sob_medida";

export const PRODUCT_IDS: ProductId[] = ["agente", "estoque", "social", "site", "sob_medida"];

/** Nome curto, cor e ícone (os mesmos do Givance Gestão) */
export const PRODUCT_META: Record<ProductId, { name: string; short: string; color: string; icon: string }> = {
  agente: { name: "Givance Agente", short: "Agente", color: "#0E9F6E", icon: "bot" },
  estoque: { name: "Givance Estoque", short: "Estoque", color: "#D97706", icon: "scan-barcode" },
  social: { name: "Givance Social", short: "Social", color: "#E11D48", icon: "megaphone" },
  site: { name: "Site e landing page", short: "Site", color: "#2563EB", icon: "globe" },
  sob_medida: { name: "Sistema sob medida", short: "Sob medida", color: "#7C3AED", icon: "layers" },
};

export function productMeta(id: string | null | undefined) {
  return id && id in PRODUCT_META ? PRODUCT_META[id as ProductId] : null;
}

export type Segment = {
  key: string;
  product: ProductId;
  label: string;
  /** Termos prontos para buscar no Google Maps */
  searchTerms: string[];
  /** Reconhece o segmento pelo nome/categoria do Google */
  match?: RegExp;
  /** Peso do segmento no encaixe do produto (0–35) */
  weight: number;
  /** PDF do segmento, para mandar depois da reunião */
  material?: { label: string; href: string };
  /** Números de referência da calculadora (material de vendas) */
  roi?: { contatos: number; foraPct: number; taxa: number; valor: number; rotuloValor: string };
  /** Funil que o cliente vai ter no CRM do Agente (mostrar na demonstração) */
  funilDoCliente?: string[];
};

const MATERIAL = {
  medicina: { label: "PDF · Clínicas médicas", href: "/materiais/Givance-Agente-Clinicas-Medicas.pdf" },
  odontologia: { label: "PDF · Clínicas odontológicas", href: "/materiais/Givance-Agente-Clinicas-Odontologicas.pdf" },
  veterinaria: { label: "PDF · Clínicas veterinárias", href: "/materiais/Givance-Agente-Clinicas-Veterinarias.pdf" },
  advocacia: { label: "PDF · Escritórios de advocacia", href: "/materiais/Givance-Agente-Escritorios-de-Advocacia.pdf" },
  manual: { label: "PDF · Manual do Givance Agente", href: "/materiais/Manual-Givance-Agente.pdf" },
};

// A ordem importa: o primeiro segmento que reconhecer o negócio ganha.
export const SEGMENTS: Segment[] = [
  // ------------------------------------------------------------ Givance Agente
  {
    key: "odontologia",
    product: "agente",
    label: "Clínicas odontológicas",
    searchTerms: ["clínica odontológica", "dentista", "implante dentário", "ortodontia"],
    match: /odont|dentist|dental|sorri|ortod|implante|\boral\b/i,
    weight: 32,
    material: MATERIAL.odontologia,
    roi: { contatos: 220, foraPct: 36, taxa: 10, valor: 900, rotuloValor: "Primeiro tratamento fechado" },
    funilDoCliente: ["Novo contato", "Agendou avaliação", "Avaliado", "Plano enviado", "Fechou tratamento"],
  },
  {
    key: "veterinaria",
    product: "agente",
    label: "Clínicas veterinárias",
    searchTerms: ["clínica veterinária", "hospital veterinário", "veterinário 24 horas"],
    match: /veterin|\bvet\b|animal|pet ?care/i,
    weight: 32,
    material: MATERIAL.veterinaria,
    roi: { contatos: 260, foraPct: 37, taxa: 7, valor: 280, rotuloValor: "Consulta com vacina ou exame" },
    funilDoCliente: ["Novo contato", "Pediu orçamento", "Agendou", "Atendido", "Retorno marcado"],
  },
  {
    key: "advocacia",
    product: "agente",
    label: "Escritórios de advocacia",
    searchTerms: ["escritório de advocacia", "advogado trabalhista", "advogado previdenciário", "advogado de família"],
    match: /advoga|advocacia|jur[ií]dic|direito|law/i,
    weight: 32,
    material: MATERIAL.advocacia,
    roi: { contatos: 150, foraPct: 37, taxa: 14, valor: 3500, rotuloValor: "Honorários de um contrato" },
    funilDoCliente: ["Novo contato", "Triagem feita", "Consulta agendada", "Proposta enviada", "Contrato fechado"],
  },
  {
    key: "estetica",
    product: "agente",
    label: "Clínicas de estética",
    searchTerms: ["clínica de estética", "estética avançada", "harmonização facial", "depilação a laser"],
    match: /est[eé]tic|harmoniz|skin|laser|botox|beauty clinic|face/i,
    weight: 30,
    material: MATERIAL.medicina,
    roi: { contatos: 240, foraPct: 38, taxa: 8, valor: 600, rotuloValor: "Procedimento médio" },
    funilDoCliente: ["Novo contato", "Pediu orçamento", "Agendou avaliação", "Avaliado", "Fechou procedimento"],
  },
  {
    key: "beleza",
    product: "agente",
    label: "Barbearias e salões",
    searchTerms: ["barbearia", "salão de beleza", "studio de sobrancelha", "nail designer"],
    match: /barbe|barber|\bsal[aã]o\b|cabel|\bhair\b|visag|sobrancel|\bunhas?\b|\bnails?\b|manicure|\bcilios\b/i,
    weight: 22,
    material: MATERIAL.manual,
    roi: { contatos: 300, foraPct: 30, taxa: 4, valor: 60, rotuloValor: "Ticket médio do atendimento" },
    funilDoCliente: ["Novo contato", "Pediu horário", "Agendou", "Atendido", "Voltou"],
  },
  {
    key: "medicina",
    product: "agente",
    label: "Clínicas médicas",
    searchTerms: ["clínica médica", "dermatologista", "ginecologista", "endocrinologista", "pediatra"],
    match: /cl[ií]nica|consult[oó]rio|\bdra?\b|m[eé]dic|dermat|ginec|cardio|endocrin|pediat|ortoped|oftalm|urolog|neurolog|psiquiat|centro cl[ií]nico|sa[uú]de/i,
    weight: 32,
    material: MATERIAL.medicina,
    roi: { contatos: 200, foraPct: 35, taxa: 7, valor: 450, rotuloValor: "Consulta particular" },
    funilDoCliente: ["Novo contato", "Pediu orçamento", "Agendou", "Compareceu", "Fechou"],
  },
  {
    key: "terapias",
    product: "agente",
    label: "Nutrição, psicologia e terapias",
    searchTerms: ["nutricionista", "psicólogo", "fisioterapia", "fonoaudiólogo"],
    match: /nutri|psic[oó]log|psicoterap|terap|fisio|fono|pilates|acupunt/i,
    weight: 26,
    material: MATERIAL.manual,
    roi: { contatos: 120, foraPct: 40, taxa: 6, valor: 300, rotuloValor: "Consulta ou pacote" },
    funilDoCliente: ["Novo contato", "Pediu informações", "Agendou", "Consultou", "Em acompanhamento"],
  },
  {
    key: "imobiliaria",
    product: "agente",
    label: "Imobiliárias e corretores",
    searchTerms: ["imobiliária", "corretor de imóveis", "aluguel de imóveis"],
    match: /imobili|im[oó]ve|corretor|realty/i,
    weight: 26,
    material: MATERIAL.manual,
    roi: { contatos: 180, foraPct: 40, taxa: 25, valor: 6000, rotuloValor: "Comissão de um negócio" },
    funilDoCliente: ["Novo contato", "Qualificado", "Visita marcada", "Proposta", "Fechou"],
  },

  // ----------------------------------------------------------- Givance Estoque
  {
    key: "restaurante",
    product: "estoque",
    label: "Restaurantes e delivery",
    searchTerms: ["restaurante", "hamburgueria", "sushi", "pizzaria", "lanchonete", "marmitaria"],
    match: /restaur|burg|sushi|pizz|lanch|churras|bistr|food|grill|a[cç]a[ií]|padaria|confeitar|docer|japon|china|camar|marmit|sorveter|cafeter|kissoba|wok|temaki|espetinho/i,
    weight: 34,
  },
  {
    key: "oficina",
    product: "estoque",
    label: "Oficinas e autopeças",
    searchTerms: ["oficina mecânica", "auto peças", "borracharia", "centro automotivo"],
    match: /oficina|mec[aâ]nic|auto ?pe[cç]a|borrach|funilar|automotiv|pneu|motos?\b/i,
    weight: 32,
  },
  {
    key: "construcao",
    product: "estoque",
    label: "Construção e acabamento",
    searchTerms: ["material de construção", "depósito de construção", "vidraçaria", "marmoraria"],
    match: /constru|dep[oó]sito|vidra|marmor|serralh|ferrag|madeireir|tintas/i,
    weight: 30,
  },
  {
    key: "distribuidora",
    product: "estoque",
    label: "Distribuidoras e atacado",
    searchTerms: ["distribuidora", "atacado", "distribuidora de bebidas"],
    match: /distribu|atacad|bebidas|embalag/i,
    weight: 30,
  },

  // ------------------------------------------------------------ Givance Social
  {
    key: "moda",
    product: "social",
    label: "Moda e boutiques",
    searchTerms: ["loja de roupas", "boutique", "moda feminina", "multimarcas", "moda fitness"],
    match: /moda|boutique|roupa|store|multimarc|confec|outlet|closet|ateli|fashion|cal[cç]ad|biqu|lingerie|plus size|magazine/i,
    weight: 34,
  },
  {
    key: "varejo",
    product: "social",
    label: "Varejo e presentes",
    searchTerms: ["loja de cosméticos", "perfumaria", "loja de presentes", "suplementos", "papelaria"],
    match: /cosm[eé]t|perfum|presente|papelar|suplement|import|loja|shop|acess[oó]rio|joia|semijoia|[oó]tica/i,
    weight: 28,
  },

  // ------------------------------------------------------- Site e landing page
  {
    key: "sem_site",
    product: "site",
    label: "Negócios sem site",
    searchTerms: [],
    weight: 20,
  },

  // -------------------------------------------------------- Sistema sob medida
  {
    key: "operacao",
    product: "sob_medida",
    label: "Operação com processo próprio",
    searchTerms: ["lavanderia industrial", "gráfica", "locação de equipamentos", "transportadora"],
    match: /lavander|gr[aá]fica|loca[cç][aã]o|transport|log[ií]stic|ind[uú]stri|f[aá]brica|impress[aã]o 3d/i,
    weight: 25,
  },
];

export function segmentByKey(key: string | null | undefined) {
  return SEGMENTS.find((s) => s.key === key);
}

export function segmentsOf(product: ProductId) {
  return SEGMENTS.filter((s) => s.product === product);
}

const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Categorias do Google que não dizem nada sobre o negócio */
const GENERIC_CATEGORY = /^(loja|consultoria|saude|empresa|servico|servicos|escritorio|estabelecimento|comercio|ponto de interesse|policlinica)$/i;

/**
 * Descobre o segmento: primeiro pela categoria do Google (mais confiável),
 * depois pelo nome. Ignora acentos.
 */
export function classify(name: string, category?: string | null): Segment | undefined {
  const cat = plain(category ?? "").trim();
  if (cat && !GENERIC_CATEGORY.test(cat)) {
    const byCategory = SEGMENTS.find((s) => s.match?.test(cat));
    if (byCategory) return byCategory;
  }
  const n = plain(name);
  return SEGMENTS.find((s) => s.match?.test(n));
}

// ---------------------------------------------------------------------------
// Roteiro por produto
// ---------------------------------------------------------------------------

export type Question = {
  key: string;
  label: string;
  kind: "number" | "money" | "text" | "choice";
  options?: string[];
  hint?: string;
};

export type ProductPlaybook = {
  /** Uma frase para abrir a conversa */
  pitch: string;
  /** Objetivo da reunião (o que conta como sucesso) */
  meetingGoal: string;
  /** Teste grátis existe? */
  trial: boolean;
  discovery: Question[];
  objections: Array<[string, string]>;
  /** O que nunca prometer */
  neverPromise: string[];
};

export const PLAYBOOK: Record<ProductId, ProductPlaybook> = {
  agente: {
    pitch: "Cada paciente ou cliente que chama no WhatsApp é respondido na hora, 24h, registrado e acompanhado até agendar.",
    meetingGoal: "Sair com o teste de 7 dias marcado, não com contrato assinado.",
    trial: true,
    discovery: [
      { key: "contatos_mes", label: "Quantos contatos novos chegam por mês pelo WhatsApp?", kind: "number" },
      { key: "quem_responde", label: "Quem responde hoje?", kind: "choice", options: ["Recepção/secretária", "O próprio profissional", "Ninguém fixo", "Agência/terceiro"] },
      { key: "fora_horario", label: "O que acontece com mensagem às 22h ou no sábado?", kind: "text" },
      { key: "valor_medio", label: "Quanto vale, em média, um cliente fechado?", kind: "money" },
      { key: "perdeu_cliente", label: "Já perderam cliente por demora na resposta?", kind: "text" },
      { key: "anuncia", label: "Fazem anúncio? Sabem quais trazem cliente?", kind: "choice", options: ["Sim e medem", "Sim, sem medir", "Não anunciam"] },
    ],
    objections: [
      ["O cliente quer falar com gente, não com robô", "E fala. O agente cuida do primeiro contato e da triagem. Quando o cliente pede uma pessoa, a equipe é avisada na hora com o resumo."],
      ["E se a IA falar besteira?", "Ela só usa o que vocês aprovarem. Na dúvida, diz que vai confirmar e chama a equipe. Vocês veem todas as conversas no painel."],
      ["E o sigilo / LGPD?", "Login individual, dados isolados dos outros clientes. O negócio é o dono dos dados."],
      ["Vou pensar", "Claro. O teste de 7 dias existe para vocês pensarem vendo o agente funcionar, sem pagar nada."],
      ["Está caro", "Uma pessoa só para o WhatsApp custa de R$ 3.500 a R$ 4.500 por mês e não atende à noite. Use a conta da calculadora com os números deles."],
      ["Já temos WhatsApp Business", "O número continua sendo de vocês. Passa para a API oficial da Meta e ganha o agente, o painel e o funil."],
    ],
    neverPromise: [
      "Integração com agenda (Google Agenda): o agente coleta o pedido e a equipe confirma o horário.",
      "Consulta automática de processos (advocacia): o advogado escreve a atualização no painel.",
      "\"Aprovado pelo CFM/CFO/OAB\": isso não existe e derruba a credibilidade.",
    ],
  },
  estoque: {
    pitch: "O estoque é registrado por foto, áudio ou texto. A IA propõe, uma pessoa confirma, e o dono vê saldo, perdas e giro no celular.",
    meetingGoal: "Mostrar a entrada por foto da nota e marcar o início com o plano certo.",
    trial: true,
    discovery: [
      { key: "controle_hoje", label: "Como controla o estoque hoje?", kind: "choice", options: ["Caderno", "Planilha", "Sistema de vendas", "Não controla"] },
      { key: "perdas_mes", label: "Quanto estima que perde por mês (vencimento, desvio, desperdício)?", kind: "money" },
      { key: "pessoas", label: "Quantas pessoas mexem no estoque?", kind: "number" },
      { key: "itens", label: "Quantos itens diferentes controla?", kind: "number" },
      { key: "sistema_vendas", label: "Usa Bling, Tiny, Omie ou outro sistema de vendas?", kind: "text", hint: "Se sim, a integração ainda é fase futura: anote o interesse." },
    ],
    objections: [
      ["Não tenho tempo de cadastrar tudo", "Não precisa: a nota fiscal por foto ou o XML cadastram os itens. O inventário inicial é feito por foto."],
      ["Minha equipe não vai usar", "É uma foto ou um áudio no WhatsApp. Ninguém precisa aprender sistema."],
      ["Já uso planilha", "A planilha não avisa quando acaba, não registra perda com foto e não mostra giro. O app faz isso sozinho."],
    ],
    neverPromise: ["Integração com Bling, Tiny ou Omie: ainda é fase futura.", "Registrar vendas pelo WhatsApp para quem já tem sistema de vendas."],
  },
  social: {
    pitch: "O Instagram da loja ganha posts e carrosséis planejados e criados com IA, sempre com aprovação antes de publicar.",
    meetingGoal: "Mostrar um planejamento do mês feito com as fotos da própria loja.",
    trial: true,
    discovery: [
      { key: "posts_semana", label: "Quantas vezes posta por semana?", kind: "number" },
      { key: "vende_instagram", label: "Vende pelo Instagram?", kind: "choice", options: ["Vende muito", "Vende pouco", "Só divulga"] },
      { key: "quem_cuida", label: "Quem cuida do Instagram hoje?", kind: "choice", options: ["O dono", "Funcionário", "Agência", "Ninguém"] },
      { key: "ticket", label: "Ticket médio de uma venda", kind: "money" },
      { key: "anuncia", label: "Investe em anúncio? Quanto por mês?", kind: "money" },
    ],
    objections: [
      ["IA não sabe o estilo da minha loja", "Ela usa suas fotos, seu logo e o tom da marca, e nada sai sem você aprovar."],
      ["Já tenho agência", "Custa uma fração de uma agência e você posta todo dia, não só quando a agência entrega."],
      ["Não tenho tempo", "É esse o ponto: você aprova pelo celular em minutos."],
    ],
    neverPromise: ["Número de seguidores ou vendas garantido."],
  },
  site: {
    pitch: "Quem procura no Google acha o negócio, vê endereço, horário e serviços, e chama no WhatsApp com um toque.",
    meetingGoal: "Mandar a prévia gratuita do site e marcar a conversa sobre ela.",
    trial: false,
    discovery: [
      { key: "como_chegam", label: "Como os clientes chegam hoje?", kind: "choice", options: ["Indicação", "Instagram", "Google", "Passam na porta"] },
      { key: "google_perfil", label: "O perfil do Google está completo e atualizado?", kind: "choice", options: ["Sim", "Mais ou menos", "Não"] },
      { key: "dominio", label: "Já tem domínio (.com.br)?", kind: "choice", options: ["Sim", "Não", "Não sabe"] },
      { key: "ticket", label: "Quanto vale um cliente novo?", kind: "money" },
    ],
    objections: [
      ["Instagram já basta", "Quem pesquisa no Google por \"barbearia em Taguatinga\" encontra o concorrente que tem site. O site trabalha junto com o Instagram."],
      ["Site é caro", "A prévia é grátis: você vê pronto antes de decidir."],
    ],
    neverPromise: ["Primeira posição no Google em prazo fixo."],
  },
  sob_medida: {
    pitch: "Um sistema feito para o jeito que a operação já funciona, como fizemos para a Matilda 3D e a Toalhas Express.",
    meetingGoal: "Mapear o processo e marcar a reunião de levantamento.",
    trial: false,
    discovery: [
      { key: "processo", label: "Qual processo mais dá trabalho hoje?", kind: "text" },
      { key: "ferramentas", label: "Usa planilha, caderno ou algum sistema?", kind: "text" },
      { key: "usuarios", label: "Quantas pessoas usariam?", kind: "number" },
      { key: "custo_erro", label: "Quanto custa um erro ou retrabalho por mês?", kind: "money" },
    ],
    objections: [["Sistema pronto é mais barato", "É, até não servir. O sob medida segue o seu processo em vez de você se adaptar ao sistema."]],
    neverPromise: ["Prazo ou preço fechado antes do levantamento."],
  },
};

// ---------------------------------------------------------------------------
// Próximo passo por etapa (o que o vendedor deve fazer agora)
// ---------------------------------------------------------------------------
export const STAGE_GUIDE: Record<string, { title: string; text: string }> = {
  novo: {
    title: "Fazer o primeiro contato",
    text: "Mande uma mensagem como cliente e cronometre a resposta: o tempo é o melhor argumento da conversa. Depois, faça a abordagem com o modelo do produto.",
  },
  contato_feito: {
    title: "Marcar a reunião",
    text: "Proponha 30 minutos para mostrar funcionando no celular. Marque dia e hora aqui para ela aparecer na tela Hoje.",
  },
  reuniao: {
    title: "Fazer a reunião",
    text: "Pergunte mais do que fala e anote os números da descoberta: eles viram o argumento do fechamento.",
  },
  teste: {
    title: "Acompanhar o teste",
    text: "Fale com o cliente na metade do teste e um dia antes do fim. No último dia, envie a proposta com o plano certo.",
  },
  proposta_enviada: {
    title: "Fechar a venda",
    text: "Retome um número que o cliente disse na reunião. Sem resposta em 2 dias, faça o follow-up.",
  },
  ganho: { title: "Venda fechada", text: "O cliente e o contrato já estão no Givance Gestão." },
  perdido: { title: "Venda perdida", text: "Registre o motivo e combine um retorno para daqui a alguns meses, se fizer sentido." },
};
