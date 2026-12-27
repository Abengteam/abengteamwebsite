-- Staff's decision on whether a message is spam. Empty: the website's automatic check decides
-- (lib/spam.ts). Visitors cannot set it.
alter table public.contact_messages
  add column if not exists spam_override boolean;

create index if not exists contact_messages_spam_override_idx on public.contact_messages (created_at desc)
  where spam_override is not null;

drop policy if exists "anyone can submit a message" on public.contact_messages;
create policy "anyone can submit a message" on public.contact_messages for insert to anon, authenticated
  with check (status = 'new' and kind = 'enquiry' and cv_path is null and closed_at is null and spam_override is null);

notify pgrst, 'reload schema';
