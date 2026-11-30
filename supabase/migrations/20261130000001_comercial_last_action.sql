-- "Já teve alguma ação?" — base do filtro Com ação / Sem ação da tela Leads.
--
-- Conta como ação: mensagem, ligação, nota escrita depois do cadastro, próxima ação
-- concluída ou mudança de etapa. NÃO conta: a nota escrita junto com o cadastro
-- (inclui a "Encontrado no Google Maps…" das importações antigas) e registros do sistema.

alter table comercial.leads add column last_action_at timestamptz;

create index leads_last_action_idx on comercial.leads (last_action_at desc nulls last);

-- Interação humana marca o primeiro contato e a última ação
create or replace function comercial.interactions_after_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.type <> 'sistema' then
    update comercial.leads l
       set first_contact_at = coalesce(l.first_contact_at, new.occurred_at),
           last_action_at   = greatest(l.last_action_at, new.occurred_at)
     where l.id = new.lead_id
       and not (new.type = 'nota' and new.occurred_at < l.created_at + interval '2 minutes');
  end if;
  return null;
end;
$$;

-- Mudança de etapa também é ação
create or replace function comercial.leads_touch_last_action()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.stage_id is distinct from old.stage_id then
    new.last_action_at := now();
  end if;
  return new;
end;
$$;

create trigger leads_touch_last_action
  before update on comercial.leads
  for each row execute function comercial.leads_touch_last_action();

-- Recalcula os dados existentes com a regra nova
with acoes as (
  select i.lead_id, min(i.occurred_at) as primeira, max(i.occurred_at) as ultima
    from comercial.interactions i
    join comercial.leads l on l.id = i.lead_id
   where i.type <> 'sistema'
     and not (i.type = 'nota' and i.occurred_at < l.created_at + interval '2 minutes')
   group by i.lead_id
)
update comercial.leads l
   set last_action_at   = greatest(a.ultima, case when l.stage_id <> 'novo' then l.stage_changed_at end),
       first_contact_at = case
                            when l.stage_id <> 'novo' then coalesce(least(l.first_contact_at, a.primeira), l.first_contact_at, a.primeira)
                            else a.primeira
                          end
  from (select id from comercial.leads) ids
  left join acoes a on a.lead_id = ids.id
 where l.id = ids.id;
