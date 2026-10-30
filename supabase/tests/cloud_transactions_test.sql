-- LOCAL transactional fixtures only. Never run on a hosted project.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select no_plan();
select ok(not p.prosecdef, p.proname || ' is SECURITY INVOKER')
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname like 'workspace_%';
select ok(p.proconfig @> array['search_path=""'], p.proname || ' has empty search path')
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname like 'workspace_%';
select ok(not has_function_privilege('anon',p.oid,'EXECUTE'), p.proname || ' denies anonymous execution')
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname like 'workspace_%';
select ok(has_function_privilege('authenticated',p.oid,'EXECUTE'), p.proname || ' allows authenticated execution')
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname like 'workspace_%';
insert into auth.users(id,email) values
('44444444-4444-4444-8444-444444444444','cloud-sql-a@example.test'),
('55555555-5555-4555-8555-555555555555','cloud-sql-b@example.test');
set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-8444-444444444444","role":"authenticated"}';
select lives_ok($$select public.workspace_initialize('Saved name')$$,'first login creates profile and settings');
select lives_ok($$select public.workspace_initialize('')$$,'initialization is idempotent');
select is((select display_name from public.profiles),'Saved name','initialization never overwrites an existing name');
select is((select weekly_goal from public.user_settings),15,'empty workspace has goal 15');
select is((select count(*) from public.study_events),0::bigint,'no Demo events uploaded');
select set_config('grindboard.test_version',(select updated_at::text from public.profiles),true);
select lives_ok($$select public.workspace_save_settings(current_setting('grindboard.test_version')::timestamptz,'Workspace name',25)$$,'settings commit under CAS');
select is((select display_name from public.profiles),'Saved name','workspace and profile names are separate');
select ok((select updated_at > current_setting('grindboard.test_version')::timestamptz from public.profiles),'settings advance the account watermark');
select throws_ok($$select public.workspace_save_settings(current_setting('grindboard.test_version')::timestamptz,'Stale',1)$$,'PT409',null,'stale workspace edit is rejected');
select is((select weekly_goal from public.user_settings),25,'stale edit does not overwrite goal');
select set_config('grindboard.test_version',(select updated_at::text from public.profiles),true);
select throws_ok($$select public.workspace_save_task(current_setting('grindboard.test_version')::timestamptz,'atomic','save',
 '{"task":{"id":"atomic","title":"Task","category":"DSA","problemId":"two-sum","url":"","completedOn":"2026-10-30"},
 "event":{"id":"task:another","kind":"solve","date":"2026-10-30","problemId":"two-sum","label":"Task"}}')$$,
 '22023',null,'invalid event scope rolls back task insertion');
select is((select count(*) from public.study_tasks),0::bigint,'no partial task remains');
select is((select updated_at::text from public.profiles),current_setting('grindboard.test_version'),'failed transaction rolls back the watermark');
select throws_ok($$select public.workspace_save_problem(current_setting('grindboard.test_version')::timestamptz,'unknown-problem','bookmark',
 '{"preference":{"attempted":false,"bookmarked":true,"notes":""}}')$$,'23503',null,'unknown problem reference rejected through RPC');
select throws_ok($$select public.workspace_save_note(current_setting('grindboard.test_version')::timestamptz,'44444444-1111-4111-8111-444444444444',
 '{"title":"Forged","markdown":"# Source","createdAt":"2026-10-30T00:00:00Z","originalFilename":null,"user_id":"55555555-5555-4555-8555-555555555555"}',array['two-sum'])$$,
 '22023',null,'RPC does not accept client-supplied note ownership');
set local request.jwt.claims = '{"sub":"55555555-5555-4555-8555-555555555555","role":"authenticated"}';
select lives_ok($$select public.workspace_initialize('B')$$,'B initializes a separate account');
insert into public.custom_problems(id,title,topic,difficulty) values('custom:55555555-1111-4111-8111-555555555555','B question','Arrays','Easy');
set local request.jwt.claims = '{"sub":"44444444-4444-4444-8444-444444444444","role":"authenticated"}';
select set_config('grindboard.test_version',(select updated_at::text from public.profiles),true);
select throws_ok($$select public.workspace_save_note(current_setting('grindboard.test_version')::timestamptz,'44444444-1111-4111-8111-444444444444',
 '{"title":"Rollback","markdown":"# Original","createdAt":"2026-10-30T00:00:00Z","originalFilename":null}',array['custom:55555555-1111-4111-8111-555555555555'])$$,
 '23503',null,'cross-user note association fails in the database');
select is((select count(*) from public.markdown_notes),0::bigint,'failed link does not partially create a document');
select lives_ok($$select public.workspace_save_note(current_setting('grindboard.test_version')::timestamptz,'44444444-1111-4111-8111-444444444444',
 '{"title":"Original","markdown":"# Original\r\n","createdAt":"2026-10-30T00:00:00Z","originalFilename":"source.md"}',array['two-sum','binary-search'])$$,
 'valid document and many-to-many links commit together');
select is((select count(*) from public.note_problem_links),2::bigint,'one document links to multiple curated questions');
select set_config('grindboard.test_version',(select updated_at::text from public.profiles),true);
select set_config('grindboard.note_version',(select updated_at::text from public.markdown_notes),true);
select lives_ok($$select public.workspace_save_note(current_setting('grindboard.test_version')::timestamptz,'44444444-1111-4111-8111-444444444444',
 '{"title":"Original","markdown":"# Original\r\n","createdAt":"2026-10-30T00:00:00Z","originalFilename":"source.md"}',array['two-sum'],current_setting('grindboard.note_version')::timestamptz)$$,
 'link-only edit CAS-updates the document in the same transaction');
select ok((select updated_at > current_setting('grindboard.note_version')::timestamptz from public.markdown_notes),'link-only edit advances note timestamp');
select is((select count(*) from public.markdown_notes),1::bigint,'unlink does not delete the document');
select is((select count(*) from public.note_problem_links),1::bigint,'only the removed association disappears');
select set_config('grindboard.test_version',(select updated_at::text from public.profiles),true);
select throws_ok($$select public.workspace_save_note(current_setting('grindboard.test_version')::timestamptz,'44444444-1111-4111-8111-444444444444',
 '{"title":"Stale","markdown":"# Old","createdAt":"2026-10-30T00:00:00Z","originalFilename":null}',array['two-sum'],current_setting('grindboard.note_version')::timestamptz)$$,
 'PT409',null,'stale document edits cannot overwrite newer links or source');
select throws_ok($$select public.workspace_delete_note(current_setting('grindboard.test_version')::timestamptz,'44444444-1111-4111-8111-444444444444',current_setting('grindboard.note_version')::timestamptz)$$,
 'PT409',null,'stale document deletion is rejected');
set local request.jwt.claims = '{"sub":"55555555-5555-4555-8555-555555555555","role":"authenticated"}';
select is((select count(*) from public.markdown_notes),0::bigint,'B cannot retrieve A document by known ID');
select throws_ok($$select public.workspace_delete_note((select updated_at from public.profiles),'44444444-1111-4111-8111-444444444444',now())$$,
 'PT409',null,'B cannot delete A document through RPC');
select * from finish();
rollback;
