-- Permissões e RLS do schema comercial
--   anon: nada.
--   authenticated: só membros de comercial.team_members leem e editam.
--   Catálogo (produtos, planos) e configuração: escrita só para admin.

revoke all on schema comercial from public, anon;
grant usage on schema comercial to authenticated, service_role;

revoke all on all tables    in schema comercial from public, anon, authenticated;
revoke all on all sequences in schema comercial from public, anon, authenticated;
revoke all on all functions in schema comercial from public, anon, authenticated;

grant all on all tables    in schema comercial to service_role;
grant all on all sequences in schema comercial to service_role;
grant execute on all functions in schema comercial to service_role;

grant select, insert, update, delete on comercial.leads, comercial.interactions, comercial.message_templates to authenticated;
grant select, insert, update, delete on comercial.products, comercial.plans to authenticated;
grant select, update on comercial.settings to authenticated;
grant select on comercial.pipeline_stages, comercial.stage_history, comercial.team_members to authenticated;
grant execute on function comercial.is_member(), comercial.is_admin() to authenticated;
grant execute on function comercial.close_deal(uuid, uuid, numeric, numeric, boolean) to authenticated;
grant execute on function comercial.dashboard_metrics(timestamptz, timestamptz, uuid) to authenticated;

alter default privileges in schema comercial revoke all on tables from public, anon;
alter default privileges in schema comercial revoke execute on functions from public, anon;

alter table comercial.team_members      enable row level security;
alter table comercial.settings          enable row level security;
alter table comercial.products          enable row level security;
alter table comercial.plans             enable row level security;
alter table comercial.pipeline_stages   enable row level security;
alter table comercial.leads             enable row level security;
alter table comercial.interactions      enable row level security;
alter table comercial.stage_history     enable row level security;
alter table comercial.message_templates enable row level security;

-- Membros veem a equipe (para nomes de responsável e ranking)
create policy team_members_read on comercial.team_members
  for select to authenticated using ((select comercial.is_member()));

create policy settings_read on comercial.settings
  for select to authenticated using ((select comercial.is_member()));
create policy settings_admin_update on comercial.settings
  for update to authenticated using ((select comercial.is_admin())) with check ((select comercial.is_admin()));

create policy products_read on comercial.products
  for select to authenticated using ((select comercial.is_member()));
create policy products_admin_write on comercial.products
  for all to authenticated using ((select comercial.is_admin())) with check ((select comercial.is_admin()));

create policy plans_read on comercial.plans
  for select to authenticated using ((select comercial.is_member()));
create policy plans_admin_write on comercial.plans
  for all to authenticated using ((select comercial.is_admin())) with check ((select comercial.is_admin()));

create policy pipeline_stages_read on comercial.pipeline_stages
  for select to authenticated using ((select comercial.is_member()));

create policy leads_all on comercial.leads
  for all to authenticated
  using ((select comercial.is_member())) with check ((select comercial.is_member()));

create policy interactions_all on comercial.interactions
  for all to authenticated
  using ((select comercial.is_member())) with check ((select comercial.is_member()));

create policy stage_history_read on comercial.stage_history
  for select to authenticated using ((select comercial.is_member()));

create policy message_templates_all on comercial.message_templates
  for all to authenticated
  using ((select comercial.is_member())) with check ((select comercial.is_member()));
