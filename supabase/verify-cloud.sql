-- READ ONLY. No private record contents, JWTs or credentials are selected.
select jsonb_build_object(
 'application_tables',(select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace
   where n.nspname='public' and c.relkind='r' and c.relname = any(array['profiles','user_settings','curated_problem_ids','custom_problems','problem_preferences','study_tasks','study_events','revision_records','markdown_notes','note_problem_links'])),
 'rls_tables',(select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace
   where n.nspname='public' and c.relkind='r' and c.relrowsecurity and c.relname = any(array['profiles','user_settings','curated_problem_ids','custom_problems','problem_preferences','study_tasks','study_events','revision_records','markdown_notes','note_problem_links'])),
 'curated_ids',(select count(*) from public.curated_problem_ids),
 'rpcs',(select jsonb_agg(t order by proname) from (
   select p.proname,p.prosecdef,p.proconfig,
    has_function_privilege('anon',p.oid,'EXECUTE') as anon_execute,
    has_function_privilege('authenticated',p.oid,'EXECUTE') as authenticated_execute
   from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'
   and p.proname = any(array['workspace_initialize','workspace_save_settings','workspace_save_problem','workspace_save_task','workspace_complete_review','workspace_save_note','workspace_delete_note'])) t),
 'watermark_triggers',(select count(*) from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace
   where n.nspname='public' and t.tgname='a_workspace_changed' and t.tgenabled='O'),
 'private_helpers',(select jsonb_agg(p.proname order by p.proname) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='grindboard_private')
) as cloud_verification;
