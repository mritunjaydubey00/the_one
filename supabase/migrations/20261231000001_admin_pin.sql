-- Admin PIN & MFA for security operations (legalCompliance.md §4.3)

-- Add admin PIN hash column to profiles
alter table profiles
  add column if not exists admin_pin_hash text;

-- Verify admin PIN via bcrypt
create or replace function verify_admin_pin(p_user_id uuid, p_pin text)
returns boolean language plpgsql security definer as $$
declare
  v_hash text;
begin
  select admin_pin_hash into v_hash from profiles where id = p_user_id;
  if v_hash is null then return false; end if;
  return crypt(p_pin, v_hash) = v_hash;
end;
$$;
grant execute on function public.verify_admin_pin(uuid, text) to authenticated;

-- Set admin PIN helper (for admin self-service)
create or replace function set_admin_pin(p_user_id uuid, p_pin text)
returns void language plpgsql security definer as $$
begin
  if length(p_pin) != 4 or p_pin !~ '^\d{4}$' then
    raise exception 'PIN must be 4 digits';
  end if;
  update profiles set admin_pin_hash = crypt(p_pin, gen_salt('bf')) where id = p_user_id;
end;
$$;
grant execute on function public.set_admin_pin(uuid, text) to authenticated;