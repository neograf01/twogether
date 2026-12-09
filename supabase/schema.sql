-- Twogether: esquema inicial para Supabase.
-- Ejecutar una sola vez en Supabase > SQL Editor. No contiene claves.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  city text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, display_name)
    values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''))
    on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_auth_user();

create table if not exists public.couple_spaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.couple_members (
  couple_id uuid not null references public.couple_spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (couple_id, user_id),
  unique (user_id)
);

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couple_spaces(id) on delete cascade,
  token_hash text not null unique,
  created_by uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  accepted_by uuid references auth.users(id) on delete set null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.private_memories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  memory_date date not null default current_date,
  media_paths text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.shared_memories (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couple_spaces(id) on delete cascade,
  author_id uuid not null default auth.uid() references auth.users(id) on delete restrict,
  title text not null,
  description text not null default '',
  memory_date date not null default current_date,
  media_paths text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.shared_calendars (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couple_spaces(id) on delete cascade,
  author_id uuid not null default auth.uid() references auth.users(id) on delete restrict,
  title text not null,
  start_date date not null,
  end_date date not null,
  final_title text not null default 'La sorpresa final',
  final_message text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date and end_date <= start_date + 30)
);

create table if not exists public.calendar_days (
  id uuid primary key default gen_random_uuid(),
  calendar_id uuid not null references public.shared_calendars(id) on delete cascade,
  couple_id uuid not null references public.couple_spaces(id) on delete cascade,
  day_date date not null,
  title text not null,
  message text not null,
  media_paths text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (calendar_id, day_date)
);

create table if not exists public.activity_log (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couple_spaces(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  summary text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists shared_memories_couple_date_idx on public.shared_memories(couple_id, memory_date desc);
create index if not exists shared_calendars_couple_date_idx on public.shared_calendars(couple_id, start_date);
create index if not exists activity_log_couple_time_idx on public.activity_log(couple_id, created_at desc);
create index if not exists invitations_expiry_idx on public.invitations(expires_at);

create or replace function public.is_couple_member(target_couple uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.couple_members m
    where m.couple_id = target_couple and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_member_for_storage(target_couple text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.couple_members m
    where m.couple_id::text = target_couple and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.create_couple_space(space_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare new_couple uuid;
begin
  if auth.uid() is null then raise exception 'Debes iniciar sesión.'; end if;
  if exists (select 1 from public.couple_members where user_id = auth.uid()) then
    raise exception 'Esta cuenta ya pertenece a un espacio de pareja.';
  end if;
  insert into public.couple_spaces(name, created_by)
    values (left(nullif(trim(space_name), ''), 80), auth.uid()) returning id into new_couple;
  if (select name from public.couple_spaces where id = new_couple) is null then
    raise exception 'El espacio necesita un nombre.';
  end if;
  insert into public.couple_members(couple_id, user_id, role) values (new_couple, auth.uid(), 'owner');
  insert into public.activity_log(couple_id, actor_id, action, entity_type, entity_id, summary)
    values (new_couple, auth.uid(), 'created', 'couple_space', new_couple, 'creó el espacio de pareja');
  return new_couple;
end;
$$;

create or replace function public.create_couple_invite(target_couple uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare invite_token text; member_total integer;
begin
  if auth.uid() is null or not public.is_couple_member(target_couple) then raise exception 'No tienes acceso a este espacio.'; end if;
  perform 1 from public.couple_spaces where id = target_couple for update;
  select count(*) into member_total from public.couple_members where couple_id = target_couple;
  if member_total >= 2 then raise exception 'El espacio ya tiene dos integrantes.'; end if;
  invite_token := encode(extensions.gen_random_bytes(32), 'hex');
  update public.invitations set revoked_at = now() where couple_id = target_couple and accepted_at is null and revoked_at is null;
  insert into public.invitations(couple_id, token_hash, created_by, expires_at)
    values (target_couple, encode(extensions.digest(invite_token, 'sha256'), 'hex'), auth.uid(), now() + interval '48 hours');
  return invite_token;
end;
$$;

create or replace function public.accept_couple_invite(invite_token text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare invite_row public.invitations%rowtype; member_total integer;
begin
  if auth.uid() is null then raise exception 'Debes iniciar sesión antes de aceptar.'; end if;
  if invite_token is null or length(invite_token) < 40 then raise exception 'La invitación no es válida.'; end if;
  select * into invite_row from public.invitations
    where token_hash = encode(extensions.digest(invite_token, 'sha256'), 'hex')
    for update;
  if not found or invite_row.accepted_at is not null or invite_row.revoked_at is not null or invite_row.expires_at <= now() then
    raise exception 'La invitación no es válida o venció.';
  end if;
  if invite_row.created_by = auth.uid() then raise exception 'No puedes aceptar tu propia invitación.'; end if;
  perform 1 from public.couple_spaces where id = invite_row.couple_id for update;
  if exists (select 1 from public.couple_members where user_id = auth.uid()) then
    raise exception 'Esta cuenta ya pertenece a un espacio de pareja.';
  end if;
  select count(*) into member_total from public.couple_members where couple_id = invite_row.couple_id;
  if member_total >= 2 then raise exception 'El espacio ya tiene dos integrantes.'; end if;
  insert into public.couple_members(couple_id, user_id, role) values (invite_row.couple_id, auth.uid(), 'member');
  update public.invitations set accepted_by = auth.uid(), accepted_at = now() where id = invite_row.id;
  insert into public.activity_log(couple_id, actor_id, action, entity_type, entity_id, summary)
    values (invite_row.couple_id, auth.uid(), 'joined', 'couple_space', invite_row.couple_id, 'se unió al espacio de pareja');
  return invite_row.couple_id;
end;
$$;

create or replace function public.log_shared_activity()
returns trigger language plpgsql security definer set search_path = '' as $$
declare target_couple uuid; target_id uuid; target_title text; operation text;
begin
  operation := lower(tg_op);
  if tg_op = 'DELETE' then target_id := old.id; target_title := old.title; target_couple := old.couple_id;
  elsif tg_table_name = 'calendar_days' then
    target_id := new.id; target_title := new.title; target_couple := new.couple_id;
  else target_id := new.id; target_title := new.title; target_couple := new.couple_id;
  end if;
  insert into public.activity_log(couple_id, actor_id, action, entity_type, entity_id, summary)
    values (target_couple, auth.uid(), operation, tg_table_name, target_id,
      case operation when 'insert' then 'agregó ' when 'update' then 'modificó ' else 'eliminó ' end || left(coalesce(target_title, 'un elemento'), 100));
  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;

drop trigger if exists shared_memories_activity on public.shared_memories;
create trigger shared_memories_activity after insert or update or delete on public.shared_memories for each row execute function public.log_shared_activity();
drop trigger if exists shared_calendars_activity on public.shared_calendars;
create trigger shared_calendars_activity after insert or update or delete on public.shared_calendars for each row execute function public.log_shared_activity();
drop trigger if exists calendar_days_activity on public.calendar_days;
create trigger calendar_days_activity after insert or update or delete on public.calendar_days for each row execute function public.log_shared_activity();

alter table public.profiles enable row level security;
alter table public.couple_spaces enable row level security;
alter table public.couple_members enable row level security;
alter table public.invitations enable row level security;
alter table public.private_memories enable row level security;
alter table public.shared_memories enable row level security;
alter table public.shared_calendars enable row level security;
alter table public.calendar_days enable row level security;
alter table public.activity_log enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.couple_spaces, public.couple_members, public.invitations to authenticated;
grant select, insert, update, delete on public.private_memories to authenticated;
grant select, insert, update, delete on public.shared_memories, public.shared_calendars, public.calendar_days to authenticated;
grant select on public.activity_log to authenticated;

drop policy if exists "profile owner or partner can read" on public.profiles;
create policy "profile owner or partner can read" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or exists (
    select 1 from public.couple_members mine join public.couple_members theirs on theirs.couple_id = mine.couple_id
    where mine.user_id = (select auth.uid()) and theirs.user_id = profiles.id
  ));
drop policy if exists "profile owner inserts" on public.profiles;
create policy "profile owner inserts" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists "profile owner updates" on public.profiles;
create policy "profile owner updates" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "couple members read their space" on public.couple_spaces;
create policy "couple members read their space" on public.couple_spaces for select to authenticated using (public.is_couple_member(id));
drop policy if exists "members read membership list" on public.couple_members;
create policy "members read membership list" on public.couple_members for select to authenticated using (public.is_couple_member(couple_id));
revoke insert, update, delete on public.couple_members from authenticated;

drop policy if exists "invite creator reads own invites" on public.invitations;
create policy "invite creator reads own invites" on public.invitations for select to authenticated using (created_by = (select auth.uid()));
revoke insert, update, delete on public.invitations from authenticated;

drop policy if exists "owner manages private memories" on public.private_memories;
create policy "owner manages private memories" on public.private_memories for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
drop policy if exists "members read shared memories" on public.shared_memories;
create policy "members read shared memories" on public.shared_memories for select to authenticated using (public.is_couple_member(couple_id));
drop policy if exists "members add shared memories" on public.shared_memories;
create policy "members add shared memories" on public.shared_memories for insert to authenticated with check (public.is_couple_member(couple_id) and author_id = (select auth.uid()));
drop policy if exists "authors edit shared memories" on public.shared_memories;
create policy "authors edit shared memories" on public.shared_memories for update to authenticated using (author_id = (select auth.uid()) and public.is_couple_member(couple_id)) with check (author_id = (select auth.uid()) and public.is_couple_member(couple_id));
drop policy if exists "authors delete shared memories" on public.shared_memories;
create policy "authors delete shared memories" on public.shared_memories for delete to authenticated using (author_id = (select auth.uid()) and public.is_couple_member(couple_id));

drop policy if exists "members read shared calendars" on public.shared_calendars;
create policy "members read shared calendars" on public.shared_calendars for select to authenticated using (public.is_couple_member(couple_id));
drop policy if exists "members add shared calendars" on public.shared_calendars;
create policy "members add shared calendars" on public.shared_calendars for insert to authenticated with check (public.is_couple_member(couple_id) and author_id = (select auth.uid()));
drop policy if exists "authors edit shared calendars" on public.shared_calendars;
create policy "authors edit shared calendars" on public.shared_calendars for update to authenticated using (author_id = (select auth.uid()) and public.is_couple_member(couple_id)) with check (author_id = (select auth.uid()) and public.is_couple_member(couple_id));
drop policy if exists "authors delete shared calendars" on public.shared_calendars;
create policy "authors delete shared calendars" on public.shared_calendars for delete to authenticated using (author_id = (select auth.uid()) and public.is_couple_member(couple_id));

drop policy if exists "members read days in shared calendars" on public.calendar_days;
create policy "members read days in shared calendars" on public.calendar_days for select to authenticated
  using (exists (select 1 from public.shared_calendars c where c.id = calendar_days.calendar_id and c.couple_id = calendar_days.couple_id and public.is_couple_member(c.couple_id)));
drop policy if exists "calendar authors manage days" on public.calendar_days;
create policy "calendar authors manage days" on public.calendar_days for all to authenticated
  using (exists (select 1 from public.shared_calendars c where c.id = calendar_days.calendar_id and c.couple_id = calendar_days.couple_id and c.author_id = (select auth.uid()) and public.is_couple_member(c.couple_id)))
  with check (exists (select 1 from public.shared_calendars c where c.id = calendar_days.calendar_id and c.couple_id = calendar_days.couple_id and c.author_id = (select auth.uid()) and public.is_couple_member(c.couple_id)));

drop policy if exists "members read activity" on public.activity_log;
create policy "members read activity" on public.activity_log for select to authenticated using (public.is_couple_member(couple_id));
revoke insert, update, delete on public.activity_log from authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('twogether-media', 'twogether-media', false, 52428800,
  array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','audio/mpeg','audio/mp4','audio/ogg','audio/wav'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "members read authorized media" on storage.objects;
create policy "members read authorized media" on storage.objects for select to authenticated using (
  bucket_id = 'twogether-media' and (
    ((storage.foldername(name))[1] = 'private' and (storage.foldername(name))[2] = (select auth.uid())::text)
    or ((storage.foldername(name))[1] = 'shared' and public.is_member_for_storage((storage.foldername(name))[2]))
  )
);
drop policy if exists "members upload authorized media" on storage.objects;
create policy "members upload authorized media" on storage.objects for insert to authenticated with check (
  bucket_id = 'twogether-media' and (
    ((storage.foldername(name))[1] = 'private' and (storage.foldername(name))[2] = (select auth.uid())::text)
    or ((storage.foldername(name))[1] = 'shared' and (storage.foldername(name))[3] = (select auth.uid())::text and public.is_member_for_storage((storage.foldername(name))[2]))
  )
);
drop policy if exists "owners remove authorized media" on storage.objects;
create policy "owners remove authorized media" on storage.objects for delete to authenticated using (
  bucket_id = 'twogether-media' and (
    ((storage.foldername(name))[1] = 'private' and (storage.foldername(name))[2] = (select auth.uid())::text)
    or ((storage.foldername(name))[1] = 'shared' and (storage.foldername(name))[3] = (select auth.uid())::text and public.is_member_for_storage((storage.foldername(name))[2]))
  )
);
drop policy if exists "owners update authorized media" on storage.objects;
create policy "owners update authorized media" on storage.objects for update to authenticated using (
  bucket_id = 'twogether-media' and (
    ((storage.foldername(name))[1] = 'private' and (storage.foldername(name))[2] = (select auth.uid())::text)
    or ((storage.foldername(name))[1] = 'shared' and (storage.foldername(name))[3] = (select auth.uid())::text and public.is_member_for_storage((storage.foldername(name))[2]))
  )
) with check (
  bucket_id = 'twogether-media' and (
    ((storage.foldername(name))[1] = 'private' and (storage.foldername(name))[2] = (select auth.uid())::text)
    or ((storage.foldername(name))[1] = 'shared' and (storage.foldername(name))[3] = (select auth.uid())::text and public.is_member_for_storage((storage.foldername(name))[2]))
  )
);

do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'shared_memories') then alter publication supabase_realtime add table public.shared_memories; end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'shared_calendars') then alter publication supabase_realtime add table public.shared_calendars; end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'calendar_days') then alter publication supabase_realtime add table public.calendar_days; end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'activity_log') then alter publication supabase_realtime add table public.activity_log; end if;
  end if;
end $$;

grant execute on function public.is_couple_member(uuid) to authenticated;
grant execute on function public.is_member_for_storage(text) to authenticated;
grant execute on function public.create_couple_space(text) to authenticated;
grant execute on function public.create_couple_invite(uuid) to authenticated;
grant execute on function public.accept_couple_invite(text) to authenticated;
