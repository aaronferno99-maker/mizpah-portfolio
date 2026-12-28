-- 28 Dec 2026. Study files (PDF, slides, Word) move out of the public site-media bucket, where
-- anyone holding the link could open them, into a private one. Only approved portal accounts can
-- read it and only the professor can add or remove files. The website copies the existing files
-- over and removes the public copies when the professor next opens it (src/lms/studyFiles.js).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('study-files', 'study-files', false, 52428800, array[
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation'
])
on conflict (id) do nothing;

create policy "Approved accounts open study files" on storage.objects for select to authenticated
  using (bucket_id = 'study-files' and (select private.is_approved()));
create policy "Professor adds study files" on storage.objects for insert to authenticated
  with check (bucket_id = 'study-files' and (select private.is_professor()));
create policy "Professor removes study files" on storage.objects for delete to authenticated
  using (bucket_id = 'study-files' and (select private.is_professor()));
