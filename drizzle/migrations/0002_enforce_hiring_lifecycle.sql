alter table public.ratings add column application_id uuid references public.applications(id);
create unique index ratings_application_target_unique on public.ratings(application_id, target) where application_id is not null;
create unique index applications_job_worker_unique on public.applications(job_id, worker_id);

alter policy "Businesses can post jobs" on public.jobs with check (business_id = auth.uid() and public.has_role(auth.uid(), 'business'));
alter policy "Businesses can update their jobs" on public.jobs using (business_id = auth.uid() and public.has_role(auth.uid(), 'business')) with check (business_id = auth.uid() and public.has_role(auth.uid(), 'business'));

create or replace function public.validate_application_lifecycle()
returns trigger language plpgsql security definer set search_path = public as $$
declare owner_id uuid;
begin
  if auth.uid() is null then return new; end if;
  select business_id into owner_id from public.jobs where id = new.job_id;
  if new.business_id is distinct from owner_id then raise exception 'Application must belong to the job owner'; end if;
  if tg_op = 'INSERT' then
    if new.worker_rated or new.business_rated then raise exception 'Reviews require a completed shift'; end if;
    if not ((new.worker_id = auth.uid() and public.has_role(auth.uid(), 'worker') and new.status = 'Pending') or
      (new.business_id = auth.uid() and public.has_role(auth.uid(), 'business') and new.status = 'Invited')) then
      raise exception 'You cannot create this application';
    end if;
  else
    if new.id is distinct from old.id or new.job_id is distinct from old.job_id or new.worker_id is distinct from old.worker_id or new.business_id is distinct from old.business_id or new.created_at is distinct from old.created_at then
      raise exception 'Application participants cannot be changed';
    end if;
    if (new.worker_rated is distinct from old.worker_rated or new.business_rated is distinct from old.business_rated) and pg_trigger_depth() < 2 then
      raise exception 'Review flags are managed by saved reviews';
    end if;
    if new.status is distinct from old.status and not (
      (auth.uid() = old.worker_id and public.has_role(auth.uid(), 'worker') and old.status = 'Invited' and new.status = 'Pending') or
      (auth.uid() = old.business_id and public.has_role(auth.uid(), 'business') and ((old.status = 'Pending' and new.status = 'Shortlisted') or (old.status = 'Shortlisted' and new.status = 'Completed')))
    ) then raise exception 'Invalid shift status transition'; end if;
  end if;
  return new;
end; $$;
create trigger validate_application_lifecycle before insert or update on public.applications for each row execute function public.validate_application_lifecycle();

create or replace function public.validate_shift_review()
returns trigger language plpgsql security definer set search_path = public as $$
declare a public.applications%rowtype; expected_target uuid;
begin
  if auth.uid() is null then return new; end if;
  if new.application_id is null then raise exception 'A completed shift is required for a review'; end if;
  select * into a from public.applications where id = new.application_id for update;
  if not found or a.status <> 'Completed' then raise exception 'Reviews require a completed shift'; end if;
  if new.rater_id is distinct from auth.uid() or new.stars < 1 or new.stars > 5 then raise exception 'Invalid review'; end if;
  if new.target = 'worker' and auth.uid() = a.business_id and public.has_role(auth.uid(), 'business') then
    if a.worker_rated then raise exception 'This worker has already been reviewed for this shift'; end if;
    expected_target := a.worker_id;
  elsif new.target = 'business' and auth.uid() = a.worker_id and public.has_role(auth.uid(), 'worker') then
    if a.business_rated then raise exception 'This business has already been reviewed for this shift'; end if;
    expected_target := a.business_id;
  else raise exception 'Only shift participants can leave reviews'; end if;
  if expected_target is null or new.target_id is distinct from expected_target then raise exception 'Invalid review recipient'; end if;
  update public.applications set worker_rated = worker_rated or new.target = 'worker', business_rated = business_rated or new.target = 'business' where id = a.id;
  return new;
end; $$;
create trigger validate_shift_review before insert on public.ratings for each row execute function public.validate_shift_review();

create or replace function public.set_my_role(_role app_role, _business_name text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
  if exists (select 1 from public.user_roles where user_id = auth.uid()) then return; end if;
  insert into public.user_roles (user_id, role) values (auth.uid(), _role);
  insert into public.profiles (id) values (auth.uid()) on conflict (id) do nothing;
  if _role = 'business' then
    update public.profiles set business_name = coalesce(nullif(trim(_business_name), ''), nullif(full_name, ''), 'My business') where id = auth.uid();
  end if;
end; $$;
revoke all on function public.set_my_role(app_role, text) from public, anon;
grant execute on function public.set_my_role(app_role, text) to authenticated;