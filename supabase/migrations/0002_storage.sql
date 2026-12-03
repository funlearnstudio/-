begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('editorial-private','editorial-private',false,10485760,
array['image/jpeg','image/png','image/webp','image/avif','application/pdf'])
on conflict(id) do nothing;
create policy editorial_private_read on storage.objects for select to authenticated
using(bucket_id='editorial-private' and public.allows('media'));
create policy editorial_private_upload on storage.objects for insert to authenticated
with check(bucket_id='editorial-private' and public.allows('media') and (storage.foldername(name))[1]=auth.uid()::text);
commit;
