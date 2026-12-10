-- Keep project editor presence private to authenticated project members.
create policy "Project members can receive editor presence"
on realtime.messages
for select
to authenticated
using (
  realtime.topic() ~ '^project-editor:[0-9a-fA-F-]{36}$'
  and private.is_project_member(split_part(realtime.topic(), ':', 2)::uuid)
);

create policy "Project members can publish editor presence"
on realtime.messages
for insert
to authenticated
with check (
  realtime.topic() ~ '^project-editor:[0-9a-fA-F-]{36}$'
  and private.is_project_member(split_part(realtime.topic(), ':', 2)::uuid)
);
