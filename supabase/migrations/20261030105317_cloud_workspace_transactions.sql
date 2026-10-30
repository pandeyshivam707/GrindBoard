-- Phase 03C. Additive, invoker-only transactions. No Auth/config/data rewrites.
-- profiles.updated_at is an account change watermark, NOT a progress counter.
-- Even direct RLS-protected table writes invalidate paginated readers and stale
-- mutations. Lock the profile before child writes, in READ COMMITTED only.
create function grindboard_private.mark_workspace_changed()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare owner_id uuid;
begin
  if current_setting('transaction_isolation') <> 'read committed' then
    raise exception using errcode = '25001', message = 'Workspace writes require READ COMMITTED.';
  end if;
  owner_id := case when tg_op = 'DELETE' then old.user_id else new.user_id end;
  update public.profiles set display_name = display_name where id = owner_id;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
do $$ declare name text; begin
  foreach name in array array['user_settings','custom_problems','problem_preferences',
    'study_tasks','study_events','revision_records','markdown_notes','note_problem_links'] loop
    execute format('create trigger a_workspace_changed before insert or update or delete on public.%I for each row execute function grindboard_private.mark_workspace_changed()', name);
  end loop;
end $$;

create function grindboard_private.lock_workspace(expected timestamptz)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare owner_id uuid := auth.uid(); actual timestamptz;
begin
  if owner_id is null then
    raise exception using errcode = 'PT401', message = 'Sign in again before saving.';
  end if;
  if current_setting('transaction_isolation') <> 'read committed' then
    raise exception using errcode = '25001', message = 'Workspace writes require READ COMMITTED.';
  end if;
  select updated_at into actual from public.profiles where id = owner_id for update;
  if expected is null or actual is distinct from expected then
    raise exception using errcode = 'PT409', message = 'Workspace changed. Refresh and review before retrying.';
  end if;
  return owner_id;
end;
$$;

create function grindboard_private.check_keys(value jsonb, allowed text[])
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if jsonb_typeof(value) is distinct from 'object' or exists (
    select 1 from jsonb_object_keys(value) as k where not (k = any(allowed))
  ) then raise exception using errcode = '22023', message = 'Invalid mutation fields.'; end if;
end;
$$;

-- Only the caller's explicitly scoped affected problems; no scheduling in SQL.
create function grindboard_private.apply_revision_changes(owner_id uuid, allowed text[], records jsonb, removed jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare item jsonb; problem text;
begin
  if owner_id is distinct from auth.uid() or jsonb_typeof(records) <> 'array'
    or jsonb_typeof(removed) <> 'array' or jsonb_array_length(records) > 2
    or jsonb_array_length(removed) > 2 then
    raise exception using errcode = '22023', message = 'Invalid revision scope.';
  end if;
  for problem in select jsonb_array_elements_text(removed) loop
    if not coalesce(problem = any(allowed), false) then
      raise exception using errcode = '22023', message = 'Invalid revision scope.';
    end if;
    delete from public.revision_records where user_id = owner_id and problem_id = problem;
  end loop;
  for item in select jsonb_array_elements(records) loop
    perform grindboard_private.check_keys(item, array['problemId','lastReviewedOn','nextReviewOn','step']);
    if not coalesce(item->>'problemId' = any(allowed), false) then
      raise exception using errcode = '22023', message = 'Invalid revision scope.';
    end if;
    insert into public.revision_records(user_id,problem_id,last_reviewed_on,next_review_on,step)
    values(owner_id,item->>'problemId',(item->>'lastReviewedOn')::date,(item->>'nextReviewOn')::date,(item->>'step')::integer)
    on conflict(user_id,problem_id) do update set last_reviewed_on = excluded.last_reviewed_on,
      next_review_on = excluded.next_review_on, step = excluded.step;
  end loop;
end;
$$;

create function public.workspace_initialize(p_display_name text)
returns void language plpgsql security invoker set search_path = '' as $$
declare owner_id uuid := auth.uid();
begin
  if owner_id is null then raise exception using errcode = 'PT401', message = 'Sign in again.'; end if;
  -- DO NOTHING is important: repeated login must not erase an existing name.
  insert into public.profiles(id,display_name) values(owner_id,p_display_name) on conflict(id) do nothing;
  perform 1 from public.profiles where id = owner_id for update;
  if not exists(select 1 from public.user_settings where user_id = owner_id) then
    insert into public.user_settings(user_id) values(owner_id);
  end if;
end;
$$;

create function public.workspace_save_settings(p_expected_version timestamptz, p_display_name text, p_weekly_goal integer)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare owner_id uuid := grindboard_private.lock_workspace(p_expected_version);
begin
  update public.user_settings set workspace_display_name = p_display_name, weekly_goal = p_weekly_goal where user_id = owner_id;
  if not found then raise exception using errcode = 'PT409', message = 'Workspace settings are missing. Refresh.'; end if;
  return (select jsonb_build_object('version',updated_at) from public.profiles where id = owner_id);
end;
$$;

-- One problem, not arbitrary workspace replacement. The reducer supplies the
-- transition; this function enforces its scope and commits related rows together.
create function public.workspace_save_problem(p_expected_version timestamptz, p_problem_id text, p_operation text,
  p_change jsonb, p_expected_custom_at timestamptz default null)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare owner_id uuid := grindboard_private.lock_workspace(p_expected_version);
  item jsonb; old_custom public.custom_problems; custom_at timestamptz; task_id text;
begin
  if p_operation not in ('status','bookmark','note','custom','archive') then
    raise exception using errcode = '22023', message = 'Invalid problem operation.';
  end if;
  perform grindboard_private.check_keys(p_change, array['custom','preference','event','retractSolves','clearTaskIds','revisions','removedRevisions']);
  item := p_change->'custom';
  if item is not null then
    if p_operation not in ('custom','archive') then raise exception using errcode = '22023', message = 'Invalid custom operation.'; end if;
    perform grindboard_private.check_keys(item, array['title','topic','difficulty','description','url','archived','createdAt']);
    select * into old_custom from public.custom_problems where user_id = owner_id and id = p_problem_id;
    if found then
      if p_expected_custom_at is distinct from old_custom.updated_at
        or (item->>'createdAt')::timestamptz is distinct from old_custom.created_at then
        raise exception using errcode = 'PT409', message = 'Question changed. Keep your draft and reopen it.';
      end if;
      if p_operation = 'archive' then
        update public.custom_problems set archived = (item->>'archived')::boolean where user_id = owner_id and id = p_problem_id returning updated_at into custom_at;
      else
        update public.custom_problems set title = item->>'title', topic = item->>'topic', difficulty = item->>'difficulty',
          description = item->>'description', url = item->>'url' where user_id = owner_id and id = p_problem_id returning updated_at into custom_at;
      end if;
    else
      if p_expected_custom_at is not null or p_operation <> 'custom' or (item->>'archived')::boolean is distinct from false then
        raise exception using errcode = 'PT409', message = 'Question changed or was removed.';
      end if;
      insert into public.custom_problems(user_id,id,title,topic,difficulty,description,url,archived,created_at,updated_at)
      values(owner_id,p_problem_id,item->>'title',item->>'topic',item->>'difficulty',item->>'description',item->>'url',false,
        (item->>'createdAt')::timestamptz,greatest(clock_timestamp(),(item->>'createdAt')::timestamptz)) returning updated_at into custom_at;
    end if;
  end if;
  if not exists(select 1 from public.curated_problem_ids where id = p_problem_id) and
     not exists(select 1 from public.custom_problems where user_id = owner_id and id = p_problem_id) then
    raise exception using errcode = '23503', message = 'Question unavailable in this account.';
  end if;
  if p_operation in ('bookmark','note','archive') and
    (p_change ? 'event' or p_change ? 'retractSolves' or p_change ? 'clearTaskIds'
     or p_change ? 'revisions' or p_change ? 'removedRevisions') then
    raise exception using errcode = '22023', message = 'Invalid progress operation.';
  end if;
  item := p_change->'preference';
  if item is not null then
    perform grindboard_private.check_keys(item, array['attempted','bookmarked','notes']);
    insert into public.problem_preferences(user_id,problem_id,attempted,bookmarked,notes)
    values(owner_id,p_problem_id,(item->>'attempted')::boolean,(item->>'bookmarked')::boolean,item->>'notes')
    on conflict(user_id,problem_id) do update set attempted = excluded.attempted, bookmarked = excluded.bookmarked, notes = excluded.notes;
  end if;
  perform grindboard_private.apply_revision_changes(owner_id,array[p_problem_id],
    coalesce(p_change->'revisions','[]'),coalesce(p_change->'removedRevisions','[]'));
  if coalesce((p_change->>'retractSolves')::boolean,false) then
    delete from public.study_events where user_id = owner_id and problem_id = p_problem_id and kind = 'solve';
  end if;
  for task_id in select jsonb_array_elements_text(coalesce(p_change->'clearTaskIds','[]')) loop
    update public.study_tasks set completed_on = null where user_id = owner_id and id = task_id and problem_id = p_problem_id and category = 'DSA';
    if not found then raise exception using errcode = '22023', message = 'Invalid task scope.'; end if;
  end loop;
  item := p_change->'event';
  if item is not null then
    perform grindboard_private.check_keys(item,array['id','kind','date','problemId','label']);
    if item->>'id' is distinct from 'problem:' || p_problem_id or item->>'kind' is distinct from 'solve'
      or item->>'problemId' is distinct from p_problem_id then
      raise exception using errcode = '22023', message = 'Invalid solve event scope.';
    end if;
    insert into public.study_events(user_id,id,kind,date,problem_id,label)
    values(owner_id,item->>'id','solve',(item->>'date')::date,p_problem_id,item->>'label');
  end if;
  return (select jsonb_build_object('version',updated_at,'customUpdatedAt',custom_at) from public.profiles where id = owner_id);
end;
$$;

create function public.workspace_save_task(p_expected_version timestamptz, p_task_id text, p_operation text, p_change jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare owner_id uuid := grindboard_private.lock_workspace(p_expected_version);
  old_task public.study_tasks; item jsonb; event_item jsonb; allowed text[]; task_problem text;
begin
  if p_operation not in ('save','toggle','delete') then raise exception using errcode = '22023', message = 'Invalid task operation.'; end if;
  perform grindboard_private.check_keys(p_change,array['task','event','removeEvent','revisions','removedRevisions']);
  select * into old_task from public.study_tasks where user_id = owner_id and id = p_task_id;
  item := p_change->'task';
  if p_operation = 'delete' then
    if item is not null or p_change ? 'event' or p_change ? 'removeEvent' or p_change ? 'revisions' or p_change ? 'removedRevisions' then
      raise exception using errcode = '22023', message = 'Deleting a task must preserve recorded history.';
    end if;
    delete from public.study_tasks where user_id = owner_id and id = p_task_id;
  else
    if p_operation = 'toggle' and old_task.id is null then raise exception using errcode = 'PT409', message = 'Task changed or was removed.'; end if;
    perform grindboard_private.check_keys(item,array['id','title','category','problemId','url','completedOn']);
    if item->>'id' is distinct from p_task_id then raise exception using errcode = '22023', message = 'Invalid task scope.'; end if;
    task_problem := item->>'problemId';
    allowed := array[old_task.problem_id,task_problem];
    insert into public.study_tasks(user_id,id,title,category,problem_id,url,completed_on)
    values(owner_id,p_task_id,item->>'title',item->>'category',task_problem,item->>'url',(item->>'completedOn')::date)
    on conflict(user_id,id) do update set title = excluded.title,category = excluded.category,
      problem_id = excluded.problem_id,url = excluded.url,completed_on = excluded.completed_on;
    perform grindboard_private.apply_revision_changes(owner_id,allowed,
      coalesce(p_change->'revisions','[]'),coalesce(p_change->'removedRevisions','[]'));
    if coalesce((p_change->>'removeEvent')::boolean,false) then
      delete from public.study_events where user_id = owner_id and id = 'task:' || p_task_id;
    end if;
    event_item := p_change->'event';
    if event_item is not null then
      perform grindboard_private.check_keys(event_item,array['id','kind','date','problemId','label']);
      if event_item->>'id' is distinct from 'task:' || p_task_id
        or event_item->>'problemId' is distinct from task_problem
        or event_item->>'kind' is distinct from (case when task_problem is null then 'task' else 'solve' end)
        or event_item->>'date' is distinct from item->>'completedOn' then
        raise exception using errcode = '22023', message = 'Invalid task event scope.';
      end if;
      insert into public.study_events(user_id,id,kind,date,problem_id,label)
      values(owner_id,event_item->>'id',event_item->>'kind',(event_item->>'date')::date,task_problem,event_item->>'label')
      on conflict(user_id,id) do update set kind = excluded.kind,date = excluded.date,problem_id = excluded.problem_id,label = excluded.label;
    end if;
  end if;
  return (select jsonb_build_object('version',updated_at) from public.profiles where id = owner_id);
end;
$$;

create function public.workspace_complete_review(p_expected_version timestamptz, p_problem_id text, p_event jsonb, p_revision jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare owner_id uuid := grindboard_private.lock_workspace(p_expected_version); old_review public.revision_records;
begin
  perform grindboard_private.check_keys(p_event,array['id','kind','date','problemId','label']);
  select * into old_review from public.revision_records where user_id = owner_id and problem_id = p_problem_id;
  if old_review.problem_id is null or old_review.next_review_on > (p_event->>'date')::date
    or old_review.last_reviewed_on = (p_event->>'date')::date then
    raise exception using errcode = 'PT409', message = 'Review is no longer due. Refresh.';
  end if;
  if p_event->>'id' is distinct from 'revision:' || p_problem_id || ':' || (p_event->>'date')
    or p_event->>'kind' is distinct from 'revision' or p_event->>'problemId' is distinct from p_problem_id
    or p_revision->>'lastReviewedOn' is distinct from p_event->>'date' then
    raise exception using errcode = '22023', message = 'Invalid review scope.';
  end if;
  perform grindboard_private.apply_revision_changes(owner_id,array[p_problem_id],jsonb_build_array(p_revision),'[]');
  insert into public.study_events(user_id,id,kind,date,problem_id,label)
  values(owner_id,p_event->>'id','revision',(p_event->>'date')::date,p_problem_id,p_event->>'label');
  return (select jsonb_build_object('version',updated_at) from public.profiles where id = owner_id);
end;
$$;

create function public.workspace_save_note(p_expected_version timestamptz, p_note_id uuid, p_note jsonb, p_links text[], p_expected_updated_at timestamptz default null)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare owner_id uuid := grindboard_private.lock_workspace(p_expected_version); old_note public.markdown_notes; saved public.markdown_notes;
begin
  perform grindboard_private.check_keys(p_note,array['title','markdown','originalFilename','createdAt']);
  if p_links is null or cardinality(p_links) > 1370 then raise exception using errcode = '22023', message = 'Invalid note links.'; end if;
  select * into old_note from public.markdown_notes where user_id = owner_id and id = p_note_id;
  if found then
    if p_expected_updated_at is null or p_expected_updated_at is distinct from old_note.updated_at
      or (p_note->>'createdAt')::timestamptz is distinct from old_note.created_at then
      raise exception using errcode = 'PT409', message = 'Note changed. Keep your draft and review the latest version.';
    end if;
    update public.markdown_notes set title = p_note->>'title',markdown = p_note->>'markdown',original_filename = p_note->>'originalFilename'
      where user_id = owner_id and id = p_note_id returning * into saved;
  else
    if p_expected_updated_at is not null then raise exception using errcode = 'PT409', message = 'Note was removed. Keep your draft.'; end if;
    insert into public.markdown_notes(user_id,id,title,markdown,original_filename,created_at,updated_at)
    values(owner_id,p_note_id,p_note->>'title',p_note->>'markdown',p_note->>'originalFilename',
      (p_note->>'createdAt')::timestamptz,greatest(clock_timestamp(),(p_note->>'createdAt')::timestamptz)) returning * into saved;
  end if;
  delete from public.note_problem_links where user_id = owner_id and note_id = p_note_id;
  insert into public.note_problem_links(user_id,note_id,problem_id) select owner_id,p_note_id,unnest(p_links);
  -- Unknown/cross-account links fail their FKs: the entire document write rolls back.
  return (select jsonb_build_object('version',updated_at,'note',to_jsonb(saved)) from public.profiles where id = owner_id);
end;
$$;

create function public.workspace_delete_note(p_expected_version timestamptz, p_note_id uuid, p_expected_updated_at timestamptz)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare owner_id uuid := grindboard_private.lock_workspace(p_expected_version);
begin
  delete from public.markdown_notes where user_id = owner_id and id = p_note_id and updated_at = p_expected_updated_at;
  if not found then raise exception using errcode = 'PT409', message = 'Note changed or was removed. Refresh before deleting.'; end if;
  return (select jsonb_build_object('version',updated_at) from public.profiles where id = owner_id);
end;
$$;

-- Revoke only new functions; never change unrelated platform permissions.
do $$ declare f record; begin
  for f in select p.oid::regprocedure as signature from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where (n.nspname = 'public' and p.proname = any(array['workspace_initialize','workspace_save_settings',
      'workspace_save_problem','workspace_save_task','workspace_complete_review','workspace_save_note','workspace_delete_note']))
      or (n.nspname = 'grindboard_private' and p.proname = any(array['mark_workspace_changed','lock_workspace','check_keys','apply_revision_changes'])) loop
    execute format('revoke all on function %s from public,anon,authenticated', f.signature);
    execute format('grant execute on function %s to authenticated', f.signature);
  end loop;
end $$;
notify pgrst, 'reload schema';
