-- Students read the portal through public.lms_content() (20261228_lms_student_content.sql),
-- so the full row is now for the professor only. Apply once the site that uses it is live.
drop policy "Signed-in people read the website, approved ones the LMS" on public.site_content;
create policy "Signed-in people read the website, the professor the LMS"
  on public.site_content for select to authenticated
  using (key in ('portfolio', 'blog') or (select private.is_professor()));
