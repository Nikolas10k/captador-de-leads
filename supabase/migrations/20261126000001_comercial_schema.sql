-- Givance Comercial · captador de leads dos produtos Givance
-- Projeto Supabase compartilhado com o Givance Gestão (schema public).
-- Tudo do captador fica no schema "comercial". Ao fechar uma venda, a função
-- comercial.close_deal cria cliente + contrato no Gestão em nome do dono da carteira.

create schema comercial;

-- ---------------------------------------------------------------------------
-- Equipe comercial (o Auth pode ter usuários só do Gestão)
-- ---------------------------------------------------------------------------
create table comercial.team_members (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  role         text not null default 'vendas' check (role in ('admin', 'vendas')),
  display_name text not null check (char_length(display_name) between 1 and 60),
  created_at   timestamptz not null default now()
);

-- Configuração única: quem é o dono da carteira no Gestão
create table comercial.settings (
  id              boolean primary key default true check (id),
  gestao_owner_id uuid references auth.users (id) on delete set null,
  updated_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Produtos e planos (preços editáveis; o playbook de venda fica no código)
-- ---------------------------------------------------------------------------
create table comercial.products (
  id         text primary key check (id ~ '^[a-z_]{2,30}$'),
  name       text not null check (char_length(name) between 2 and 60),
  tagline    text check (char_length(tagline) <= 200),
  color      text not null default '#6366F1' check (color ~* '^#[0-9a-f]{6}$'),
  icon       text not null default 'box' check (char_length(icon) <= 40),
  sistema_id uuid references public.sistemas (id) on delete set null,
  position   int not null default 0,
  active     boolean not null default true
);

create table comercial.plans (
  id            uuid primary key default gen_random_uuid(),
  product_id    text not null references comercial.products (id) on delete cascade,
  name          text not null check (char_length(name) between 2 and 60),
  setup_value   numeric(12, 2) not null default 0 check (setup_value >= 0),
  monthly_value numeric(12, 2) not null default 0 check (monthly_value >= 0),
  limits        text check (char_length(limits) <= 120),
  ideal_for     text check (char_length(ideal_for) <= 200),
  position      int not null default 0,
  active        boolean not null default true
);
create index plans_product_idx on comercial.plans (product_id, position);

-- ---------------------------------------------------------------------------
-- Funil (segue o roteiro: o objetivo da reunião é marcar o teste grátis)
-- ---------------------------------------------------------------------------
create table comercial.pipeline_stages (
  id       text primary key,
  name     text not null,
  position int  not null unique,
  kind     text not null default 'open' check (kind in ('open', 'won', 'lost'))
);

insert into comercial.pipeline_stages (id, name, position, kind) values
  ('novo',             'Prospect',          1, 'open'),
  ('contato_feito',    'Primeiro contato',  2, 'open'),
  ('reuniao',          'Reunião marcada',   3, 'open'),
  ('teste',            'Teste grátis',      4, 'open'),
  ('proposta_enviada', 'Proposta',          5, 'open'),
  ('ganho',            'Fechado',           6, 'won'),
  ('perdido',          'Perdido',           7, 'lost');

-- ---------------------------------------------------------------------------
-- Leads
-- ---------------------------------------------------------------------------
create table comercial.leads (
  id                  uuid primary key default gen_random_uuid(),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),

  -- contato
  name                text not null check (char_length(name) between 1 and 160),
  business_name       text check (char_length(business_name) <= 160),
  whatsapp            text check (whatsapp ~ '^[0-9]{10,13}$'),
  email               text check (char_length(email) <= 160),
  instagram           text check (char_length(instagram) <= 120),
  city_region         text check (char_length(city_region) <= 80),
  address             text check (char_length(address) <= 300),
  website_url         text check (char_length(website_url) <= 300),
  has_own_site        boolean,
  preview_url         text check (char_length(preview_url) <= 300),

  -- encaixe com os produtos
  product_id          text references comercial.products (id) on delete set null,
  segment             text check (char_length(segment) <= 40),
  plan_id             uuid references comercial.plans (id) on delete set null,
  score               int not null default 0 check (score between 0 and 100),
  fit_reasons         text[] not null default '{}',
  temperature         text generated always as (
                        case when score >= 70 then 'quente' when score >= 45 then 'morno' else 'frio' end
                      ) stored,

  -- origem
  source              text not null default 'prospeccao_ativa'
                      check (source in ('prospeccao_ativa', 'google_maps', 'instagram', 'indicacao', 'whatsapp', 'site', 'evento', 'formulario', 'trafego_pago')),
  google_place_id     text check (char_length(google_place_id) <= 300),
  google_maps_url     text check (char_length(google_maps_url) <= 500),
  google_rating       numeric(2, 1) check (google_rating between 0 and 5),
  google_reviews      int check (google_reviews >= 0),
  google_category     text check (char_length(google_category) <= 120),

  -- funil
  stage_id            text not null default 'novo' references comercial.pipeline_stages (id),
  stage_changed_at    timestamptz not null default now(),
  furthest_position   int not null default 1,
  lost_reason         text check (char_length(lost_reason) <= 500),
  first_contact_at    timestamptz,
  meeting_at          timestamptz,
  trial_started_at    timestamptz,
  trial_ends_at       timestamptz,
  won_at              timestamptz,
  lost_at             timestamptz,
  next_action         text check (char_length(next_action) <= 200),
  next_action_at      timestamptz,

  -- roteiro de venda
  response_test_sent_at    timestamptz,
  response_test_replied_at timestamptz,
  discovery           jsonb not null default '{}'::jsonb,
  checklist           jsonb not null default '{}'::jsonb,

  -- proposta e fechamento
  setup_value         numeric(12, 2) check (setup_value >= 0),
  monthly_value       numeric(12, 2) check (monthly_value >= 0),
  gestao_cliente_id   uuid references public.clientes (id) on delete set null,
  gestao_contrato_id  uuid references public.contratos (id) on delete set null,

  owner_id            uuid references auth.users (id) on delete set null,

  constraint lost_requires_reason check (stage_id <> 'perdido' or nullif(trim(lost_reason), '') is not null)
);

create index leads_stage_idx       on comercial.leads (stage_id);
create index leads_product_idx     on comercial.leads (product_id);
create index leads_segment_idx     on comercial.leads (segment);
create index leads_owner_idx       on comercial.leads (owner_id);
create index leads_source_idx      on comercial.leads (source);
create index leads_temperature_idx on comercial.leads (temperature);
create index leads_created_idx     on comercial.leads (created_at desc);
create index leads_next_action_idx on comercial.leads (next_action_at) where next_action_at is not null;
create index leads_meeting_idx     on comercial.leads (meeting_at) where meeting_at is not null;
create index leads_trial_idx       on comercial.leads (trial_ends_at) where trial_ends_at is not null;
create index leads_won_idx         on comercial.leads (won_at) where won_at is not null;
create index leads_whatsapp_idx    on comercial.leads (whatsapp);
create unique index leads_google_place_id_key on comercial.leads (google_place_id) where google_place_id is not null;

-- ---------------------------------------------------------------------------
-- Linha do tempo e histórico de etapas
-- ---------------------------------------------------------------------------
create table comercial.interactions (
  id          uuid primary key default gen_random_uuid(),
  lead_id     uuid not null references comercial.leads (id) on delete cascade,
  type        text not null check (type in ('ligacao', 'whatsapp', 'reuniao', 'nota', 'sistema')),
  content     text not null check (char_length(content) between 1 and 4000),
  occurred_at timestamptz not null default now(),
  created_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index interactions_lead_idx on comercial.interactions (lead_id, occurred_at desc);
create index interactions_created_by_idx on comercial.interactions (created_by, occurred_at desc);

create table comercial.stage_history (
  id         bigint generated always as identity primary key,
  lead_id    uuid not null references comercial.leads (id) on delete cascade,
  from_stage text references comercial.pipeline_stages (id),
  to_stage   text not null references comercial.pipeline_stages (id),
  changed_at timestamptz not null default now(),
  changed_by uuid references auth.users (id) on delete set null
);
create index stage_history_lead_idx on comercial.stage_history (lead_id, changed_at);
create index stage_history_changed_idx on comercial.stage_history (changed_at, to_stage);

-- ---------------------------------------------------------------------------
-- Modelos de mensagem (por produto e segmento; nulo = vale para todos)
-- ---------------------------------------------------------------------------
create table comercial.message_templates (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  name       text not null check (char_length(name) between 2 and 60),
  body       text not null check (char_length(body) between 1 and 2000),
  product_id text references comercial.products (id) on delete cascade,
  segment    text check (char_length(segment) <= 40),
  stage_id   text references comercial.pipeline_stages (id) on delete set null,
  position   int  not null default 0,
  updated_at timestamptz not null default now()
);
