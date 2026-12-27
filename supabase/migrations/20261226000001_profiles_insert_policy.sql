-- Fix: allow authenticated users to insert their own profile row.
-- Required for JIT self-healing in Editor.tsx when a new Google/OAuth user
-- logs in for the first time (no profile row exists yet).
-- Without this policy, profiles INSERT is blocked by RLS -> 403 Forbidden.

create policy "Users can insert own profile"
  on profiles
  for insert
  with check (auth.uid() = id);

-- Optional: auto-create a profile row whenever a new auth user signs up,
-- so foreign keys (cards.owner_id -> profiles.id) never dangle.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, role, is_adult_confirmed)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    'sender',
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
