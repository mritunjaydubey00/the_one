-- Phase 4: schedule daily cleanup of expired cards via pg_cron
-- Run this in Supabase SQL editor (extensions must be enabled).
-- Note: pg_cron and pg_net must be enabled in Supabase dashboard.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Schedule daily at 03:00 UTC
select cron.schedule(
  'cleanup-expired-cards',
  '0 3 * * *',
  $$
  select net.http_post(
    url := 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/cleanup-expired',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
    ),
    body := '{}'::jsonb
  );
  $$
);
