-- Phase 03B only. Additive schema; no auth changes, user backfill, Demo data or sync.
create schema grindboard_private;
revoke all on schema grindboard_private from public, anon, authenticated;
grant usage on schema grindboard_private to authenticated;

-- JavaScript/Zod limits count UTF-16 code units, not PostgreSQL code points.
create function grindboard_private.utf16_length(value text)
returns integer language sql immutable strict parallel safe set search_path = ''
as $$
  select pg_catalog.char_length(value) + pg_catalog.char_length(
    pg_catalog.regexp_replace(value, U&'[^\+010000-\+10FFFF]', '', 'g'));
$$;

create function grindboard_private.has_text(value text)
returns boolean language sql immutable strict parallel safe set search_path = ''
as $$
  select value !~ U&'^[\0009-\000D\0020\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]*$';
$$;

-- Conventional absolute HTTP(S) links only. No credentials, controls or backslashes.
-- This validates structure, not reachability or the correctness of a practice link.
create function grindboard_private.is_practice_url(value text)
returns boolean language plpgsql immutable strict set search_path = ''
as $$
declare parts text[]; authority text; hostname text; port_text text;
begin
  if value = '' then return true; end if;
  if value ~ '[[:space:][:cntrl:]\\]' then return false; end if;
  parts := pg_catalog.regexp_match(value, '^https?://([^/?#]+)([/?#].*)?$', 'i');
  if parts is null then return false; end if;
  authority := parts[1];
  if authority ~ '[@%<>"{}|^`]' then return false; end if;
  if pg_catalog.left(authority, 1) = '[' then
    parts := pg_catalog.regexp_match(authority, '^\[([0-9A-Fa-f:.]+)\](:([0-9]*))?$');
    if parts is null then return false; end if;
    if pg_catalog.family(parts[1]::inet) <> 6 then return false; end if;
    port_text := parts[3];
  else
    parts := pg_catalog.regexp_match(authority, '^([^:\[\]]+)(:([0-9]*))?$');
    if parts is null then return false; end if;
    hostname := parts[1]; port_text := parts[3];
    if hostname ~ '^[0-9.]+$' then perform hostname::inet; end if;
  end if;
  return port_text is null or port_text = '' or
    (pg_catalog.length(port_text) <= 5 and port_text::integer between 0 and 65535);
exception when invalid_text_representation or numeric_value_out_of_range then
  return false;
end;
$$;

create function grindboard_private.touch_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at := greatest(pg_catalog.clock_timestamp()::timestamptz(3),
                            old.updated_at + interval '1 millisecond');
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  display_name text not null default ''
    check (grindboard_private.utf16_length(display_name) <= 80),
  created_at timestamptz(3) not null default now(),
  updated_at timestamptz(3) not null default now(),
  check (isfinite(created_at) and isfinite(updated_at) and updated_at >= created_at)
);

create table public.user_settings (
  user_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
  workspace_display_name text not null default ''
    check (grindboard_private.utf16_length(workspace_display_name) <= 40),
  weekly_goal integer not null default 15 check (weekly_goal between 1 and 100),
  created_at timestamptz(3) not null default now(),
  updated_at timestamptz(3) not null default now(),
  check (isfinite(created_at) and isfinite(updated_at) and updated_at >= created_at)
);

-- ID registry only: metadata remains authoritative in src/data/grindboard-370.json.
create table public.curated_problem_ids (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create table public.custom_problems (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  id text not null check (id ~ '^custom:([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$'),
  title text not null check (grindboard_private.has_text(title) and grindboard_private.utf16_length(title) <= 120),
  topic text not null check (grindboard_private.has_text(topic) and grindboard_private.utf16_length(topic) <= 60),
  difficulty text not null check (difficulty in ('Easy','Medium','Hard')),
  description text not null default '' check (grindboard_private.utf16_length(description) <= 1200),
  url text not null default '' check (grindboard_private.utf16_length(url) <= 2048 and grindboard_private.is_practice_url(url)),
  archived boolean not null default false,
  created_at timestamptz(3) not null default now(),
  updated_at timestamptz(3) not null default now(),
  primary key (user_id, id),
  check (isfinite(created_at) and isfinite(updated_at) and updated_at >= created_at)
);

create table public.problem_preferences (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  problem_id text not null,
  curated_problem_id text generated always as (case when left(problem_id,7) <> 'custom:' then problem_id end) stored,
  custom_problem_id text generated always as (case when left(problem_id,7) = 'custom:' then problem_id end) stored,
  attempted boolean not null default false,
  bookmarked boolean not null default false,
  notes text not null default '' check (grindboard_private.utf16_length(notes) <= 10000),
  updated_at timestamptz(3) not null default now() check (isfinite(updated_at)),
  primary key (user_id, problem_id),
  foreign key (curated_problem_id) references public.curated_problem_ids(id),
  foreign key (user_id, custom_problem_id) references public.custom_problems(user_id,id)
);

create table public.study_tasks (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  id text not null check (grindboard_private.utf16_length(id) between 1 and 150),
  title text not null check (grindboard_private.has_text(title) and grindboard_private.utf16_length(title) <= 120),
  category text not null check (category in ('DSA','Core CS','Aptitude','Communication','General study')),
  problem_id text,
  curated_problem_id text generated always as (case when left(problem_id,7) <> 'custom:' then problem_id end) stored,
  custom_problem_id text generated always as (case when left(problem_id,7) = 'custom:' then problem_id end) stored,
  url text not null default '' check (grindboard_private.utf16_length(url) <= 2048 and grindboard_private.is_practice_url(url)),
  completed_on date check (completed_on between date '0100-01-01' and date '9999-12-31'),
  primary key (user_id,id),
  check (problem_id is null or category = 'DSA'),
  foreign key (curated_problem_id) references public.curated_problem_ids(id),
  foreign key (user_id, custom_problem_id) references public.custom_problems(user_id,id)
);

create table public.study_events (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  id text not null check (grindboard_private.utf16_length(id) between 1 and 250),
  kind text not null check (kind in ('task','solve','revision')),
  date date not null check (date between date '0100-01-01' and date '9999-12-31'),
  problem_id text,
  curated_problem_id text generated always as (case when left(problem_id,7) <> 'custom:' then problem_id end) stored,
  custom_problem_id text generated always as (case when left(problem_id,7) = 'custom:' then problem_id end) stored,
  label text not null check (grindboard_private.utf16_length(label) between 1 and 150),
  primary key (user_id,id),
  check (kind = 'task' or problem_id is not null),
  foreign key (curated_problem_id) references public.curated_problem_ids(id),
  foreign key (user_id, custom_problem_id) references public.custom_problems(user_id,id)
);

create table public.revision_records (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  problem_id text not null,
  curated_problem_id text generated always as (case when left(problem_id,7) <> 'custom:' then problem_id end) stored,
  custom_problem_id text generated always as (case when left(problem_id,7) = 'custom:' then problem_id end) stored,
  last_reviewed_on date check (last_reviewed_on between date '0100-01-01' and date '9999-12-31'),
  next_review_on date not null check (next_review_on between date '0100-01-01' and date '9999-12-31'),
  step integer not null default 0 check (step between 0 and 4),
  primary key (user_id,problem_id),
  check (last_reviewed_on is null or next_review_on > last_reviewed_on),
  foreign key (curated_problem_id) references public.curated_problem_ids(id),
  foreign key (user_id, custom_problem_id) references public.custom_problems(user_id,id)
);

create table public.markdown_notes (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  id uuid not null,
  title text not null check (grindboard_private.has_text(title) and grindboard_private.utf16_length(title) <= 160),
  markdown text not null check (
    octet_length(markdown) <= 524288 and grindboard_private.has_text(markdown)
    and markdown !~ E'[\\x01-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F]'),
  original_filename text check (grindboard_private.utf16_length(original_filename) between 1 and 255),
  created_at timestamptz(3) not null default now(),
  updated_at timestamptz(3) not null default now(),
  primary key (user_id,id),
  check (isfinite(created_at) and isfinite(updated_at) and updated_at >= created_at)
);

create table public.note_problem_links (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  note_id uuid not null,
  problem_id text not null,
  curated_problem_id text generated always as (case when left(problem_id,7) <> 'custom:' then problem_id end) stored,
  custom_problem_id text generated always as (case when left(problem_id,7) = 'custom:' then problem_id end) stored,
  primary key (user_id,note_id,problem_id),
  foreign key (user_id,note_id) references public.markdown_notes(user_id,id) on delete cascade,
  foreign key (curated_problem_id) references public.curated_problem_ids(id),
  foreign key (user_id,custom_problem_id) references public.custom_problems(user_id,id)
);

-- Locks the parent's row so concurrent inserts cannot each take the last slot.
create function grindboard_private.enforce_custom_limit()
returns trigger language plpgsql set search_path = ''
as $$
begin
  perform 1 from public.profiles where id = new.user_id for update;
  if (select count(*) from public.custom_problems where user_id = new.user_id) >= 1000 then
    raise exception using errcode = '23514', message = 'At most 1000 retained personal questions are allowed.';
  end if;
  return new;
end;
$$;
create trigger custom_problem_limit before insert on public.custom_problems
for each row execute function grindboard_private.enforce_custom_limit();

-- Serialize activity writes per owner for deferred solve/revision integrity.
-- No scheduling or derived totals are calculated in the database.
create function grindboard_private.lock_activity_owner()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    perform 1 from public.profiles where id = old.user_id for update;
    return old;
  end if;
  perform 1 from public.profiles where id = new.user_id for update;
  return new;
end;
$$;
create trigger lock_event_owner before insert or update or delete on public.study_events
for each row execute function grindboard_private.lock_activity_owner();
create trigger lock_revision_owner before insert or update or delete on public.revision_records
for each row execute function grindboard_private.lock_activity_owner();

create function grindboard_private.require_solved_revisions()
returns trigger language plpgsql set search_path = ''
as $$
declare owner_id uuid; reference_id text; affected text[];
begin
  owner_id := case when tg_op = 'DELETE' then old.user_id else new.user_id end;
  if tg_op = 'DELETE' then affected := array[old.problem_id];
  elsif tg_op = 'INSERT' then affected := array[new.problem_id];
  else affected := array[old.problem_id,new.problem_id]; end if;
  -- Account-cascade removal is not a dangling personal revision.
  if not exists (select 1 from public.profiles where id = owner_id) then return null; end if;
  for reference_id in
    select r.problem_id from public.revision_records r
    where r.user_id = owner_id and r.problem_id = any(affected) and not exists (
      select 1 from public.study_events e
      where e.user_id = r.user_id and e.problem_id = r.problem_id and e.kind = 'solve')
  loop
    raise exception using errcode = '23514', message = 'Revision requires a retained solve event.';
  end loop;
  return null;
end;
$$;
create constraint trigger revision_requires_solve after insert or update on public.revision_records
deferrable initially deferred for each row execute function grindboard_private.require_solved_revisions();
create constraint trigger retain_revision_solve after delete or update on public.study_events
deferrable initially deferred for each row execute function grindboard_private.require_solved_revisions();

create trigger profiles_updated before update on public.profiles
for each row execute function grindboard_private.touch_updated_at();
create trigger settings_updated before update on public.user_settings
for each row execute function grindboard_private.touch_updated_at();
create trigger custom_updated before update on public.custom_problems
for each row execute function grindboard_private.touch_updated_at();
create trigger preferences_updated before update on public.problem_preferences
for each row execute function grindboard_private.touch_updated_at();
create trigger notes_updated before update on public.markdown_notes
for each row execute function grindboard_private.touch_updated_at();

create index custom_problems_active on public.custom_problems(user_id,archived,created_at,id);
create index preferences_bookmarked on public.problem_preferences(user_id,problem_id) where bookmarked;
create index study_events_dates on public.study_events(user_id,date,id);
create index study_events_problem on public.study_events(user_id,problem_id,kind,date);
create index study_tasks_completion on public.study_tasks(user_id,completed_on,id);
create index study_tasks_problem on public.study_tasks(user_id,problem_id);
create index revisions_due on public.revision_records(user_id,next_review_on,problem_id);
create index notes_updated on public.markdown_notes(user_id,updated_at desc,id);
create index links_by_problem on public.note_problem_links(user_id,problem_id,note_id);
-- Cover both sides of the generated-column FKs for parent checks/deletion plans.
create index preferences_custom_fk on public.problem_preferences(user_id,custom_problem_id);
create index tasks_custom_fk on public.study_tasks(user_id,custom_problem_id);
create index events_custom_fk on public.study_events(user_id,custom_problem_id);
create index revisions_custom_fk on public.revision_records(user_id,custom_problem_id);
create index links_custom_fk on public.note_problem_links(user_id,custom_problem_id);
create index preferences_curated_fk on public.problem_preferences(curated_problem_id);
create index tasks_curated_fk on public.study_tasks(curated_problem_id);
create index events_curated_fk on public.study_events(curated_problem_id);
create index revisions_curated_fk on public.revision_records(curated_problem_id);
create index links_curated_fk on public.note_problem_links(curated_problem_id);

-- Explicit permissions independent of hosted-project default grants.
revoke all on public.profiles,public.user_settings,public.curated_problem_ids,public.custom_problems,
  public.problem_preferences,public.study_tasks,public.study_events,public.revision_records,
  public.markdown_notes,public.note_problem_links from public, anon, authenticated;
-- Do not change other tables, managed schemas or default privileges globally.
grant select,insert on public.profiles,public.user_settings,public.custom_problems to authenticated;
grant update(display_name) on public.profiles to authenticated;
grant update(workspace_display_name,weekly_goal) on public.user_settings to authenticated;
grant update(title,topic,difficulty,description,url,archived) on public.custom_problems to authenticated;
grant select on public.curated_problem_ids to authenticated;
grant select,insert,delete on public.problem_preferences,public.study_tasks,public.study_events,
  public.revision_records,public.markdown_notes,public.note_problem_links to authenticated;
grant update(attempted,bookmarked,notes) on public.problem_preferences to authenticated;
grant update(title,category,problem_id,url,completed_on) on public.study_tasks to authenticated;
grant update(kind,date,problem_id,label) on public.study_events to authenticated;
grant update(last_reviewed_on,next_review_on,step) on public.revision_records to authenticated;
grant update(title,markdown,original_filename) on public.markdown_notes to authenticated;
-- Links change by delete + insert, never by reassigning note/owner identity.

revoke all on all functions in schema grindboard_private from public,anon,authenticated;
grant execute on all functions in schema grindboard_private to authenticated;

do $$
declare table_name text; owner_column text;
begin
  foreach table_name in array array['profiles','user_settings','custom_problems','problem_preferences',
    'study_tasks','study_events','revision_records','markdown_notes','note_problem_links']
  loop
    owner_column := case when table_name = 'profiles' then 'id' else 'user_id' end;
    execute format('alter table public.%I enable row level security',table_name);
    execute format('create policy own_select on public.%I for select to authenticated using ((select auth.uid()) = %I)',table_name,owner_column);
    execute format('create policy own_insert on public.%I for insert to authenticated with check ((select auth.uid()) = %I)',table_name,owner_column);
    if table_name <> 'note_problem_links' then
      execute format('create policy own_update on public.%I for update to authenticated using ((select auth.uid()) = %I) with check ((select auth.uid()) = %I)',table_name,owner_column,owner_column);
    end if;
    if table_name not in ('profiles','user_settings','custom_problems') then
      execute format('create policy own_delete on public.%I for delete to authenticated using ((select auth.uid()) = %I)',table_name,owner_column);
    end if;
  end loop;
end;
$$;
alter table public.curated_problem_ids enable row level security;
create policy curated_read on public.curated_problem_ids for select to authenticated using (true);
