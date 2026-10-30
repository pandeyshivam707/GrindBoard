begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, pg_catalog;
select no_plan();

select has_table('public',name,name || ' table') from unnest(array[
  'profiles','user_settings','curated_problem_ids','custom_problems','problem_preferences',
  'study_tasks','study_events','revision_records','markdown_notes','note_problem_links']) as name;
select ok(c.relrowsecurity, c.relname || ' RLS enabled') from pg_class c
join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r';
select ok(not has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE'),c.relname || ' no anon grants')
from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r';
select ok(not has_table_privilege('authenticated',c.oid,'TRUNCATE'),c.relname || ' no client truncate')
from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r';
select ok(qual is not null and with_check is not null,tablename || ' UPDATE has USING and WITH CHECK')
from pg_policies where schemaname='public' and cmd='UPDATE';
select is((select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='grindboard_private' and p.prosecdef),0::bigint,'no security-definer helpers');
select ok(proconfig @> array['search_path=""'],proname || ' fixes search_path')
from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='grindboard_private';
select col_type_is('public','custom_problems','id','text','custom ID remains text');
select col_type_is('public','study_tasks','id','text','task IDs need not be UUIDs');
select col_type_is('public','study_events','id','text','event IDs preserve prefixes');
select col_type_is('public','markdown_notes','id','uuid','document IDs are UUIDs');
select col_type_is('public','study_events','date','date','study dates are calendar dates');
select col_type_is('public','study_tasks','completed_on','date','task dates do not shift time zones');
select col_type_is('public','revision_records','next_review_on','date','review dates are calendar dates');
select is((select count(*) from information_schema.columns where table_schema='public'
  and column_name in ('solved','total_solved','streak','completion_percentage','heatmap_totals')),0::bigint,'no competing derived statistics');

-- Test users only, inside this rolled-back LOCAL test transaction.
insert into auth.users(id,email) values
 ('11111111-1111-4111-8111-111111111111','database-a@example.test'),
 ('22222222-2222-4222-8222-222222222222','database-b@example.test'),
 ('33333333-3333-4333-8333-333333333333','database-quota@example.test');
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}';
select lives_ok($$insert into public.profiles(display_name) values ('A')$$,'Phase 03A user can lazily initialize own profile');
select lives_ok($$insert into public.user_settings default values$$,'personal settings default correctly');
select is((select weekly_goal from public.user_settings),15,'existing default goal');
select lives_ok($$insert into public.custom_problems(id,title,topic,difficulty)
 values ('custom:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','A question','Arrays','Easy')$$,'own custom question');
select lives_ok($$insert into public.problem_preferences(problem_id,attempted,bookmarked,notes)
 values ('custom:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true,true,'Private quick notes')$$,'own custom preferences');
select lives_ok($$insert into public.study_tasks(id,title,category,problem_id)
 values ('task-a','A task','DSA','custom:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
 ('task-private','Retained private task','DSA','two-sum')$$,'stable linked DSA tasks');
select lives_ok($$insert into public.study_events(id,kind,date,problem_id,label) values
 ('task:task-a','solve','2026-10-30','custom:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','A task'),
 ('problem:two-sum','solve','2026-10-30','two-sum','Two Sum')$$,'one authoritative solve contribution per action ID');
select lives_ok($$insert into public.revision_records(problem_id,next_review_on)
 values ('custom:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','2026-10-31')$$,'own solved question revision');
select lives_ok($$insert into public.markdown_notes(id,title,markdown,original_filename) values
 ('aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa','Original',U&'\FEFF# Heading\000D\000A\000D\000A**Text**','original.md'),
 ('aaaaaaaa-2222-4222-8222-aaaaaaaaaaaa','Second','# Another source',null)$$,'original Markdown and nullable filename');
select lives_ok($$insert into public.note_problem_links(note_id,problem_id) values
 ('aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa','two-sum'),
 ('aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa','custom:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
 ('aaaaaaaa-2222-4222-8222-aaaaaaaaaaaa','two-sum')$$,'many-to-many curated and custom links');
set constraints all immediate;
select is((select markdown from public.markdown_notes where id='aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa'),
 U&'\FEFF# Heading\000D\000A\000D\000A**Text**','BOM, CRLF and source survive exactly');
select is((select count(*) from public.note_problem_links),3::bigint,'multiple documents and multiple questions');
select throws_ok($$insert into public.note_problem_links(note_id,problem_id) values
 ('aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa','two-sum')$$,'23505',null,'duplicate note link rejected');
select throws_ok($$insert into public.study_events(id,kind,date,problem_id,label)
 values ('task:task-a','solve','2026-10-30','two-sum','Duplicate')$$,'23505',null,'duplicate event ID rejected');
select throws_ok($$insert into public.study_tasks(id,title,category) values ('task-a','Duplicate','DSA')$$,'23505',null,'duplicate task ID rejected');
select throws_ok($$insert into public.problem_preferences(problem_id) values ('custom:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')$$,'23505',null,'duplicate preference rejected');
select throws_ok($$insert into public.revision_records(problem_id,next_review_on) values
 ('custom:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','2026-10-31')$$,'23505',null,'duplicate revision rejected');
select throws_ok($$update public.custom_problems set difficulty='Impossible'$$,'23514',null,'invalid difficulty rejected');
select throws_ok($$insert into public.custom_problems(id,title,topic,difficulty) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Title','Topic','Easy')$$,'23514',null,'custom prefix required');
select throws_ok($$insert into public.custom_problems(id,title,topic,difficulty) values ('custom:not-a-uuid','Title','Topic','Easy')$$,'23514',null,'custom UUID format required');
select throws_ok($$update public.custom_problems set title=repeat('x',121)$$,'23514',null,'title 120-unit limit');
select throws_ok($$update public.custom_problems set title=repeat('🙂',61)$$,'23514',null,'UTF16 limit matches JavaScript');
select throws_ok($$update public.custom_problems set topic=repeat('x',61)$$,'23514',null,'topic 60-unit limit');
select throws_ok($$update public.custom_problems set description=repeat('x',1201)$$,'23514',null,'description 1200-unit limit');
select throws_ok($$update public.custom_problems set title=U&'\FEFF\00A0'$$,'23514',null,'JavaScript whitespace-only title rejected');
select throws_ok($$update public.problem_preferences set notes=repeat('x',10001)$$,'23514',null,'quick notes 10000-unit limit');
select lives_ok($$update public.problem_preferences set notes=repeat('x',10000)$$,'quick-note boundary accepted');
select throws_ok($$update public.custom_problems set url='https://user:password@example.test/path'$$,'23514',null,'URL credentials rejected');
select throws_ok($$update public.custom_problems set url='javascript:alert(1)'$$,'23514',null,'URL scheme rejected');
select throws_ok($$update public.custom_problems set url='https://[invalid]/'$$,'23514',null,'invalid IPv6 rejected');
select throws_ok($$update public.custom_problems set url='https://example.test:99999/'$$,'23514',null,'invalid port rejected');
select throws_ok($$update public.custom_problems set url='https://example.test/' || repeat('x',2048)$$,'23514',null,'URL 2048-unit limit');
select lives_ok($$update public.custom_problems set url='https://[::1]:8080/practice?q=1#fragment'$$,'valid absolute HTTP(S) URL');
select throws_ok($$update public.user_settings set weekly_goal=0$$,'23514',null,'minimum goal 1');
select throws_ok($$update public.user_settings set weekly_goal=101$$,'23514',null,'maximum goal 100');
select throws_ok($$update public.user_settings set workspace_display_name=repeat('x',41)$$,'23514',null,'workspace name remains 40 units');
select throws_ok($$update public.study_tasks set category='Other'$$,'23514',null,'task category closed set');
select throws_ok($$update public.study_tasks set category='Core CS' where id='task-a'$$,'23514',null,'problem association requires DSA');
select throws_ok($$update public.study_events set kind='watch'$$,'23514',null,'event kind closed set');
select throws_ok($$update public.study_events set problem_id=null where id='task:task-a'$$,'23514',null,'solve requires a problem');
select throws_ok($$update public.revision_records set step=5$$,'23514',null,'maximum revision step 4');
select throws_ok($$update public.revision_records set step=-1$$,'23514',null,'minimum revision step 0');
select throws_ok($$update public.revision_records set last_reviewed_on='2026-11-01'$$,'23514',null,'next review must be later than last review');
select throws_ok($$insert into public.revision_records(problem_id,next_review_on) values ('binary-search','2026-10-31')$$,'23514',null,'revision requires retained solve history');
select throws_ok($$delete from public.study_events where id='task:task-a'$$,'23514',null,'cannot orphan revision by retracting its last solve');
select throws_ok($$update public.markdown_notes set markdown=repeat('🙂',131073)$$,'23514',null,'512KiB is UTF8 bytes, not characters');
select throws_ok($$update public.markdown_notes set markdown='  ' || chr(11)$$,'23514',null,'binary/control Markdown rejected');
select lives_ok($$update public.markdown_notes set markdown=repeat('🙂',131072) where id='aaaaaaaa-2222-4222-8222-aaaaaaaaaaaa'$$,'exact 512KiB Markdown boundary');
select throws_ok($$update public.markdown_notes set title=repeat('x',161)$$,'23514',null,'document title limit');
select throws_ok($$update public.markdown_notes set original_filename=''$$,'23514',null,'filename nullable, never empty');
select throws_ok($$update public.markdown_notes set original_filename=repeat('x',256)$$,'23514',null,'filename limit');
select throws_ok($$update public.custom_problems set id='custom:bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'$$,'42501',null,'custom ID cannot be renamed');
select throws_ok($$update public.markdown_notes set created_at=now()$$,'42501',null,'creation timestamp immutable');
select throws_ok($$update public.markdown_notes set updated_at=now()$$,'42501',null,'update timestamp is server-managed');
select ok((select updated_at > created_at from public.markdown_notes where id='aaaaaaaa-2222-4222-8222-aaaaaaaaaaaa'),'updates advance timestamp');
select throws_ok($$insert into public.problem_preferences(problem_id,curated_problem_id) values ('binary-search',null)$$,'428C9',null,'generated reference cannot be forged');
select throws_ok($$insert into public.problem_preferences(problem_id) values ('invented-problem')$$,'23503',null,'unknown curated preference rejected');
select throws_ok($$insert into public.study_tasks(id,title,category,problem_id) values ('unknown','Task','DSA','invented-problem')$$,'23503',null,'unknown task problem rejected');
select throws_ok($$insert into public.study_events(id,kind,date,problem_id,label) values ('unknown','solve','2026-10-30','invented-problem','Unknown')$$,'23503',null,'unknown event problem rejected');
select throws_ok($$insert into public.revision_records(problem_id,next_review_on) values ('invented-problem','2026-10-31')$$,'23503',null,'unknown revision problem rejected');
select throws_ok($$insert into public.note_problem_links(note_id,problem_id) values ('aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa','invented-problem')$$,'23503',null,'unknown note problem rejected');

-- Archiving is a reversible metadata change, never deletion of its references.
select lives_ok($$update public.custom_problems set archived=true$$,'archive with existing references');
select is((select count(*) from public.note_problem_links),3::bigint,'archive preserves note links');
select is((select count(*) from public.revision_records),1::bigint,'archive preserves revisions');
select is((select count(*) from public.study_events),2::bigint,'archive preserves solve history');
select lives_ok($$update public.custom_problems set archived=false$$,'restore same question ID');
select throws_ok($$delete from public.custom_problems$$,'42501',null,'permanent question deletion unavailable');
select lives_ok($$delete from public.study_tasks where id='task-a'$$,'own checklist entry can be deleted');
select is((select count(*) from public.study_events where id='task:task-a'),1::bigint,'checklist deletion preserves study history');
select lives_ok($$delete from public.note_problem_links where problem_id='two-sum' and note_id='aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa'$$,'unlink association');
select is((select count(*) from public.markdown_notes),2::bigint,'unlink preserves source documents');

set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}';
select lives_ok($$insert into public.profiles(display_name) values ('B'); insert into public.user_settings default values$$,'second independent account initializes');
select lives_ok($$insert into public.custom_problems(id,title,topic,difficulty) values ('custom:bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','B question','Graph','Hard')$$,'B owns separate custom question');
select lives_ok($$insert into public.markdown_notes(id,title,markdown) values ('bbbbbbbb-1111-4111-8111-bbbbbbbbbbbb','B note','# Private B')$$,'B owns separate note');
select results_eq(format('select count(*) from public.%I where %I = %L::uuid',t,owner_column,'11111111-1111-4111-8111-111111111111'),
 array[0::bigint],t || ': known foreign owner is unreadable') from (values
 ('profiles','id'),('user_settings','user_id'),('custom_problems','user_id'),
 ('problem_preferences','user_id'),('study_tasks','user_id'),('study_events','user_id'),
 ('revision_records','user_id'),('markdown_notes','user_id'),('note_problem_links','user_id')) as owned(t,owner_column);
select results_eq(format('update public.%I set %I = %I where %I = %L::uuid returning %I',t,mutable_column,mutable_column,owner_column,'11111111-1111-4111-8111-111111111111',owner_column),
 array[]::uuid[],t || ': foreign rows cannot be updated') from (values
 ('profiles','id','display_name'),('user_settings','user_id','weekly_goal'),('custom_problems','user_id','title'),
 ('problem_preferences','user_id','notes'),('study_tasks','user_id','title'),('study_events','user_id','label'),
 ('revision_records','user_id','step'),('markdown_notes','user_id','title')) as owned(t,owner_column,mutable_column);
select results_eq(format('delete from public.%I where user_id = %L::uuid returning user_id',t,'11111111-1111-4111-8111-111111111111'),
 array[]::uuid[],t || ': foreign rows cannot be deleted') from unnest(array[
 'problem_preferences','study_tasks','study_events','revision_records','markdown_notes','note_problem_links']) as t;
select results_eq('select display_name from public.profiles',array['B'],'B can only read B profile');
select results_eq('select title from public.custom_problems',array['B question'],'B cannot enumerate A questions');
select is((select count(*) from public.problem_preferences),0::bigint,'B cannot read A quick notes');
select is((select count(*) from public.study_events),0::bigint,'B cannot read A solve history');
select is((select count(*) from public.revision_records),0::bigint,'B cannot read A revisions');
select results_eq('select title from public.markdown_notes',array['B note'],'knowing note UUID does not expose A note');
select is((select count(*) from public.note_problem_links),0::bigint,'B cannot read A links');
select results_eq($$update public.markdown_notes set title='Stolen' where id='aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa' returning id$$,array[]::uuid[],'B cannot update A known note ID');
select results_eq($$delete from public.markdown_notes where id='aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa' returning id$$,array[]::uuid[],'B cannot delete A known note ID');
select results_eq($$update public.custom_problems set title='Stolen' where id='custom:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' returning id$$,array[]::text[],'B cannot update A known custom ID');
select results_eq($$delete from public.study_events where user_id='11111111-1111-4111-8111-111111111111' returning id$$,array[]::text[],'B cannot delete A events');
select results_eq($$update public.problem_preferences set notes='Stolen' where user_id='11111111-1111-4111-8111-111111111111' returning problem_id$$,array[]::text[],'B cannot edit A quick notes');
select results_eq($$delete from public.revision_records where user_id='11111111-1111-4111-8111-111111111111' returning problem_id$$,array[]::text[],'B cannot delete A revisions');
select throws_ok($$insert into public.problem_preferences(user_id,problem_id) values ('11111111-1111-4111-8111-111111111111','binary-search')$$,'42501',null,'cannot insert A-owned record');
select throws_ok($$update public.markdown_notes set user_id='11111111-1111-4111-8111-111111111111'$$,'42501',null,'cannot transfer note ownership');
select throws_ok($$update public.profiles set id='11111111-1111-4111-8111-111111111111'$$,'42501',null,'cannot transfer profile ownership');
select throws_ok($$insert into public.note_problem_links(note_id,problem_id) values ('aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa','two-sum')$$,'23503',null,'cannot associate another owner note');
select throws_ok($$insert into public.note_problem_links(note_id,problem_id) values ('bbbbbbbb-1111-4111-8111-bbbbbbbbbbbb','custom:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')$$,'23503',null,'own note cannot link another user custom question');
select throws_ok($$insert into public.problem_preferences(problem_id) values ('custom:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')$$,'23503',null,'preferences reject cross-user custom ID');
select throws_ok($$insert into public.study_tasks(id,title,category,problem_id) values ('stolen-task','Task','DSA','custom:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')$$,'23503',null,'tasks reject cross-user custom ID');
select throws_ok($$insert into public.study_events(id,kind,date,problem_id,label) values ('stolen-event','solve','2026-10-30','custom:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Private')$$,'23503',null,'events reject cross-user custom ID');
select throws_ok($$insert into public.revision_records(problem_id,next_review_on) values ('custom:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','2026-10-31')$$,'23503',null,'revisions reject cross-user custom ID');
select throws_ok($$insert into public.curated_problem_ids(id) values ('fake')$$,'42501',null,'shared registry insert denied');
select throws_ok($$update public.curated_problem_ids set id='fake' where id='two-sum'$$,'42501',null,'shared registry update denied');
select throws_ok($$delete from public.curated_problem_ids where id='two-sum'$$,'42501',null,'shared registry delete denied');
select throws_ok($$truncate public.curated_problem_ids$$,'42501',null,'shared registry truncate denied');
select lives_ok($$insert into public.note_problem_links(note_id,problem_id) values ('bbbbbbbb-1111-4111-8111-bbbbbbbbbbbb','custom:bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')$$,'B own note-to-question link works');
select lives_ok($$delete from public.markdown_notes where id='bbbbbbbb-1111-4111-8111-bbbbbbbbbbbb'$$,'B can delete own note');
select is((select count(*) from public.note_problem_links),0::bigint,'own note deletion cascades only its links');

reset role;
set local role anon;
select throws_ok('select * from public.profiles','42501',null,'anon profile access denied');
select throws_ok('select * from public.user_settings','42501',null,'anon settings access denied');
select throws_ok('select * from public.custom_problems','42501',null,'anon custom-question access denied');
select throws_ok('select * from public.problem_preferences','42501',null,'anon quick-note access denied');
select throws_ok('select * from public.study_tasks','42501',null,'anon tasks access denied');
select throws_ok('select * from public.study_events','42501',null,'anon events access denied');
select throws_ok('select * from public.revision_records','42501',null,'anon reviews access denied');
select throws_ok('select * from public.markdown_notes','42501',null,'anon documents access denied');
select throws_ok('select * from public.note_problem_links','42501',null,'anon links access denied');
select throws_ok($$insert into public.profiles(display_name) values ('anon')$$,'42501',null,'anon cannot create private data');
select throws_ok($$update public.markdown_notes set title='anon'$$,'42501',null,'anon cannot update private data');
select throws_ok('delete from public.study_events','42501',null,'anon cannot delete private history');
select throws_ok('select * from public.curated_problem_ids','42501',null,'public Demo needs no database reads');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}';
select lives_ok($$insert into public.profiles default values$$,'quota account initializes');
select lives_ok($$insert into public.custom_problems(id,title,topic,difficulty)
 select 'custom:00000000-0000-4000-8000-' || lpad(to_hex(n),12,'0'),'Question '||n,'Arrays','Easy' from generate_series(1,1000) n$$,'1000 retained custom questions accepted');
select throws_ok($$insert into public.custom_problems(id,title,topic,difficulty) values ('custom:00000000-0000-4000-8000-0000000003e9','Overflow','Arrays','Easy')$$,'23514',null,'1001st custom question rejected');
select lives_ok($$update public.custom_problems set archived=true where id='custom:00000000-0000-4000-8000-000000000001'$$,'archive at quota works');
select throws_ok($$insert into public.custom_problems(id,title,topic,difficulty) values ('custom:00000000-0000-4000-8000-0000000003e9','Overflow','Arrays','Easy')$$,'23514',null,'archived questions still count toward limit');

reset role;
select * from finish();
rollback;
