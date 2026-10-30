-- READ ONLY, after the reviewed migrations. No private user data is selected.
-- Single prepared statement for CLI compatibility.
select jsonb_build_object(
  'tables',(select jsonb_agg(t order by relname) from (
    select c.relname,c.relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relkind='r') t),
  'policies',(select jsonb_agg(t order by tablename,cmd) from (
    select tablename,policyname,roles,cmd,qual,with_check from pg_policies where schemaname='public') t),
  'table_grants',(select jsonb_agg(t order by table_name,grantee,privilege_type) from (
    select table_name,grantee,privilege_type from information_schema.role_table_grants
    where table_schema='public' and grantee in ('anon','authenticated')) t),
  'column_grants',(select jsonb_agg(t order by table_name,column_name,grantee) from (
    select table_name,column_name,grantee,privilege_type from information_schema.column_privileges
    where table_schema='public' and grantee in ('anon','authenticated')) t),
  'catalog',(select jsonb_build_object('curated_ids',count(*),'canonical_ids_md5',
    md5(string_agg(id,E'\n' order by id collate "C"))) from public.curated_problem_ids),
  'constraints',(select jsonb_agg(t order by table_name,conname) from (
    select conrelid::regclass::text as table_name,conname,pg_get_constraintdef(oid) as definition
    from pg_constraint where connamespace='public'::regnamespace) t),
  'helpers',(select jsonb_agg(t order by proname) from (
    select p.proname,p.prosecdef,p.proconfig from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='grindboard_private') t)
) as verification;
