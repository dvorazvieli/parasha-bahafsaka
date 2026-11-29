-- A private bucket for the videos and images. No public links: files are opened only with a short-lived signed link.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('contents', 'contents', false, 524288000, array['video/*', 'image/*'])
on conflict (id) do nothing;

-- TEMPORARY, dummy-data stage only (dropped with the other temp_dev_* policies when permissions are built):
-- the screens may upload and read files in this bucket without logging in.
create policy temp_dev_contents_files on storage.objects for all to anon, authenticated
  using (bucket_id = 'contents') with check (bucket_id = 'contents');
