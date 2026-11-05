create type public.app_role as enum ('worker', 'business');

create table public.profiles (
  id uuid primary key,
  full_name text not null default '',
  phone text,
  location text,
  about text not null default '',
  skills text[] not null default '{}',
  business_name text,
  verified boolean not null default false,
  created_at timestamptz not null default now()
);
grant select on public.profiles to authenticated;
grant insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Authenticated users can view profiles" on public.profiles for select to authenticated using (true);
create policy "Users can insert their own profile" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "Users can update their own profile" on public.profiles for update to authenticated using (id = auth.uid());

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can read their own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  )
$$;

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid,
  business_name text,
  title text not null,
  location text not null,
  skills text[] not null default '{}',
  description text not null default '',
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.jobs to authenticated;
grant all on public.jobs to service_role;
alter table public.jobs enable row level security;
create policy "Authenticated users can view jobs" on public.jobs for select to authenticated using (true);
create policy "Businesses can post jobs" on public.jobs for insert to authenticated with check (business_id = auth.uid());
create policy "Businesses can update their jobs" on public.jobs for update to authenticated using (business_id = auth.uid());
create policy "Businesses can delete their jobs" on public.jobs for delete to authenticated using (business_id = auth.uid());

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references public.jobs(id) on delete cascade not null,
  worker_id uuid not null,
  business_id uuid,
  status text not null default 'Pending',
  worker_rated boolean not null default false,
  business_rated boolean not null default false,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.applications to authenticated;
grant all on public.applications to service_role;
alter table public.applications enable row level security;
create policy "Parties can view their applications" on public.applications for select to authenticated using (worker_id = auth.uid() or business_id = auth.uid());
create policy "Parties can create applications" on public.applications for insert to authenticated with check (worker_id = auth.uid() or business_id = auth.uid());
create policy "Parties can update their applications" on public.applications for update to authenticated using (worker_id = auth.uid() or business_id = auth.uid());

create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  target text not null,
  target_id uuid,
  target_name text not null default '',
  rater_id uuid,
  stars integer not null,
  text text not null default '',
  created_at timestamptz not null default now()
);
grant select, insert on public.ratings to authenticated;
grant all on public.ratings to service_role;
alter table public.ratings enable row level security;
create policy "Authenticated users can view ratings" on public.ratings for select to authenticated using (true);
create policy "Users can leave ratings" on public.ratings for insert to authenticated with check (rater_id = auth.uid());

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  if new.raw_user_meta_data->>'role' in ('worker', 'business') then
    insert into public.user_roles (user_id, role)
    values (new.id, (new.raw_user_meta_data->>'role')::app_role)
    on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.profiles (id, full_name, location, skills, verified) values
  ('00000000-0000-4000-8000-000000000001', 'Amina N.', 'Mbarara Central', array['Customer service','Cash handling','Sales'], true),
  ('00000000-0000-4000-8000-000000000002', 'Brian K.', 'Kakoba', array['Delivery','Driving','Stock taking'], false),
  ('00000000-0000-4000-8000-000000000003', 'Grace T.', 'Mbarara Central', array['Cooking','Customer service','Cleaning'], false),
  ('00000000-0000-4000-8000-000000000004', 'Peter M.', 'Ruti', array['Security','Delivery','Farming'], false),
  ('00000000-0000-4000-8000-000000000005', 'Sarah A.', 'Nyamitanga', array['Inventory','Stock taking','Cash handling'], false),
  ('00000000-0000-4000-8000-000000000006', 'Joshua B.', 'Kakoba', array['Barista','Customer service','Sales'], false),
  ('00000000-0000-4000-8000-000000000007', 'Diana K.', 'Mbarara Central', array['Cleaning','Cooking','Customer service'], false),
  ('00000000-0000-4000-8000-000000000008', 'Eric S.', 'Ruti', array['Driving','Delivery','Inventory'], false);

insert into public.jobs (id, business_id, business_name, title, location, skills, description) values
  ('00000000-0000-4000-8000-000000000101', null, 'Mbarara Fresh Mart', 'Weekend cashier – supermarket', 'Mbarara Central', array['Cash handling','Customer service'], 'Sat–Sun, 8am–4pm.'),
  ('00000000-0000-4000-8000-000000000102', null, 'Mbarara Fresh Mart', 'Boda delivery rider', 'Kakoba', array['Delivery','Driving'], 'Lunch-hour food deliveries.'),
  ('00000000-0000-4000-8000-000000000103', null, 'Mbarara Fresh Mart', 'Stock count helper', 'Nyamitanga', array['Stock taking','Inventory'], 'One-day end-of-month count.'),
  ('00000000-0000-4000-8000-000000000104', null, 'Mbarara Fresh Mart', 'Café barista shift', 'Mbarara Central', array['Barista','Customer service','Cash handling'], 'Morning rush, 6am–12pm.');

insert into public.ratings (target, target_id, target_name, rater_id, stars, text) values
  ('worker', '00000000-0000-4000-8000-000000000001', 'Amina N.', null, 5, 'Punctual and friendly.'),
  ('worker', '00000000-0000-4000-8000-000000000001', 'Amina N.', null, 5, 'Great with customers.'),
  ('worker', '00000000-0000-4000-8000-000000000001', 'Amina N.', null, 4, 'Reliable.'),
  ('worker', '00000000-0000-4000-8000-000000000002', 'Brian K.', null, 4, 'Fast deliveries.');