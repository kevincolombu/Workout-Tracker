-- Close the open access from kb_open_without_login. Apply only once the phone is signed in on kb-v41 or later.
drop policy if exists "kb anon all docs" on public.kb_docs;
drop policy if exists "kb media anon select" on storage.objects;
drop policy if exists "kb media anon insert" on storage.objects;
drop policy if exists "kb media anon update" on storage.objects;
revoke all on public.kb_docs from anon;
