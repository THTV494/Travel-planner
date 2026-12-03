-- Travel Planner: cơ sở dữ liệu cho nhóm bạn đi chung.
-- Dán toàn bộ file này vào Supabase → SQL Editor → New query → Run.
-- Chạy lại nhiều lần cũng không sao.

create extension if not exists pgcrypto;

create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text unique not null,
  created_at timestamptz not null default now()
);

create table if not exists public.members (
  family_id uuid not null references public.families on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  color text,
  joined_at timestamptz not null default now(),
  primary key (family_id, user_id)
);

create table if not exists public.items (
  id uuid primary key,
  family_id uuid not null references public.families on delete cascade,
  kind text not null,
  trip_id uuid,
  data jsonb not null default '{}',
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);
create index if not exists items_family_updated on public.items (family_id, updated_at);

create table if not exists public.locations (
  user_id uuid primary key references auth.users on delete cascade,
  family_id uuid not null references public.families on delete cascade,
  name text,
  color text,
  lat double precision,
  lon double precision,
  accuracy double precision,
  updated_at timestamptz not null default now()
);

-- Người dùng hiện tại có thuộc nhóm này không?
create or replace function public.is_member(f uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.members where family_id = f and user_id = auth.uid());
$$;

alter table public.families  enable row level security;
alter table public.members   enable row level security;
alter table public.items     enable row level security;
alter table public.locations enable row level security;

drop policy if exists "family read" on public.families;
create policy "family read" on public.families for select using (public.is_member(id));

drop policy if exists "members read" on public.members;
create policy "members read" on public.members for select using (public.is_member(family_id));
drop policy if exists "members update self" on public.members;
create policy "members update self" on public.members for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "members leave" on public.members;
create policy "members leave" on public.members for delete using (user_id = auth.uid());

drop policy if exists "items family" on public.items;
create policy "items family" on public.items for all
  using (public.is_member(family_id)) with check (public.is_member(family_id));

drop policy if exists "locations read" on public.locations;
create policy "locations read" on public.locations for select using (public.is_member(family_id));
drop policy if exists "locations write self" on public.locations;
create policy "locations write self" on public.locations for insert
  with check (user_id = auth.uid() and public.is_member(family_id));
drop policy if exists "locations update self" on public.locations;
create policy "locations update self" on public.locations for update
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.is_member(family_id));
drop policy if exists "locations delete self" on public.locations;
create policy "locations delete self" on public.locations for delete using (user_id = auth.uid());

-- Mã gia đình 8 ký tự, bỏ các ký tự dễ nhầm (0/O, 1/I)
create or replace function public.new_family_code() returns text
language plpgsql as $$
declare
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result text := '';
  b bytea := gen_random_bytes(8);
begin
  for i in 0..7 loop
    result := result || substr(alphabet, (get_byte(b, i) % 32) + 1, 1);
  end loop;
  return result;
end $$;

create or replace function public.create_family(p_name text, p_member text, p_color text default null)
returns setof public.families
language plpgsql security definer set search_path = public as $$
declare
  fam public.families;
  c text;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  -- Chỉ thành viên của một nhóm có sẵn mới được tạo nhóm mới (trừ nhóm đầu tiên)
  if exists (select 1 from public.families)
     and not exists (select 1 from public.members where user_id = auth.uid()) then
    raise exception 'not_allowed';
  end if;
  loop
    c := public.new_family_code();
    exit when not exists (select 1 from public.families where code = c);
  end loop;
  insert into public.families (name, code) values (coalesce(nullif(trim(p_name), ''), 'Nhóm'), c) returning * into fam;
  insert into public.members (family_id, user_id, name, color) values (fam.id, auth.uid(), p_member, p_color);
  return next fam;
end $$;

create or replace function public.join_family(p_code text, p_member text, p_color text default null)
returns setof public.families
language plpgsql security definer set search_path = public as $$
declare
  fam public.families;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into fam from public.families where code = upper(trim(p_code));
  if fam.id is null then raise exception 'code_not_found'; end if;
  insert into public.members (family_id, user_id, name, color) values (fam.id, auth.uid(), p_member, p_color)
    on conflict (family_id, user_id) do update set name = excluded.name, color = excluded.color;
  return next fam;
end $$;

revoke all on function public.create_family(text, text, text) from public, anon;
revoke all on function public.join_family(text, text, text) from public, anon;
grant execute on function public.create_family(text, text, text) to authenticated;
grant execute on function public.join_family(text, text, text) to authenticated;

-- Cập nhật tức thời cho mọi máy trong nhóm
do $$
begin
  begin alter publication supabase_realtime add table public.items; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.locations; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.members; exception when duplicate_object then null; end;
end $$;
