-- Supabase Storage bucket for CricSric media (logos, banners, photos)
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

create policy "Public can view media"
  on storage.objects for select
  using (bucket_id = 'media');

create policy "Authenticated users can upload media"
  on storage.objects for insert
  with check (bucket_id = 'media' and auth.role() = 'authenticated');

create policy "Owners can update their media"
  on storage.objects for update
  using (bucket_id = 'media' and auth.uid() = owner);

create policy "Owners can delete their media"
  on storage.objects for delete
  using (bucket_id = 'media' and auth.uid() = owner);
