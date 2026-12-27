-- Enable pgcrypto for UUIDs and password hashing
create extension if not exists pgcrypto;

-- 1. PROFILES TABLE (Sender accounts & DPDP Act compliance)
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'sender' check (role in ('sender', 'admin')),
  is_adult_confirmed boolean not null default false,
  terms_accepted_at timestamptz,
  privacy_version text,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

-- 2. ADDON CATALOG TABLE (Data-driven pricing)
create table if not exists addon_catalog (
  code text primary key,
  label text not null,
  price_paise integer not null check (price_paise >= 0),
  is_bundle boolean not null default false,
  included_codes text[] not null default '{}',
  active boolean not null default true
);

-- Seed starter catalog
insert into addon_catalog (code, label, price_paise, is_bundle, included_codes)
values
  ('base_3page', '3-Page Base Card (30d)', 4900, false, '{}'),
  ('pages_4_5', 'Expandable Pages 4 & 5', 4900, false, '{}'),
  ('scheduled_unlock', 'Scheduled Unlock', 2900, false, '{}'),
  ('bg_music', 'Romantic Audio Loop', 2900, false, '{}'),
  ('receiver_reply', 'Heart & Reply Note', 2900, false, '{}'),
  ('passcode_lock', '4-Digit Passcode Lock', 1900, false, '{}'),
  ('extend_1yr', '1-Year Validity Boost', 5900, false, '{}'),
  ('complete_bundle', 'Complete Story Bundle', 14900, true, array['base_3page','pages_4_5','scheduled_unlock','bg_music','receiver_reply','passcode_lock','extend_1yr'])
on conflict (code) do nothing;

-- 3. CARDS TABLE (Letters & configuration)
create table if not exists cards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  share_slug text unique not null,
  title text not null default 'Untitled Letter',
  layout_order text not null default 'wish_first' check (layout_order in ('wish_first', 'memories_first')),
  pages_json jsonb not null default '{}'::jsonb,
  music_track_id text,
  passcode_hash text,
  passcode_failed_attempts integer not null default 0,
  passcode_locked_until timestamptz,
  unlocked_addons text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'paid', 'expired')),
  legal_hold boolean not null default false,
  disabled_reason text,
  disabled_at timestamptz,
  unlock_at timestamptz,
  published_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. MEDIA TABLE (Photos stored in R2)
create table if not exists media (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references cards(id) on delete cascade,
  page_index smallint not null check (page_index between 1 and 10),
  slot_type text not null check (slot_type in ('type_a', 'type_b')),
  r2_key text not null,
  created_at timestamptz not null default now()
);

-- 5. CARD REPLIES TABLE (Hearts & Notes from receivers)
create table if not exists card_replies (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references cards(id) on delete cascade,
  reaction text not null default 'heart',
  note text check (char_length(note) <= 240),
  created_at timestamptz not null default now()
);

-- 6. PAYMENTS TABLE (Razorpay transactions)
create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references cards(id) on delete restrict,
  owner_id uuid not null references profiles(id),
  razorpay_order_id text unique not null,
  razorpay_payment_id text unique,
  requested_addons text[] not null,
  amount_paise integer not null,
  status text not null default 'created' check (status in ('created', 'paid', 'failed', 'refunded')),
  refund_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. GRIEVANCE TICKETS TABLE (IT Rules / Takedown compliance)
create table if not exists grievance_tickets (
  id uuid primary key default gen_random_uuid(),
  card_slug text,
  category text not null check (category in ('ncii', 'govt_order', 'copyright', 'consumer', 'other')),
  complainant_email text not null,
  details text not null,
  status text not null default 'received' check (status in ('received', 'under_review', 'resolved', 'rejected')),
  sla_deadline timestamptz not null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- 8. SECURITY LOGS TABLE (CERT-In 180-day log requirement)
create table if not exists security_logs (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  actor_id uuid,
  details jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);

-- RLS POLICIES (Row Level Security)
alter table profiles enable row level security;
alter table cards enable row level security;
alter table media enable row level security;
alter table card_replies enable row level security;
alter table payments enable row level security;

-- Profiles: Users can read and update their own profile
create policy "Users can view own profile" on profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);

-- Cards: Senders can read/update/delete their own cards
create policy "Senders can view own cards" on cards for select using (auth.uid() = owner_id);
create policy "Senders can insert own cards" on cards for insert with check (auth.uid() = owner_id);
create policy "Senders can update own cards" on cards for update using (auth.uid() = owner_id);
create policy "Senders can delete own cards" on cards for delete using (auth.uid() = owner_id);

-- Secure Public Card Access RPC (For receivers, hides private data if locked/expired)
create or replace function get_public_card(p_slug text, p_passcode text default null)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_card record;
  v_now timestamptz := now();
begin
  select * into v_card from cards where share_slug = p_slug;

  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;

  if v_card.legal_hold or v_card.disabled_at is not null then
    return jsonb_build_object('status', 'disabled', 'reason', 'This letter is unavailable.');
  end if;

  if v_card.unlock_at is not null and v_now < v_card.unlock_at then
    return jsonb_build_object(
      'status', 'locked',
      'unlock_at', v_card.unlock_at,
      'title', v_card.title
    );
  end if;

  if v_card.expires_at is not null and v_now > v_card.expires_at then
    return jsonb_build_object('status', 'expired');
  end if;

  -- Passcode check if passcode addon unlocked
  -- For 4-digit PINs, use simple string comparison (sufficient for low-entropy PINs)
  if 'passcode_lock' = any(v_card.unlocked_addons) and v_card.passcode_hash is not null then
    if p_passcode is null or p_passcode != v_card.passcode_hash then
      return jsonb_build_object('status', 'passcode_required');
    end if;
  end if;

  -- Return public card content
  return jsonb_build_object(
    'status', 'unlocked',
    'title', v_card.title,
    'layout_order', v_card.layout_order,
    'pages_json', v_card.pages_json,
    'music_track_id', v_card.music_track_id,
    'unlocked_addons', v_card.unlocked_addons
  );
end;
$$;
