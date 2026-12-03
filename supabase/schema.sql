-- Travel Planner: cơ sở dữ liệu cho nhóm bạn đi chung.
-- File này đầy đủ, thay cho mọi file SQL trước đó.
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

-- Không ai được tạo nhóm mới: app chỉ dùng một nhóm cố định
create or replace function public.create_family(p_name text, p_member text, p_color text default null)
returns setof public.families
language plpgsql security definer set search_path = public as $$
begin
  raise exception 'not_allowed';
end $$;

create or replace function public.join_family(p_code text, p_member text, p_color text default null)
returns setof public.families
language plpgsql security definer set search_path = public as $$
declare
  fam public.families;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into fam from public.families where code = upper(trim(p_code));
  if fam.id is null then
    perform pg_sleep(1); -- làm chậm việc đoán mã
    raise exception 'code_not_found';
  end if;
  insert into public.members (family_id, user_id, name, color) values (fam.id, auth.uid(), p_member, p_color)
    on conflict (family_id, user_id) do update set name = excluded.name, color = excluded.color;
  return next fam;
end $$;

revoke all on function public.create_family(text, text, text) from public, anon;
revoke all on function public.join_family(text, text, text) from public, anon;
revoke all on function public.create_family(text, text, text) from authenticated;
grant execute on function public.join_family(text, text, text) to authenticated;

-- Tên admin cất trong bảng riêng, không ai đọc trực tiếp được (RLS bật, không có policy)
create table if not exists public.group_admin (
  family_id uuid primary key references public.families on delete cascade,
  admin_name text not null
);
alter table public.group_admin enable row level security;

-- Nhóm cố định (tên, mã, tên admin) được tạo bằng file SQL riêng, không đưa lên GitHub.

create or replace function public._admin_ok(p_family uuid, p_admin text) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.group_admin a
    where a.family_id = p_family
      and lower(regexp_replace(trim(a.admin_name), '\s+', ' ', 'g')) = lower(regexp_replace(trim(coalesce(p_admin, '')), '\s+', ' ', 'g')));
$$;
revoke all on function public._admin_ok(uuid, text) from public, anon, authenticated;

-- Kiểm tra tên admin để mở quyền đổi mã
create or replace function public.verify_admin(p_family uuid, p_admin text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member(p_family) then raise exception 'not_member'; end if;
  if public._admin_ok(p_family, p_admin) then return true; end if;
  perform pg_sleep(1);
  return false;
end $$;

-- Admin đổi mã truy cập nhóm (4–10 chữ số). Người đã vào nhóm vẫn ở lại.
create or replace function public.change_group_code(p_family uuid, p_admin text, p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare c text := trim(coalesce(p_code, ''));
begin
  if not public.is_member(p_family) then raise exception 'not_member'; end if;
  if not public._admin_ok(p_family, p_admin) then perform pg_sleep(1); raise exception 'not_admin'; end if;
  if c !~ '^[0-9]{4,10}$' then raise exception 'bad_code'; end if;
  if exists (select 1 from public.families where code = c and id <> p_family) then raise exception 'code_taken'; end if;
  update public.families set code = c where id = p_family;
  return c;
end $$;

revoke all on function public.verify_admin(uuid, text) from public, anon;
revoke all on function public.change_group_code(uuid, text, text) from public, anon;
grant execute on function public.verify_admin(uuid, text) to authenticated;
grant execute on function public.change_group_code(uuid, text, text) to authenticated;

-- Admin đổi tên nhóm
create or replace function public.rename_group(p_family uuid, p_admin text, p_name text) returns text
language plpgsql security definer set search_path = public as $$
declare n text := left(trim(coalesce(p_name, '')), 60);
begin
  if not public.is_member(p_family) then raise exception 'not_member'; end if;
  if not public._admin_ok(p_family, p_admin) then perform pg_sleep(1); raise exception 'not_admin'; end if;
  if n = '' then raise exception 'bad_name'; end if;
  update public.families set name = n where id = p_family;
  return n;
end $$;
revoke all on function public.rename_group(uuid, text, text) from public, anon;
grant execute on function public.rename_group(uuid, text, text) to authenticated;

-- Tên nhóm hiện ở màn hình nhập mã (không lộ mã)
create or replace function public.group_name() returns text
language sql security definer stable set search_path = public as $$
  select name from public.families order by created_at limit 1;
$$;
grant execute on function public.group_name() to anon, authenticated;

-- Quyền truy cập bảng cho người dùng đã đăng nhập (dự án Supabase mới không tự cấp)
grant usage on schema public to anon, authenticated;
grant select on public.families to authenticated;
grant select, update, delete on public.members to authenticated;
grant select, insert, update, delete on public.items to authenticated;
grant select, insert, update, delete on public.locations to authenticated;
revoke all on public.group_admin from anon, authenticated;

-- Cập nhật tức thời cho mọi máy trong nhóm
do $$
begin
  begin alter publication supabase_realtime add table public.items; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.locations; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.members; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.families; exception when duplicate_object then null; end;
end $$;
