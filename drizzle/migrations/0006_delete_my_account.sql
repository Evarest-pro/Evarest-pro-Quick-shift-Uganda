create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not signed in';
  end if;
  delete from public.ratings
    where rater_id = uid or target_id = uid
       or application_id in (select id from public.applications where worker_id = uid or business_id = uid);
  delete from public.applications where worker_id = uid or business_id = uid;
  delete from public.jobs where business_id = uid;
  delete from public.messages where sender_id = uid;
  delete from public.user_blocks where blocker_id = uid or blocked_id = uid;
  delete from public.content_reports where reporter_id = uid;
  delete from public.user_roles where user_id = uid;
  delete from public.profiles where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;