-- Funções e gatilhos do schema comercial

-- ---------------------------------------------------------------------------
-- Acesso
-- ---------------------------------------------------------------------------
create function comercial.is_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from comercial.team_members where user_id = (select auth.uid()));
$$;

create function comercial.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from comercial.team_members where user_id = (select auth.uid()) and role = 'admin');
$$;

-- ---------------------------------------------------------------------------
-- Antes de gravar o lead: datas do funil
-- ---------------------------------------------------------------------------
create function comercial.leads_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_kind text;
  v_pos  int;
begin
  new.updated_at := now();

  if tg_op = 'INSERT' or new.stage_id is distinct from old.stage_id then
    select kind, position into v_kind, v_pos from comercial.pipeline_stages where id = new.stage_id;

    if tg_op = 'UPDATE' then
      new.stage_changed_at := now();
    end if;

    if v_kind <> 'lost' then
      new.furthest_position := greatest(coalesce(new.furthest_position, 1), v_pos);
      new.lost_at := null;
      new.lost_reason := null;
    else
      new.lost_at := case when tg_op = 'INSERT' then coalesce(new.lost_at, now()) else now() end;
    end if;

    if v_kind = 'won' then
      new.won_at := coalesce(new.won_at, now());
    else
      new.won_at := null;
    end if;

    -- Teste grátis: 7 dias a partir de quando entrou na etapa
    if new.stage_id = 'teste' then
      new.trial_started_at := coalesce(new.trial_started_at, now());
      new.trial_ends_at := coalesce(new.trial_ends_at, new.trial_started_at + interval '7 days');
    end if;

    if new.stage_id <> 'novo' and new.first_contact_at is null then
      new.first_contact_at := now();
    end if;
  end if;

  return new;
end;
$$;

create trigger leads_before_write
  before insert or update on comercial.leads
  for each row execute function comercial.leads_before_write();

-- ---------------------------------------------------------------------------
-- Depois de gravar o lead: histórico de etapas
-- ---------------------------------------------------------------------------
create function comercial.leads_after_write()
returns trigger
language plpgsql
security definer -- grava em stage_history, que é só leitura para o painel
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into comercial.stage_history (lead_id, from_stage, to_stage, changed_at, changed_by)
    values (new.id, null, new.stage_id, new.created_at, (select auth.uid()));
  elsif new.stage_id is distinct from old.stage_id then
    insert into comercial.stage_history (lead_id, from_stage, to_stage, changed_by)
    values (new.id, old.stage_id, new.stage_id, (select auth.uid()));

    insert into comercial.interactions (lead_id, type, content, created_by)
    select new.id, 'sistema',
           'Etapa alterada: ' || f.name || ' → ' || t.name
           || coalesce(' (motivo: ' || new.lost_reason || ')', ''),
           (select auth.uid())
    from comercial.pipeline_stages f, comercial.pipeline_stages t
    where f.id = old.stage_id and t.id = new.stage_id;
  end if;
  return null;
end;
$$;

create trigger leads_after_write
  after insert or update on comercial.leads
  for each row execute function comercial.leads_after_write();

-- Interação humana marca o primeiro contato
create function comercial.interactions_after_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.type <> 'sistema' then
    update comercial.leads
       set first_contact_at = coalesce(first_contact_at, new.occurred_at)
     where id = new.lead_id and first_contact_at is null;
  end if;
  return null;
end;
$$;

create trigger interactions_after_insert
  after insert on comercial.interactions
  for each row execute function comercial.interactions_after_insert();

create function comercial.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger message_templates_touch
  before update on comercial.message_templates
  for each row execute function comercial.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Fechar venda: lead vira cliente + contrato no Givance Gestão
-- ---------------------------------------------------------------------------
create function comercial.close_deal(
  p_lead_id       uuid,
  p_plan_id       uuid,
  p_setup_value   numeric,
  p_monthly_value numeric,
  p_setup_paid    boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lead     comercial.leads;
  v_owner    uuid;
  v_sistema  uuid;
  v_seller   text;
  v_cliente  uuid;
  v_contrato uuid;
begin
  if not comercial.is_member() then
    raise exception 'Sem acesso ao comercial' using errcode = '42501';
  end if;

  select * into v_lead from comercial.leads where id = p_lead_id for update;
  if not found then
    raise exception 'Lead não encontrado' using errcode = 'P0002';
  end if;
  if v_lead.gestao_contrato_id is not null then
    raise exception 'Este lead já virou contrato no Gestão' using errcode = '23505';
  end if;
  if v_lead.product_id is null then
    raise exception 'Escolha o produto antes de fechar' using errcode = '23502';
  end if;
  if p_setup_value < 0 or p_monthly_value < 0 then
    raise exception 'Valores inválidos' using errcode = '22023';
  end if;

  select gestao_owner_id into v_owner from comercial.settings where id;
  select sistema_id into v_sistema from comercial.products where id = v_lead.product_id;
  if v_owner is null or v_sistema is null then
    raise exception 'Integração com o Gestão não configurada para este produto' using errcode = '55000';
  end if;

  select display_name into v_seller from comercial.team_members where user_id = (select auth.uid());

  insert into public.clientes (user_id, nome, telefone, email, cidade, observacoes)
  values (
    v_owner,
    coalesce(nullif(v_lead.business_name, ''), v_lead.name),
    v_lead.whatsapp,
    v_lead.email,
    v_lead.city_region,
    concat_ws(E'\n',
      'Fechado pelo captador' || coalesce(' por ' || v_seller, '') || '.',
      case when v_lead.name <> coalesce(v_lead.business_name, '') then 'Contato: ' || v_lead.name end,
      case when v_lead.instagram is not null then 'Instagram: ' || v_lead.instagram end)
  )
  returning id into v_cliente;

  insert into public.contratos (user_id, cliente_id, sistema_id, valor_implantacao, valor_mensal,
                                data_fechamento, implantacao_paga, data_pagamento_implantacao)
  values (v_owner, v_cliente, v_sistema, p_setup_value, p_monthly_value,
          (now() at time zone 'America/Sao_Paulo')::date, p_setup_paid,
          case when p_setup_paid then (now() at time zone 'America/Sao_Paulo')::date end)
  returning id into v_contrato;

  update comercial.leads
     set stage_id = 'ganho',
         plan_id = p_plan_id,
         setup_value = p_setup_value,
         monthly_value = p_monthly_value,
         gestao_cliente_id = v_cliente,
         gestao_contrato_id = v_contrato,
         next_action = null,
         next_action_at = null
   where id = p_lead_id;

  return jsonb_build_object('cliente_id', v_cliente, 'contrato_id', v_contrato);
end;
$$;

-- ---------------------------------------------------------------------------
-- Métricas do dashboard (security invoker → respeita RLS)
-- p_owner nulo = equipe toda
-- ---------------------------------------------------------------------------
create function comercial.dashboard_metrics(p_from timestamptz, p_to timestamptz, p_owner uuid default null)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with scoped as (
    select l.*, coalesce(l.monthly_value, pl.monthly_value, 0) as mrr, coalesce(l.setup_value, pl.setup_value, 0) as setup
    from comercial.leads l
    left join comercial.plans pl on pl.id = l.plan_id
    where p_owner is null or l.owner_id = p_owner
  ),
  period as (select * from scoped where created_at >= p_from and created_at < p_to),
  moves as (
    select h.* from comercial.stage_history h
    join scoped s on s.id = h.lead_id
    where h.changed_at >= p_from and h.changed_at < p_to and h.from_stage is not null
  )
  select jsonb_build_object(
    'leads_created', (select count(*) from period),
    'contacts',      (select count(*) from scoped where first_contact_at >= p_from and first_contact_at < p_to),
    'meetings',      (select count(distinct lead_id) from moves where to_stage = 'reuniao'),
    'trials',        (select count(distinct lead_id) from moves where to_stage = 'teste'),
    'won',           (select count(*) from scoped where won_at >= p_from and won_at < p_to),
    'won_mrr',       (select coalesce(sum(mrr), 0) from scoped where won_at >= p_from and won_at < p_to),
    'won_setup',     (select coalesce(sum(setup), 0) from scoped where won_at >= p_from and won_at < p_to),
    'pipeline_mrr',  (select coalesce(sum(mrr), 0) from scoped where stage_id in ('reuniao', 'teste', 'proposta_enviada')),
    'avg_days_to_close', (
      select round(avg(extract(epoch from (won_at - created_at)) / 86400)::numeric, 1)
      from scoped where won_at >= p_from and won_at < p_to
    ),
    'stages', coalesce((
      select jsonb_agg(jsonb_build_object('stage', st.id, 'name', st.name, 'count',
               (select count(*) from scoped s where s.stage_id = st.id)) order by st.position)
      from comercial.pipeline_stages st
    ), '[]'::jsonb),
    'funnel', coalesce((
      select jsonb_agg(jsonb_build_object('stage', st.id, 'name', st.name, 'reached',
               (select count(*) from period p where p.furthest_position >= st.position)) order by st.position)
      from comercial.pipeline_stages st where st.kind <> 'lost'
    ), '[]'::jsonb),
    'by_product', coalesce((
      select jsonb_agg(x order by x->>'leads' desc) from (
        select jsonb_build_object(
          'product', coalesce(s.product_id, 'sem_produto'),
          'leads', count(*),
          'open', count(*) filter (where s.stage_id not in ('ganho', 'perdido')),
          'won', count(*) filter (where s.won_at >= p_from and s.won_at < p_to),
          'won_mrr', coalesce(sum(s.mrr) filter (where s.won_at >= p_from and s.won_at < p_to), 0),
          'pipeline_mrr', coalesce(sum(s.mrr) filter (where s.stage_id in ('reuniao', 'teste', 'proposta_enviada')), 0)
        ) as x
        from scoped s group by coalesce(s.product_id, 'sem_produto')
      ) t
    ), '[]'::jsonb),
    'by_owner', coalesce((
      select jsonb_agg(x order by (x->>'won_mrr')::numeric desc, (x->>'contacts')::int desc) from (
        select jsonb_build_object(
          'owner_id', tm.user_id,
          'name', tm.display_name,
          'leads', (select count(*) from period p where p.owner_id = tm.user_id),
          'contacts', (select count(*) from scoped s where s.owner_id = tm.user_id and s.first_contact_at >= p_from and s.first_contact_at < p_to),
          'meetings', (select count(distinct m.lead_id) from moves m join scoped s on s.id = m.lead_id where s.owner_id = tm.user_id and m.to_stage = 'reuniao'),
          'won', (select count(*) from scoped s where s.owner_id = tm.user_id and s.won_at >= p_from and s.won_at < p_to),
          'won_mrr', (select coalesce(sum(s.mrr), 0) from scoped s where s.owner_id = tm.user_id and s.won_at >= p_from and s.won_at < p_to)
        ) as x
        from comercial.team_members tm
        where p_owner is null or tm.user_id = p_owner
      ) t
    ), '[]'::jsonb),
    'lost_reasons', coalesce((
      select jsonb_agg(jsonb_build_object('reason', reason, 'count', c) order by c desc)
      from (
        select lost_reason as reason, count(*) c from scoped
        where lost_at >= p_from and lost_at < p_to and lost_reason is not null
        group by lost_reason order by c desc limit 6
      ) r
    ), '[]'::jsonb)
  );
$$;
