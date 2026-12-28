-- Compliance schema additions (legalCompliance.md §4)

-- profiles: consent + 18+ + soft delete
alter table profiles
  add column if not exists terms_accepted_at timestamptz,
  add column if not exists privacy_version text,
  add column if not exists is_adult_confirmed boolean not null default false,
  add column if not exists deleted_at timestamptz;

-- cards: legal hold + disable + passcode rate limit
alter table cards
  add column if not exists legal_hold boolean not null default false,
  add column if not exists disabled_reason text,
  add column if not exists disabled_at timestamptz,
  add column if not exists passcode_failed_attempts integer not null default 0,
  add column if not exists passcode_locked_until timestamptz;

-- payments: refunded status + unique payment id + refund_id + updated_at
alter table payments drop constraint if exists payments_status_check;
alter table payments add constraint payments_status_check
  check (status in ('created','paid','failed','refunded'));
alter table payments add column if not exists refund_id text;
alter table payments add column if not exists updated_at timestamptz not null default now();
do $$ begin
  if not exists (select 1 from pg_constraint where conname='payments_razorpay_payment_id_unique') then
    alter table payments add constraint payments_razorpay_payment_id_unique unique (razorpay_payment_id);
  end if;
end $$;

-- grievance_tickets
create table if not exists grievance_tickets (
  id uuid primary key default gen_random_uuid(),
  card_slug text,
  category text not null check (category in ('ncii','govt_order','copyright','consumer','other')),
  complainant_email text not null,
  details text not null,
  status text not null default 'received' check (status in ('received','under_review','resolved','rejected')),
  sla_deadline timestamptz not null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- security_logs
create table if not exists security_logs (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  actor_id uuid,
  details jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);

-- RLS
alter table grievance_tickets enable row level security;
alter table security_logs enable row level security;
grant select, insert on public.grievance_tickets to authenticated;
grant select, insert on public.security_logs to authenticated;

-- bcrypt hash helper
create or replace function hash_passcode(p_pin text) returns text language sql security definer as $$
  select crypt(p_pin, gen_salt('bf'));
$$;
grant execute on function public.hash_passcode(text) to authenticated;

-- Passcode rate-limit check inside get_public_card (recreate)
create or replace function get_public_card(p_slug text, p_passcode text default null)
returns jsonb language plpgsql security definer as $$
declare
  v_card record;
  v_now timestamptz := now();
begin
  select * into v_card from cards where share_slug = p_slug;
  if not found then return jsonb_build_object('status','not_found'); end if;
  if v_card.legal_hold or v_card.disabled_at is not null then
    return jsonb_build_object('status','disabled','reason','This letter is unavailable.');
  end if;
  if v_card.unlock_at is not null and v_now < v_card.unlock_at then
    return jsonb_build_object('status','locked','unlock_at',v_card.unlock_at,'title',v_card.title);
  end if;
  if v_card.expires_at is not null and v_now > v_card.expires_at then
    return jsonb_build_object('status','expired');
  end if;
  if 'passcode_lock' = any(v_card.unlocked_addons) and v_card.passcode_hash is not null then
    if v_card.passcode_locked_until is not null and v_now < v_card.passcode_locked_until then
      return jsonb_build_object('status','passcode_required','reason','Too many attempts. Try later.');
    end if;
    if p_passcode is null or crypt(p_passcode, v_card.passcode_hash) != v_card.passcode_hash then
      update cards set passcode_failed_attempts = passcode_failed_attempts + 1,
        passcode_locked_until = case when passcode_failed_attempts + 1 >= 5 then v_now + interval '15 minutes' else passcode_locked_until end
        where id = v_card.id;
      return jsonb_build_object('status','passcode_required');
    end if;
    update cards set passcode_failed_attempts = 0, passcode_locked_until = null where id = v_card.id;
  end if;
  return jsonb_build_object('status','unlocked','title',v_card.title,'layout_order',v_card.layout_order,'pages_json',v_card.pages_json,'music_track_id',v_card.music_track_id,'unlocked_addons',v_card.unlocked_addons);
end;
$$;
grant execute on function public.get_public_card(text,text) to anon, authenticated;
