-- Cập nhật 1: chỉ người đã ở trong một nhóm mới được tạo nhóm mới.
-- (Nhóm đầu tiên thì ai tạo trước cũng được – đó là bạn.)
-- Dán vào Supabase → SQL Editor → New query → Run.

create or replace function public.create_family(p_name text, p_member text, p_color text default null)
returns setof public.families
language plpgsql security definer set search_path = public as $$
declare
  fam public.families;
  c text;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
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
