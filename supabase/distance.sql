-- Migración aditiva de Distancia. Ejecutar en Supabase > SQL Editor.
-- Conserva couple_members y couple_spaces; no crea otra relación de pareja.
create table if not exists public.couple_locations (
  couple_id uuid not null references public.couple_spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  country_name text not null,
  region_code text,
  region_name text,
  city_id text not null,
  city_name text not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  updated_at timestamptz not null default now(),
  primary key (couple_id, user_id)
);
alter table public.couple_locations enable row level security;
grant select, insert, update, delete on public.couple_locations to authenticated;
drop policy if exists "couple members read locations" on public.couple_locations;
create policy "couple members read locations" on public.couple_locations for select to authenticated
  using (public.is_couple_member(couple_id));
drop policy if exists "members manage own location" on public.couple_locations;
create policy "members manage own location" on public.couple_locations for all to authenticated
  using (user_id = (select auth.uid()) and public.is_couple_member(couple_id))
  with check (user_id = (select auth.uid()) and public.is_couple_member(couple_id));
create or replace function public.log_couple_location_activity()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.activity_log(couple_id, actor_id, action, entity_type, entity_id, summary)
    values (new.couple_id, new.user_id, case when tg_op = 'INSERT' then 'added' else 'updated' end,
      'couple_location', new.user_id,
      case when tg_op = 'INSERT' then 'agregó su ubicación' else 'actualizó su ubicación' end);
  return new;
end;
$$;
drop trigger if exists couple_location_activity on public.couple_locations;
create trigger couple_location_activity after insert or update on public.couple_locations
  for each row execute function public.log_couple_location_activity();
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') and
     not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'couple_locations') then
    alter publication supabase_realtime add table public.couple_locations;
  end if;
end $$;
