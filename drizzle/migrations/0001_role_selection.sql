create or replace function public.set_my_role(_role app_role, _business_name text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if exists (select 1 from public.user_roles where user_id = auth.uid()) then return; end if;
  insert into public.user_roles (user_id, role) values (auth.uid(), _role);
  insert into public.profiles (id) values (auth.uid()) on conflict (id) do nothing;
  if _role = 'business' then
    update public.profiles set business_name = coalesce(nullif(trim(_business_name), ''), nullif(full_name, ''), 'My business') where id = auth.uid();
  end if;
end; $$;
revoke all on function public.set_my_role(app_role, text) from public, anon;
grant execute on function public.set_my_role(app_role, text) to authenticated;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, business_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    case when new.raw_user_meta_data->>'role' = 'business'
      then coalesce(nullif(new.raw_user_meta_data->>'business_name', ''), nullif(new.raw_user_meta_data->>'full_name', ''), 'My business') end)
  on conflict (id) do nothing;
  if new.raw_user_meta_data->>'role' in ('worker', 'business') then
    insert into public.user_roles (user_id, role)
    values (new.id, (new.raw_user_meta_data->>'role')::app_role)
    on conflict do nothing;
  end if;
  return new;
end; $$;