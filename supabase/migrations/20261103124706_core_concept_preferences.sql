-- Phase 05B Lite: two additive relations, no existing data/configuration changes.
-- ID-only registry. Never delete retired IDs; publication remains repository-owned.
create table public.core_study_item_ids (
  id text primary key check (id ~ '^core:(os|dbms|cn|oop|sql):[a-z0-9]+(-[a-z0-9]+)*$')
);

-- Checked against published curriculum by node scripts/core-catalog.mjs.
-- ON CONFLICT preserves retained references and makes seeding idempotent.
insert into public.core_study_item_ids(id) values
  ('core:cn:dns-resolution'),
  ('core:cn:http-retries'),
  ('core:cn:https-request'),
  ('core:cn:tcp-framing'),
  ('core:cn:tcp-udp'),
  ('core:dbms:index-selection'),
  ('core:dbms:join-semantics'),
  ('core:dbms:keys-constraints'),
  ('core:dbms:normalization'),
  ('core:dbms:transactions-isolation'),
  ('core:oop:composition-inheritance'),
  ('core:oop:composition-injection'),
  ('core:oop:encapsulation-abstraction'),
  ('core:oop:overriding-overloading'),
  ('core:oop:runtime-polymorphism'),
  ('core:os:context-switching'),
  ('core:os:deadlock-starvation'),
  ('core:os:process-thread'),
  ('core:os:race-conditions'),
  ('core:os:virtual-memory'),
  ('core:sql:exists-not-exists'),
  ('core:sql:group-by-having'),
  ('core:sql:left-join-counts'),
  ('core:sql:null-comparisons'),
  ('core:sql:salary-ranking')
on conflict (id) do nothing;

create table public.core_item_preferences (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  core_item_id text not null references public.core_study_item_ids(id),
  bookmarked boolean not null default false,
  needs_practice boolean not null default false,
  updated_at timestamptz(3) not null default now() check (isfinite(updated_at)),
  primary key (user_id,core_item_id)
);

-- Reuse the existing account lock/watermark protocol for RPC AND direct DML.
-- No derived statistics or activity are written by these triggers.
create trigger a_workspace_changed before insert or update or delete on public.core_item_preferences
for each row execute function grindboard_private.mark_workspace_changed();
create trigger core_preferences_updated before update on public.core_item_preferences
for each row execute function grindboard_private.touch_updated_at();
-- Owner-first primary key serves account collections. Cover the registry FK too.
create index core_preferences_registry_fk on public.core_item_preferences(core_item_id);

alter table public.core_study_item_ids enable row level security;
alter table public.core_item_preferences enable row level security;
revoke all on public.core_study_item_ids,public.core_item_preferences from public,anon,authenticated;
grant select on public.core_study_item_ids to authenticated;
grant select,delete on public.core_item_preferences to authenticated;
grant insert(user_id,core_item_id,bookmarked,needs_practice) on public.core_item_preferences to authenticated;
grant update(bookmarked,needs_practice) on public.core_item_preferences to authenticated;
create policy core_registry_read on public.core_study_item_ids for select to authenticated using (true);
create policy own_select on public.core_item_preferences for select to authenticated
using ((select auth.uid()) = user_id);
create policy own_insert on public.core_item_preferences for insert to authenticated
with check ((select auth.uid()) = user_id);
create policy own_update on public.core_item_preferences for update to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_delete on public.core_item_preferences for delete to authenticated
using ((select auth.uid()) = user_id);

create function public.workspace_save_core_preference(
  p_expected_version timestamptz, p_core_item_id text,
  p_bookmarked boolean, p_needs_practice boolean
) returns jsonb language plpgsql security invoker set search_path = ''
as $$
declare owner_id uuid := grindboard_private.lock_workspace(p_expected_version);
begin
  if p_bookmarked is null or p_needs_practice is null then
    raise exception using errcode = '22023', message = 'Both Core preference flags are required.';
  end if;
  insert into public.core_item_preferences(user_id,core_item_id,bookmarked,needs_practice)
  values (owner_id,p_core_item_id,p_bookmarked,p_needs_practice)
  on conflict (user_id,core_item_id) do update
    set bookmarked = excluded.bookmarked, needs_practice = excluded.needs_practice;
  return jsonb_build_object('version',(select updated_at from public.profiles where id = owner_id));
end;
$$;
revoke all on function public.workspace_save_core_preference(timestamptz,text,boolean,boolean)
from public,anon,authenticated;
grant execute on function public.workspace_save_core_preference(timestamptz,text,boolean,boolean)
to authenticated;
notify pgrst, 'reload schema';
