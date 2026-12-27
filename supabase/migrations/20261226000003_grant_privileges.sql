-- Fix: "42501 permission denied for table cards"
-- RLS policies restrict which ROWS a user can access, but the role also needs
-- table-level GRANT privileges. These were missing on this project.
-- RLS stays ENABLED (required by /dev/documents/legalCompliance.md); grants only
-- let the authenticated role reach the tables, then policies filter the rows.

grant usage on schema public to anon, authenticated;

-- Authenticated senders. Scoped to the tables the app actually touches.
grant select, insert, update, delete on public.cards       to authenticated;
grant select, insert, update, delete on public.profiles    to authenticated;
grant select, insert, update, delete on public.media        to authenticated;
grant select, insert, update, delete on public.card_replies to authenticated;
grant select, insert, update, delete on public.payments     to authenticated;
grant select on public.addon_catalog to anon, authenticated;
grant select on public.grievance_tickets to authenticated;

-- Public card viewer uses the SECURITY DEFINER RPC, so anon needs execute only.
grant execute on function public.get_public_card(text, text) to anon, authenticated;

-- Apply to any future tables created by the same role.
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
