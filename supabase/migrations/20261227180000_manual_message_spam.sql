-- Add a recoverable staff-managed spam status. All public submissions remain 'new'.
-- Existing row-level-security policies allow only staff to change message status.
alter type public.message_status add value if not exists 'spam';
