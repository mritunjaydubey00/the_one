create or replace function public.submit_grievance(
  p_email text,
  p_card_slug text,
  p_category text,
  p_details text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_ticket_id uuid;
  v_received_at timestamptz := now();
  v_sla_deadline timestamptz;
begin
  if p_email is null
    or length(btrim(p_email)) > 320
    or btrim(p_email) !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'A valid email address is required' using errcode = '22023';
  end if;

  if p_category is null
    or p_category not in ('ncii', 'govt_order', 'copyright', 'consumer', 'other') then
    raise exception 'Invalid grievance category' using errcode = '22023';
  end if;

  if p_details is null
    or length(btrim(p_details)) = 0
    or length(p_details) > 5000 then
    raise exception 'Report details must be between 1 and 5000 characters' using errcode = '22023';
  end if;

  if p_card_slug is not null
    and p_card_slug !~ '^[a-zA-Z0-9_-]{1,128}$' then
    raise exception 'Invalid card slug' using errcode = '22023';
  end if;

  v_sla_deadline := v_received_at + case
    when p_category = 'ncii' then interval '2 hours'
    when p_category = 'govt_order' then interval '3 hours'
    else interval '24 hours'
  end;

  insert into public.grievance_tickets (
    card_slug,
    category,
    complainant_email,
    details,
    sla_deadline
  )
  values (
    p_card_slug,
    p_category,
    lower(btrim(p_email)),
    btrim(p_details),
    v_sla_deadline
  )
  returning id into v_ticket_id;

  return jsonb_build_object(
    'ticket_id', v_ticket_id,
    'sla_deadline', v_sla_deadline
  );
end;
$$;

revoke all on function public.submit_grievance(text, text, text, text) from public;
grant execute on function public.submit_grievance(text, text, text, text) to anon, authenticated;

create or replace function public.list_admin_grievance_tickets(p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  v_pin_hash text;
  v_ticket_count integer;
  v_tickets jsonb;
  v_failed_count integer;
begin
  if v_actor_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select admin_pin_hash
    into v_pin_hash
    from public.profiles
   where profiles.id = v_actor_id
     and profiles.role = 'admin';

  if v_pin_hash is null then
    raise exception 'Admin authorization failed' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_actor_id::text, 0));
  select count(*)
    into v_failed_count
    from public.security_logs
   where actor_id = v_actor_id
     and event_type = 'grievance_queue_pin_failed'
     and created_at > now() - interval '15 minutes';

  if v_failed_count >= 5 then
    return jsonb_build_object('error', 'Admin authorization temporarily locked');
  end if;

  if p_pin is null
    or p_pin !~ '^\d{4}$'
    or crypt(p_pin, v_pin_hash) is distinct from v_pin_hash then
    insert into public.security_logs (event_type, actor_id, details)
    values ('grievance_queue_pin_failed', v_actor_id, jsonb_build_object('reason', 'invalid_pin'));
    return jsonb_build_object('error', 'Admin authorization failed');
  end if;

  select coalesce(jsonb_agg(to_jsonb(tickets) order by tickets.created_at desc), '[]'::jsonb)
    into v_tickets
    from (
      select id, card_slug, category, complainant_email, details, status, sla_deadline, created_at
        from public.grievance_tickets
       order by created_at desc
       limit 100
    ) as tickets;
  v_ticket_count := jsonb_array_length(v_tickets);

  insert into public.security_logs (event_type, actor_id, details)
  values (
    'grievance_queue_accessed',
    v_actor_id,
    jsonb_build_object('ticket_count', v_ticket_count)
  );
  return jsonb_build_object('tickets', v_tickets);
end;
$$;

revoke all on function public.list_admin_grievance_tickets(text) from public;
grant execute on function public.list_admin_grievance_tickets(text) to authenticated;
