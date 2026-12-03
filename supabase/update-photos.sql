-- Album ảnh chung: bucket riêng tư 'trip-photos', chỉ thành viên nhóm xem/tải lên.
-- Đường dẫn ảnh: <group_id>/<trip_id>/<photo_id>.jpg
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('trip-photos', 'trip-photos', false, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "trip photos read" on storage.objects;
drop policy if exists "trip photos upload" on storage.objects;
drop policy if exists "trip photos delete own" on storage.objects;

create policy "trip photos read" on storage.objects for select to authenticated
  using (bucket_id = 'trip-photos' and public.is_member(((storage.foldername(name))[1])::uuid));

create policy "trip photos upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'trip-photos' and public.is_member(((storage.foldername(name))[1])::uuid));

create policy "trip photos delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'trip-photos' and owner_id = auth.uid()::text);
