-- The count/existence checks rely on fresh statement snapshots after parent locks.
-- PostgREST uses READ COMMITTED by default. Reject unsupported snapshot protocols
-- before any writes, rather than allowing a stale REPEATABLE READ view to violate
-- the quota or solve/revision invariant. Ordinary FK-only writes need no guard.
create function grindboard_private.enforce_write_isolation()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then
    raise exception using errcode = '25001',
      message = 'Grindboard activity and custom-question writes require READ COMMITTED isolation.';
  end if;
  return null;
end;
$$;
revoke all on function grindboard_private.enforce_write_isolation() from public,anon,authenticated;
grant execute on function grindboard_private.enforce_write_isolation() to authenticated;

create trigger custom_write_isolation before insert or update or delete on public.custom_problems
for each statement execute function grindboard_private.enforce_write_isolation();
create trigger event_write_isolation before insert or update or delete on public.study_events
for each statement execute function grindboard_private.enforce_write_isolation();
create trigger revision_write_isolation before insert or update or delete on public.revision_records
for each statement execute function grindboard_private.enforce_write_isolation();
