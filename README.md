# Givance Comercial

Captador e CRM de vendas dos produtos da Givance Tech (Brasília/DF). O vendedor encontra negócios que precisam dos produtos Givance, segue o roteiro de venda de cada um e, ao fechar, o cliente e o contrato entram sozinhos no **Givance Gestão**.

**Stack:** Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Radix UI · Framer Motion · Supabase (Postgres, Auth, RLS) · Google Places API (New) · Vercel. Visual herdado do Givance Gestão.

## Produtos e playbook

O "como vender" de cada produto fica em `src/features/catalog/playbook.ts`; os preços ficam no banco (`comercial.plans`) e são editados na tela **Produtos**.

| Produto | Segmentos-alvo |
|---|---|
| Givance Agente (IA no WhatsApp + CRM) | Odontologia, veterinária, advocacia, estética, medicina, terapias, barbearias e salões, imobiliárias |
| Givance Estoque | Restaurantes, oficinas, construção, distribuidoras |
| Givance Social | Moda e boutiques, varejo |
| Site e landing page | Negócios sem site próprio |
| Sistema sob medida | Operações com processo próprio |

Cada segmento tem termos de busca no Google Maps, peso no encaixe, números de referência da calculadora e o PDF de material (em `public/materiais`).

**Nota de encaixe (0–100)** (`src/features/catalog/fit.ts`): segmento-alvo + volume de avaliações no Google + celular público (WhatsApp) + nota + presença de site/rede social, com os motivos em linguagem de vendedor. Quente ≥ 70, morno ≥ 45.

## Telas

- **Hoje**: reuniões do dia, testes grátis terminando, follow-ups (atrasados primeiro) e "Comece por estes", os prospects com melhor encaixe ainda sem contato. Vendedor vê os próprios leads; admin vê a equipe.
- **Encontrar clientes**: produto → segmento → região (DF e entorno goiano) → Google Maps. Resultados com nota de encaixe; importa com primeiro contato para hoje.
- **Pipeline**: Prospect → Primeiro contato → Reunião marcada → Teste grátis (7 dias) → Proposta → Fechado / Perdido. Arrastar para Reunião pede a data; para Teste inicia os 7 dias; para Fechado abre o fechamento; para Perdido pede o motivo.
- **Ficha do lead**: próximo passo da etapa, teste de tempo de resposta, descoberta com a calculadora do material, plano e proposta, roteiro (material, objeções, o que não prometer, venda cruzada), WhatsApp com modelos e linha do tempo.
- **Leads**: tabela/cartões, filtros na URL, atribuição em lote (admin) e CSV.
- **Resultados**: contatos, reuniões, testes, vendas, MRR fechado e em negociação, conversão por etapa, por produto, por vendedor e motivos de perda.
- **Produtos** e **Mensagens** (modelos por produto e etapa com `{nome}`, `{negocio}`, `{vendedor}`, `{material}`, `{link_previa}`, `{valor}`).
- Atalhos: `Ctrl/⌘ K` busca, `N` novo lead, `G` + `H/E/P/L/R/O/M` navega, `[` recolhe o menu.

## Banco (projeto Supabase "Givance Comercial")

O projeto é compartilhado com o Givance Gestão:

- `public`: tabelas do Gestão (`sistemas`, `clientes`, `contratos`, `meta_mensal`), com RLS por dono.
- `comercial`: tudo do captador (`team_members`, `settings`, `products`, `plans`, `pipeline_stages`, `leads`, `interactions`, `stage_history`, `message_templates`).

`comercial.close_deal(...)` cria cliente + contrato no Gestão em nome de `settings.gestao_owner_id` (dono da carteira) e marca o lead como fechado. Cada produto aponta para um `public.sistemas` (`products.sistema_id`).

RLS: `anon` não acessa nada; só membros de `comercial.team_members` leem e editam; catálogo e preços só o admin altera.

Migrações em `supabase/migrations` (as do projeto antigo ficam em `supabase/legacy-toalhas`). O schema `comercial` precisa estar em *Project Settings → Data API → Exposed schemas*.

### Usuários

Crie o usuário em *Authentication → Users* e libere no comercial:

```sql
insert into comercial.team_members (user_id, role, display_name)
select id, 'vendas', 'Nome do vendedor' from auth.users where email = 'vendedor@exemplo.com';
```

## Variáveis de ambiente

| Variável | Para quê |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Givance Comercial |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | chave publicável (o acesso é sempre com a sessão do usuário) |
| `NEXT_PUBLIC_SITE_URL` | domínio do app (links de material nas mensagens) |
| `GOOGLE_PLACES_API_KEY` | busca no Google Maps (só servidor) |

```bash
npm install
npm run dev
npm run typecheck && npm run lint && npm run build
```

Deploy: cada push na `main` publica na Vercel.
