-- READ ONLY. First verify the linked project name/ref outside SQL.
-- One prepared statement works with both local and Management API CLI query modes.
-- Expected BEFORE Phase 03B: no application tables; extension-owned tables may exist.
select jsonb_build_object(
  'database',current_database(), 'role',current_user, 'postgres_version',version(),
  'public_tables',coalesce((select jsonb_agg(t order by public_table) from (
    select c.relname as public_table,exists (
      select 1 from pg_depend d where d.objid=c.oid and d.deptype='e'
    ) as extension_owned
    from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relkind in ('r','p')
  ) t),'[]'::jsonb),
  'extensions',(select jsonb_agg(t order by extname) from (select extname,extversion from pg_extension) t)
) as preflight;
