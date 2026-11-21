create table if not exists public.agenda_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  title text not null,
  description text not null default '',
  location text not null default '',
  completed boolean not null default false,
  date_key date not null,
  start_time text not null,
  color text not null,
  tone text not null,
  reminder text not null,
  reminder_custom_at timestamptz,
  recurrence text not null default 'none',
  recurrence_interval integer not null default 1,
  recurrence_weekdays integer[] not null default '{}'::integer[],
  recurrence_end_date date,
  recurrence_skipped_dates date[] not null default '{}'::date[],
  category text not null default 'personal',
  notification_id text,
  deleted_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.agenda_events
add column if not exists user_id uuid references auth.users(id) on delete cascade;

alter table public.agenda_events
add column if not exists id text;

alter table public.agenda_events
add column if not exists location text not null default '';

alter table public.agenda_events
add column if not exists completed boolean not null default false;

alter table public.agenda_events
add column if not exists recurrence_interval integer not null default 1;

alter table public.agenda_events
add column if not exists reminder_custom_at timestamptz;

alter table public.agenda_events
add column if not exists recurrence_weekdays integer[] not null default '{}'::integer[];

alter table public.agenda_events
add column if not exists recurrence_end_date date;

alter table public.agenda_events
add column if not exists recurrence_skipped_dates date[] not null default '{}'::date[];

alter table public.agenda_events
add column if not exists deleted_at timestamptz;

update public.agenda_events
set recurrence_interval = 1
where recurrence_interval is null;

update public.agenda_events
set recurrence_weekdays = '{}'::integer[]
where recurrence_weekdays is null;

update public.agenda_events
set recurrence_skipped_dates = '{}'::date[]
where recurrence_skipped_dates is null;

alter table public.agenda_events enable row level security;

drop policy if exists "Public agenda events read" on public.agenda_events;
drop policy if exists "Public agenda events insert" on public.agenda_events;
drop policy if exists "Public agenda events update" on public.agenda_events;
drop policy if exists "Public agenda events delete" on public.agenda_events;
drop policy if exists "Users can read own agenda events" on public.agenda_events;
drop policy if exists "Users can insert own agenda events" on public.agenda_events;
drop policy if exists "Users can update own agenda events" on public.agenda_events;
drop policy if exists "Users can delete own agenda events" on public.agenda_events;

create policy "Users can read own agenda events"
on public.agenda_events for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can insert own agenda events"
on public.agenda_events for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Users can update own agenda events"
on public.agenda_events for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete own agenda events"
on public.agenda_events for delete
to authenticated
using (auth.uid() = user_id);

create or replace function public.set_agenda_events_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_agenda_events_updated_at on public.agenda_events;

create trigger set_agenda_events_updated_at
before update on public.agenda_events
for each row
execute function public.set_agenda_events_updated_at();

alter table public.agenda_events drop column if exists end_time;

alter table if exists public.agenda_event_tasks
drop constraint if exists agenda_event_tasks_event_id_fkey;

alter table if exists public.agenda_event_tasks
drop constraint if exists agenda_event_tasks_event_owner_fkey;

alter table public.agenda_events
drop constraint if exists agenda_events_pkey;

alter table public.agenda_events
  alter column user_id set not null,
  alter column id set not null,
  add constraint agenda_events_pkey primary key (user_id, id);

alter table public.agenda_events
  alter column description set default '',
  alter column location set default '',
  alter column completed set default false,
  alter column recurrence set default 'none',
  alter column recurrence_interval set default 1,
  alter column recurrence_interval set not null,
  alter column recurrence_weekdays set default '{}'::integer[],
  alter column recurrence_weekdays set not null,
  alter column recurrence_skipped_dates set default '{}'::date[],
  alter column recurrence_skipped_dates set not null,
  alter column category set default 'personal';

-- Validaciones suaves para evitar datos raros desde la app.
alter table public.agenda_events
  drop constraint if exists agenda_events_recurrence_check,
  add constraint agenda_events_recurrence_check
  check (recurrence in ('none', 'daily', 'weekly', 'monthly'));

alter table public.agenda_events
  drop constraint if exists agenda_events_category_check;

alter table public.agenda_events
  alter column category set not null;

alter table public.agenda_events
  drop constraint if exists agenda_events_recurrence_interval_check,
  add constraint agenda_events_recurrence_interval_check
  check (recurrence_interval between 1 and 365);

alter table public.agenda_events
  drop constraint if exists agenda_events_recurrence_weekdays_check,
  add constraint agenda_events_recurrence_weekdays_check
  check (recurrence_weekdays <@ array[0,1,2,3,4,5,6]);

alter table public.agenda_events
  drop constraint if exists agenda_events_recurrence_skipped_dates_size_check,
  add constraint agenda_events_recurrence_skipped_dates_size_check
  check (cardinality(recurrence_skipped_dates) <= 750);

-- La app guarda horas tipo HH:mm.
alter table public.agenda_events
  drop constraint if exists agenda_events_start_time_format_check,
  add constraint agenda_events_start_time_format_check
  check (start_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');

-- Índices útiles para cargar eventos del usuario por fecha y estado.
create index if not exists agenda_events_user_date_idx
on public.agenda_events (user_id, date_key);

create index if not exists agenda_events_user_date_time_idx
on public.agenda_events (user_id, date_key, start_time);

create index if not exists agenda_events_user_completed_idx
on public.agenda_events (user_id, completed);

create index if not exists agenda_events_user_category_idx
on public.agenda_events (user_id, category);

create index if not exists agenda_events_user_deleted_idx
on public.agenda_events (user_id, deleted_at);

create table if not exists public.agenda_categories (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  label text not null,
  icon text not null default 'pricetag-outline',
  color text not null default '#FF4D6D',
  tone text not null default '#FFE7EC',
  sort_order integer not null default 999,
  is_default boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.agenda_categories
  alter column color set default '#FF4D6D',
  alter column tone set default '#FFE7EC';

alter table public.agenda_categories enable row level security;

drop policy if exists "Users can read own agenda categories" on public.agenda_categories;
drop policy if exists "Users can insert own agenda categories" on public.agenda_categories;
drop policy if exists "Users can update own agenda categories" on public.agenda_categories;
drop policy if exists "Users can delete own agenda categories" on public.agenda_categories;

create policy "Users can read own agenda categories"
on public.agenda_categories for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can insert own agenda categories"
on public.agenda_categories for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Users can update own agenda categories"
on public.agenda_categories for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete own agenda categories"
on public.agenda_categories for delete
to authenticated
using (auth.uid() = user_id);

create or replace function public.set_agenda_categories_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_agenda_categories_updated_at on public.agenda_categories;

create trigger set_agenda_categories_updated_at
before update on public.agenda_categories
for each row
execute function public.set_agenda_categories_updated_at();

create index if not exists agenda_categories_user_sort_idx
on public.agenda_categories (user_id, sort_order);

create table if not exists public.agenda_event_tasks (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  event_id text not null,
  title text not null,
  completed boolean not null default false,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.agenda_event_tasks
add column if not exists user_id uuid references auth.users(id) on delete cascade;

alter table public.agenda_event_tasks
add column if not exists event_id text;

alter table public.agenda_event_tasks
add column if not exists title text not null default '';

alter table public.agenda_event_tasks
add column if not exists completed boolean not null default false;

alter table public.agenda_event_tasks
add column if not exists sort_order integer not null default 0;

update public.agenda_event_tasks
set completed = false
where completed is null;

update public.agenda_event_tasks
set sort_order = 0
where sort_order is null;

alter table public.agenda_event_tasks enable row level security;

drop policy if exists "Users can read own agenda event tasks" on public.agenda_event_tasks;
drop policy if exists "Users can insert own agenda event tasks" on public.agenda_event_tasks;
drop policy if exists "Users can update own agenda event tasks" on public.agenda_event_tasks;
drop policy if exists "Users can delete own agenda event tasks" on public.agenda_event_tasks;

create policy "Users can read own agenda event tasks"
on public.agenda_event_tasks for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can insert own agenda event tasks"
on public.agenda_event_tasks for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Users can update own agenda event tasks"
on public.agenda_event_tasks for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete own agenda event tasks"
on public.agenda_event_tasks for delete
to authenticated
using (auth.uid() = user_id);

create or replace function public.set_agenda_event_tasks_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_agenda_event_tasks_updated_at on public.agenda_event_tasks;

create trigger set_agenda_event_tasks_updated_at
before update on public.agenda_event_tasks
for each row
execute function public.set_agenda_event_tasks_updated_at();

alter table public.agenda_event_tasks
  alter column title set not null,
  alter column user_id set not null,
  alter column id set not null,
  alter column event_id set not null,
  alter column title set default '',
  alter column completed set default false,
  alter column completed set not null,
  alter column sort_order set default 0,
  alter column sort_order set not null;

alter table public.agenda_event_tasks
drop constraint if exists agenda_event_tasks_event_id_fkey;

alter table public.agenda_event_tasks
drop constraint if exists agenda_event_tasks_event_owner_fkey;

alter table public.agenda_event_tasks
  add constraint agenda_event_tasks_event_owner_fkey
  foreign key (user_id, event_id)
  references public.agenda_events (user_id, id)
  on delete cascade;

create index if not exists agenda_event_tasks_user_event_idx
on public.agenda_event_tasks (user_id, event_id, sort_order);

create table if not exists public.agenda_event_templates (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  label text not null,
  title text not null,
  description text not null default '',
  location text not null default '',
  reminder text not null default '15 min antes',
  start_time text,
  category_id text not null default 'personal',
  icon text not null default 'albums-outline',
  tasks text[] not null default '{}'::text[],
  sort_order integer not null default 999,
  is_default boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.agenda_event_templates enable row level security;

drop policy if exists "Users can read own agenda event templates" on public.agenda_event_templates;
drop policy if exists "Users can insert own agenda event templates" on public.agenda_event_templates;
drop policy if exists "Users can update own agenda event templates" on public.agenda_event_templates;
drop policy if exists "Users can delete own agenda event templates" on public.agenda_event_templates;

create policy "Users can read own agenda event templates"
on public.agenda_event_templates for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can insert own agenda event templates"
on public.agenda_event_templates for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Users can update own agenda event templates"
on public.agenda_event_templates for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete own agenda event templates"
on public.agenda_event_templates for delete
to authenticated
using (auth.uid() = user_id);

create or replace function public.set_agenda_event_templates_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_agenda_event_templates_updated_at on public.agenda_event_templates;

create trigger set_agenda_event_templates_updated_at
before update on public.agenda_event_templates
for each row
execute function public.set_agenda_event_templates_updated_at();

alter table public.agenda_event_templates
  alter column description set default '',
  alter column location set default '',
  alter column reminder set default '15 min antes',
  alter column category_id set default 'personal',
  alter column icon set default 'albums-outline',
  alter column tasks set default '{}'::text[],
  alter column tasks set not null,
  alter column sort_order set default 999,
  alter column sort_order set not null,
  alter column is_default set default false,
  alter column is_default set not null;

create index if not exists agenda_event_templates_user_sort_idx
on public.agenda_event_templates (user_id, sort_order);

create table if not exists public.agenda_habits (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  title text not null,
  icon text not null default 'checkmark-circle-outline',
  color text not null default '#00A884',
  tone text not null default '#DDF8F1',
  frequency text not null default 'daily',
  weekdays integer[] not null default '{}'::integer[],
  completed_dates text[] not null default '{}'::text[],
  sort_order integer not null default 999,
  archived boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.agenda_habits
add column if not exists user_id uuid references auth.users(id) on delete cascade;

alter table public.agenda_habits
add column if not exists title text not null default '';

alter table public.agenda_habits
add column if not exists icon text not null default 'checkmark-circle-outline';

alter table public.agenda_habits
add column if not exists color text not null default '#00A884';

alter table public.agenda_habits
add column if not exists tone text not null default '#DDF8F1';

alter table public.agenda_habits
add column if not exists frequency text not null default 'daily';

alter table public.agenda_habits
add column if not exists weekdays integer[] not null default '{}'::integer[];

alter table public.agenda_habits
add column if not exists completed_dates text[] not null default '{}'::text[];

alter table public.agenda_habits
add column if not exists sort_order integer not null default 999;

alter table public.agenda_habits
add column if not exists archived boolean not null default false;

update public.agenda_habits
set weekdays = '{}'::integer[]
where weekdays is null;

update public.agenda_habits
set completed_dates = '{}'::text[]
where completed_dates is null;

update public.agenda_habits
set archived = false
where archived is null;

alter table public.agenda_habits enable row level security;

drop policy if exists "Users can read own agenda habits" on public.agenda_habits;
drop policy if exists "Users can insert own agenda habits" on public.agenda_habits;
drop policy if exists "Users can update own agenda habits" on public.agenda_habits;
drop policy if exists "Users can delete own agenda habits" on public.agenda_habits;

create policy "Users can read own agenda habits"
on public.agenda_habits for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can insert own agenda habits"
on public.agenda_habits for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Users can update own agenda habits"
on public.agenda_habits for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete own agenda habits"
on public.agenda_habits for delete
to authenticated
using (auth.uid() = user_id);

create or replace function public.set_agenda_habits_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_agenda_habits_updated_at on public.agenda_habits;

create trigger set_agenda_habits_updated_at
before update on public.agenda_habits
for each row
execute function public.set_agenda_habits_updated_at();

alter table public.agenda_habits
  alter column user_id set not null,
  alter column id set not null,
  alter column title set not null,
  alter column title set default '',
  alter column icon set default 'checkmark-circle-outline',
  alter column icon set not null,
  alter column color set default '#00A884',
  alter column color set not null,
  alter column tone set default '#DDF8F1',
  alter column tone set not null,
  alter column frequency set default 'daily',
  alter column frequency set not null,
  alter column weekdays set default '{}'::integer[],
  alter column weekdays set not null,
  alter column completed_dates set default '{}'::text[],
  alter column completed_dates set not null,
  alter column sort_order set default 999,
  alter column sort_order set not null,
  alter column archived set default false,
  alter column archived set not null;

alter table public.agenda_habits
  drop constraint if exists agenda_habits_frequency_check,
  add constraint agenda_habits_frequency_check
  check (frequency in ('daily', 'weekdays', 'custom'));

alter table public.agenda_habits
  drop constraint if exists agenda_habits_weekdays_check,
  add constraint agenda_habits_weekdays_check
  check (weekdays <@ array[0,1,2,3,4,5,6]);

create index if not exists agenda_habits_user_sort_idx
on public.agenda_habits (user_id, sort_order);

-- Agenda compartida - fase 1.
-- Este bloque es aditivo para datos: crea invitaciones y miembros.
-- Tambien sustituye las politicas RLS de eventos, tareas y categorias para
-- permitir que una agenda pueda leerse o editarse por miembros autorizados.
create extension if not exists pgcrypto;

create table if not exists public.agenda_share_memberships (
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  owner_email text not null default '',
  member_user_id uuid not null references auth.users(id) on delete cascade,
  member_email text not null default '',
  role text not null default 'editor',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (owner_user_id, member_user_id),
  constraint agenda_share_memberships_not_self_check
    check (owner_user_id <> member_user_id),
  constraint agenda_share_memberships_owner_email_lower_check
    check (owner_email = lower(owner_email)),
  constraint agenda_share_memberships_member_email_lower_check
    check (member_email = lower(member_email)),
  constraint agenda_share_memberships_role_check
    check (role in ('viewer', 'editor'))
);

create table if not exists public.agenda_share_invites (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  owner_email text not null default '',
  invitee_email text not null,
  role text not null default 'editor',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  accepted_by uuid references auth.users(id) on delete set null,
  revoked_at timestamptz,
  constraint agenda_share_invites_owner_email_lower_check
    check (owner_email = lower(owner_email)),
  constraint agenda_share_invites_email_lower_check
    check (invitee_email = lower(invitee_email)),
  constraint agenda_share_invites_role_check
    check (role in ('viewer', 'editor'))
);

alter table public.agenda_share_memberships
add column if not exists owner_email text not null default '';

alter table public.agenda_share_memberships
add column if not exists member_email text not null default '';

alter table public.agenda_share_invites
add column if not exists owner_email text not null default '';

alter table public.agenda_share_memberships
  drop constraint if exists agenda_share_memberships_owner_email_lower_check,
  add constraint agenda_share_memberships_owner_email_lower_check
  check (owner_email = lower(owner_email));

alter table public.agenda_share_memberships
  drop constraint if exists agenda_share_memberships_member_email_lower_check,
  add constraint agenda_share_memberships_member_email_lower_check
  check (member_email = lower(member_email));

alter table public.agenda_share_invites
  drop constraint if exists agenda_share_invites_owner_email_lower_check,
  add constraint agenda_share_invites_owner_email_lower_check
  check (owner_email = lower(owner_email));

grant select, insert, update, delete on public.agenda_share_memberships
to authenticated;

grant select, insert, update, delete on public.agenda_share_invites
to authenticated;

create index if not exists agenda_share_invites_owner_email_pending_idx
on public.agenda_share_invites (owner_user_id, invitee_email)
where accepted_at is null and revoked_at is null;

create index if not exists agenda_share_memberships_member_idx
on public.agenda_share_memberships (member_user_id);

create index if not exists agenda_share_invites_invitee_email_idx
on public.agenda_share_invites (invitee_email)
where accepted_at is null and revoked_at is null;

create or replace function public.set_agenda_share_memberships_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_agenda_share_memberships_updated_at
on public.agenda_share_memberships;

create trigger set_agenda_share_memberships_updated_at
before update on public.agenda_share_memberships
for each row
execute function public.set_agenda_share_memberships_updated_at();

create or replace function public.set_agenda_share_invites_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_agenda_share_invites_updated_at
on public.agenda_share_invites;

create trigger set_agenda_share_invites_updated_at
before update on public.agenda_share_invites
for each row
execute function public.set_agenda_share_invites_updated_at();

create or replace function public.can_read_shared_agenda(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    auth.uid() = target_user_id
    or exists (
      select 1
      from public.agenda_share_memberships membership
      where membership.owner_user_id = target_user_id
        and membership.member_user_id = auth.uid()
    );
$$;

create or replace function public.can_write_shared_agenda(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    auth.uid() = target_user_id
    or exists (
      select 1
      from public.agenda_share_memberships membership
      where membership.owner_user_id = target_user_id
        and membership.member_user_id = auth.uid()
        and membership.role = 'editor'
    );
$$;

create or replace function public.accept_agenda_share_invite(invite_id uuid)
returns table (
  shared_owner_user_id uuid,
  shared_member_user_id uuid,
  shared_role text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid := auth.uid();
  current_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  invite_record public.agenda_share_invites%rowtype;
begin
  if current_user_id is null or current_email = '' then
    raise exception 'not_authenticated';
  end if;

  select *
  into invite_record
  from public.agenda_share_invites invite
  where invite.id = invite_id
    and invite.invitee_email = current_email
    and invite.accepted_at is null
    and invite.revoked_at is null
    and invite.expires_at > now()
  for update;

  if not found then
    raise exception 'invalid_or_expired_invite';
  end if;

  if invite_record.owner_user_id = current_user_id then
    raise exception 'owner_cannot_accept_own_invite';
  end if;

  insert into public.agenda_share_memberships (
    owner_user_id,
    owner_email,
    member_user_id,
    member_email,
    role
  )
  values (
    invite_record.owner_user_id,
    invite_record.owner_email,
    current_user_id,
    current_email,
    invite_record.role
  )
  on conflict (owner_user_id, member_user_id)
  do update set
    owner_email = excluded.owner_email,
    member_email = excluded.member_email,
    role = excluded.role,
    updated_at = now();

  update public.agenda_share_invites
  set
    accepted_at = now(),
    accepted_by = current_user_id,
    updated_at = now()
  where id = invite_record.id;

  return query
  select invite_record.owner_user_id, current_user_id, invite_record.role;
end;
$$;

revoke all on function public.accept_agenda_share_invite(uuid) from public;
grant execute on function public.accept_agenda_share_invite(uuid)
to authenticated;

alter table public.agenda_share_memberships enable row level security;
alter table public.agenda_share_invites enable row level security;

drop policy if exists "Users can read own agenda share memberships"
on public.agenda_share_memberships;
drop policy if exists "Owners can insert agenda share memberships"
on public.agenda_share_memberships;
drop policy if exists "Owners can update agenda share memberships"
on public.agenda_share_memberships;
drop policy if exists "Owners can delete agenda share memberships"
on public.agenda_share_memberships;

create policy "Users can read own agenda share memberships"
on public.agenda_share_memberships for select
to authenticated
using (auth.uid() = owner_user_id or auth.uid() = member_user_id);

create policy "Owners can insert agenda share memberships"
on public.agenda_share_memberships for insert
to authenticated
with check (
  auth.uid() = owner_user_id
  and owner_email = lower(coalesce(auth.jwt() ->> 'email', ''))
  and member_email = lower(member_email)
);

create policy "Owners can update agenda share memberships"
on public.agenda_share_memberships for update
to authenticated
using (auth.uid() = owner_user_id)
with check (
  auth.uid() = owner_user_id
  and owner_email = lower(owner_email)
  and member_email = lower(member_email)
);

create policy "Owners can delete agenda share memberships"
on public.agenda_share_memberships for delete
to authenticated
using (auth.uid() = owner_user_id);

drop policy if exists "Users can read own agenda share invites"
on public.agenda_share_invites;
drop policy if exists "Owners can insert agenda share invites"
on public.agenda_share_invites;
drop policy if exists "Owners can update agenda share invites"
on public.agenda_share_invites;
drop policy if exists "Owners can delete agenda share invites"
on public.agenda_share_invites;

create policy "Users can read own agenda share invites"
on public.agenda_share_invites for select
to authenticated
using (
  auth.uid() = owner_user_id
  or lower(coalesce(auth.jwt() ->> 'email', '')) = invitee_email
);

create policy "Owners can insert agenda share invites"
on public.agenda_share_invites for insert
to authenticated
with check (
  auth.uid() = owner_user_id
  and owner_email = lower(coalesce(auth.jwt() ->> 'email', ''))
  and invitee_email = lower(invitee_email)
  and invitee_email <> owner_email
);

create policy "Owners can update agenda share invites"
on public.agenda_share_invites for update
to authenticated
using (auth.uid() = owner_user_id)
with check (
  auth.uid() = owner_user_id
  and owner_email = lower(owner_email)
  and invitee_email = lower(invitee_email)
  and invitee_email <> owner_email
);

create policy "Owners can delete agenda share invites"
on public.agenda_share_invites for delete
to authenticated
using (auth.uid() = owner_user_id);

drop policy if exists "Users can read own agenda events" on public.agenda_events;
drop policy if exists "Users can insert own agenda events" on public.agenda_events;
drop policy if exists "Users can update own agenda events" on public.agenda_events;
drop policy if exists "Users can delete own agenda events" on public.agenda_events;
drop policy if exists "Users can read shared agenda events" on public.agenda_events;
drop policy if exists "Editors can insert shared agenda events" on public.agenda_events;
drop policy if exists "Editors can update shared agenda events" on public.agenda_events;
drop policy if exists "Editors can delete shared agenda events" on public.agenda_events;

create policy "Users can read shared agenda events"
on public.agenda_events for select
to authenticated
using (public.can_read_shared_agenda(user_id));

create policy "Editors can insert shared agenda events"
on public.agenda_events for insert
to authenticated
with check (public.can_write_shared_agenda(user_id));

create policy "Editors can update shared agenda events"
on public.agenda_events for update
to authenticated
using (public.can_write_shared_agenda(user_id))
with check (public.can_write_shared_agenda(user_id));

create policy "Editors can delete shared agenda events"
on public.agenda_events for delete
to authenticated
using (public.can_write_shared_agenda(user_id));

drop policy if exists "Users can read own agenda event tasks" on public.agenda_event_tasks;
drop policy if exists "Users can insert own agenda event tasks" on public.agenda_event_tasks;
drop policy if exists "Users can update own agenda event tasks" on public.agenda_event_tasks;
drop policy if exists "Users can delete own agenda event tasks" on public.agenda_event_tasks;
drop policy if exists "Users can read shared agenda event tasks" on public.agenda_event_tasks;
drop policy if exists "Editors can insert shared agenda event tasks" on public.agenda_event_tasks;
drop policy if exists "Editors can update shared agenda event tasks" on public.agenda_event_tasks;
drop policy if exists "Editors can delete shared agenda event tasks" on public.agenda_event_tasks;

create policy "Users can read shared agenda event tasks"
on public.agenda_event_tasks for select
to authenticated
using (public.can_read_shared_agenda(user_id));

create policy "Editors can insert shared agenda event tasks"
on public.agenda_event_tasks for insert
to authenticated
with check (public.can_write_shared_agenda(user_id));

create policy "Editors can update shared agenda event tasks"
on public.agenda_event_tasks for update
to authenticated
using (public.can_write_shared_agenda(user_id))
with check (public.can_write_shared_agenda(user_id));

create policy "Editors can delete shared agenda event tasks"
on public.agenda_event_tasks for delete
to authenticated
using (public.can_write_shared_agenda(user_id));

drop policy if exists "Users can read own agenda categories" on public.agenda_categories;
drop policy if exists "Users can insert own agenda categories" on public.agenda_categories;
drop policy if exists "Users can update own agenda categories" on public.agenda_categories;
drop policy if exists "Users can delete own agenda categories" on public.agenda_categories;
drop policy if exists "Users can read shared agenda categories" on public.agenda_categories;
drop policy if exists "Owners can insert shared agenda categories" on public.agenda_categories;
drop policy if exists "Owners can update shared agenda categories" on public.agenda_categories;
drop policy if exists "Owners can delete shared agenda categories" on public.agenda_categories;

create policy "Users can read shared agenda categories"
on public.agenda_categories for select
to authenticated
using (public.can_read_shared_agenda(user_id));

create policy "Owners can insert shared agenda categories"
on public.agenda_categories for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Owners can update shared agenda categories"
on public.agenda_categories for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Owners can delete shared agenda categories"
on public.agenda_categories for delete
to authenticated
using (auth.uid() = user_id);

-- Agenda compartida independiente - fase 2.
-- A partir de aqui, la agenda personal y las agendas compartidas quedan separadas:
-- - agenda_id null = agenda privada del usuario.
-- - agenda_id con valor = agenda compartida independiente.
-- El bloque anterior queda como compatibilidad historica, pero la app usa estas tablas.
create table if not exists public.agenda_shared_agendas (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  owner_email text not null default '',
  name text not null default 'Agenda compartida',
  color text not null default '#FF8FA3',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint agenda_shared_agendas_owner_email_lower_check
    check (owner_email = lower(owner_email)),
  constraint agenda_shared_agendas_name_not_empty_check
    check (length(trim(name)) > 0)
);

create table if not exists public.agenda_shared_memberships (
  agenda_id uuid not null references public.agenda_shared_agendas(id) on delete cascade,
  agenda_name text not null default 'Agenda compartida',
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  owner_email text not null default '',
  member_user_id uuid not null references auth.users(id) on delete cascade,
  member_email text not null default '',
  role text not null default 'editor',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (agenda_id, member_user_id),
  constraint agenda_shared_memberships_not_self_check
    check (owner_user_id <> member_user_id),
  constraint agenda_shared_memberships_owner_email_lower_check
    check (owner_email = lower(owner_email)),
  constraint agenda_shared_memberships_member_email_lower_check
    check (member_email = lower(member_email)),
  constraint agenda_shared_memberships_role_check
    check (role in ('viewer', 'editor'))
);

create table if not exists public.agenda_shared_invites (
  id uuid primary key default gen_random_uuid(),
  agenda_id uuid not null references public.agenda_shared_agendas(id) on delete cascade,
  agenda_name text not null default 'Agenda compartida',
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  owner_email text not null default '',
  invitee_email text not null,
  role text not null default 'editor',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  accepted_by uuid references auth.users(id) on delete set null,
  revoked_at timestamptz,
  constraint agenda_shared_invites_owner_email_lower_check
    check (owner_email = lower(owner_email)),
  constraint agenda_shared_invites_email_lower_check
    check (invitee_email = lower(invitee_email)),
  constraint agenda_shared_invites_role_check
    check (role in ('viewer', 'editor'))
);

create table if not exists public.agenda_shared_activity (
  id uuid primary key default gen_random_uuid(),
  agenda_id uuid not null references public.agenda_shared_agendas(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  user_email text not null default '',
  action text not null,
  entity_type text not null default 'agenda',
  entity_id text,
  title text not null,
  detail text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint agenda_shared_activity_user_email_lower_check
    check (user_email = lower(user_email)),
  constraint agenda_shared_activity_action_check
    check (length(trim(action)) > 0),
  constraint agenda_shared_activity_title_check
    check (length(trim(title)) > 0)
);

alter table public.agenda_events
add column if not exists agenda_id uuid references public.agenda_shared_agendas(id) on delete cascade;

alter table public.agenda_event_tasks
add column if not exists agenda_id uuid references public.agenda_shared_agendas(id) on delete cascade;

alter table public.agenda_categories
add column if not exists agenda_id uuid references public.agenda_shared_agendas(id) on delete cascade;

alter table public.agenda_event_templates
add column if not exists agenda_id uuid references public.agenda_shared_agendas(id) on delete cascade;

alter table public.agenda_categories
add column if not exists row_id uuid default gen_random_uuid();

update public.agenda_categories
set row_id = gen_random_uuid()
where row_id is null;

alter table public.agenda_categories
  alter column row_id set default gen_random_uuid(),
  alter column row_id set not null;

alter table public.agenda_categories
add column if not exists scope_key text
generated always as (coalesce(agenda_id::text, 'private')) stored;

alter table public.agenda_categories
drop constraint if exists agenda_categories_pkey;

alter table public.agenda_categories
add constraint agenda_categories_pkey primary key (row_id);

create unique index if not exists agenda_categories_user_scope_id_unique_idx
on public.agenda_categories (user_id, scope_key, id);

alter table public.agenda_event_templates
add column if not exists row_id uuid default gen_random_uuid();

update public.agenda_event_templates
set row_id = gen_random_uuid()
where row_id is null;

alter table public.agenda_event_templates
  alter column row_id set default gen_random_uuid(),
  alter column row_id set not null;

alter table public.agenda_event_templates
add column if not exists scope_key text
generated always as (coalesce(agenda_id::text, 'private')) stored;

alter table public.agenda_event_templates
drop constraint if exists agenda_event_templates_pkey;

alter table public.agenda_event_templates
add constraint agenda_event_templates_pkey primary key (row_id);

create unique index if not exists agenda_event_templates_user_scope_id_unique_idx
on public.agenda_event_templates (user_id, scope_key, id);

grant select, insert, update, delete on public.agenda_shared_agendas
to authenticated;

grant select, insert, update, delete on public.agenda_shared_memberships
to authenticated;

grant select, insert, update, delete on public.agenda_shared_invites
to authenticated;

grant select, insert, delete on public.agenda_shared_activity
to authenticated;

create index if not exists agenda_shared_agendas_owner_idx
on public.agenda_shared_agendas (owner_user_id);

create index if not exists agenda_shared_memberships_member_idx
on public.agenda_shared_memberships (member_user_id);

create index if not exists agenda_shared_invites_invitee_email_idx
on public.agenda_shared_invites (invitee_email)
where accepted_at is null and revoked_at is null;

create index if not exists agenda_shared_activity_agenda_created_idx
on public.agenda_shared_activity (agenda_id, created_at desc);

create index if not exists agenda_shared_activity_user_idx
on public.agenda_shared_activity (user_id, created_at desc);

create index if not exists agenda_events_shared_agenda_idx
on public.agenda_events (agenda_id, date_key, start_time)
where agenda_id is not null;

create index if not exists agenda_event_tasks_shared_agenda_idx
on public.agenda_event_tasks (agenda_id, event_id, sort_order)
where agenda_id is not null;

create index if not exists agenda_categories_shared_agenda_idx
on public.agenda_categories (agenda_id, sort_order)
where agenda_id is not null;

create index if not exists agenda_event_templates_shared_agenda_idx
on public.agenda_event_templates (agenda_id, sort_order)
where agenda_id is not null;

create or replace function public.set_agenda_shared_agendas_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_agenda_shared_agendas_updated_at
on public.agenda_shared_agendas;

create trigger set_agenda_shared_agendas_updated_at
before update on public.agenda_shared_agendas
for each row
execute function public.set_agenda_shared_agendas_updated_at();

create or replace function public.set_agenda_shared_memberships_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_agenda_shared_memberships_updated_at
on public.agenda_shared_memberships;

create trigger set_agenda_shared_memberships_updated_at
before update on public.agenda_shared_memberships
for each row
execute function public.set_agenda_shared_memberships_updated_at();

create or replace function public.set_agenda_shared_invites_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_agenda_shared_invites_updated_at
on public.agenda_shared_invites;

create trigger set_agenda_shared_invites_updated_at
before update on public.agenda_shared_invites
for each row
execute function public.set_agenda_shared_invites_updated_at();

create or replace function public.can_read_independent_shared_agenda(target_agenda_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.agenda_shared_agendas agenda
    where agenda.id = target_agenda_id
      and agenda.owner_user_id = auth.uid()
  )
  or exists (
    select 1
    from public.agenda_shared_memberships membership
    where membership.agenda_id = target_agenda_id
      and membership.member_user_id = auth.uid()
  );
$$;

create or replace function public.can_write_independent_shared_agenda(target_agenda_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.agenda_shared_agendas agenda
    where agenda.id = target_agenda_id
      and agenda.owner_user_id = auth.uid()
  )
  or exists (
    select 1
    from public.agenda_shared_memberships membership
    where membership.agenda_id = target_agenda_id
      and membership.member_user_id = auth.uid()
      and membership.role = 'editor'
  );
$$;

create or replace function public.is_independent_shared_agenda_owner(
  target_agenda_id uuid,
  target_owner_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.agenda_shared_agendas agenda
    where agenda.id = target_agenda_id
      and agenda.owner_user_id = target_owner_user_id
  );
$$;

create or replace function public.accept_independent_agenda_share_invite(invite_id uuid)
returns table (
  shared_agenda_id uuid,
  shared_agenda_name text,
  shared_owner_user_id uuid,
  shared_member_user_id uuid,
  shared_role text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid := auth.uid();
  current_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  invite_record public.agenda_shared_invites%rowtype;
begin
  if current_user_id is null or current_email = '' then
    raise exception 'not_authenticated';
  end if;

  select *
  into invite_record
  from public.agenda_shared_invites invite
  where invite.id = invite_id
    and invite.invitee_email = current_email
    and invite.accepted_at is null
    and invite.revoked_at is null
    and invite.expires_at > now()
  for update;

  if not found then
    raise exception 'invalid_or_expired_invite';
  end if;

  if invite_record.owner_user_id = current_user_id then
    raise exception 'owner_cannot_accept_own_invite';
  end if;

  insert into public.agenda_shared_memberships (
    agenda_id,
    agenda_name,
    owner_user_id,
    owner_email,
    member_user_id,
    member_email,
    role
  )
  values (
    invite_record.agenda_id,
    invite_record.agenda_name,
    invite_record.owner_user_id,
    invite_record.owner_email,
    current_user_id,
    current_email,
    invite_record.role
  )
  on conflict (agenda_id, member_user_id)
  do update set
    agenda_name = excluded.agenda_name,
    owner_user_id = excluded.owner_user_id,
    owner_email = excluded.owner_email,
    member_email = excluded.member_email,
    role = excluded.role,
    updated_at = now();

  update public.agenda_shared_invites
  set
    accepted_at = now(),
    accepted_by = current_user_id,
    updated_at = now()
  where id = invite_record.id;

  insert into public.agenda_shared_activity (
    agenda_id,
    user_id,
    user_email,
    action,
    entity_type,
    entity_id,
    title,
    detail,
    metadata
  )
  values (
    invite_record.agenda_id,
    current_user_id,
    current_email,
    'invite_accepted',
    'member',
    current_user_id::text,
    'Invitación aceptada',
    current_email || ' se ha unido a ' || invite_record.agenda_name,
    jsonb_build_object(
      'agendaName', invite_record.agenda_name,
      'role', invite_record.role
    )
  );

  return query
  select
    invite_record.agenda_id,
    invite_record.agenda_name,
    invite_record.owner_user_id,
    current_user_id,
    invite_record.role;
end;
$$;

revoke all on function public.accept_independent_agenda_share_invite(uuid) from public;
grant execute on function public.accept_independent_agenda_share_invite(uuid)
to authenticated;

create or replace function public.leave_independent_shared_agenda(
  target_agenda_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid := auth.uid();
  current_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  membership_record public.agenda_shared_memberships%rowtype;
begin
  if current_user_id is null then
    raise exception 'not_authenticated';
  end if;

  select *
  into membership_record
  from public.agenda_shared_memberships membership
  where membership.agenda_id = target_agenda_id
    and membership.member_user_id = current_user_id
  for update;

  if not found then
    raise exception 'not_shared_agenda_member';
  end if;

  if current_email = '' then
    current_email := lower(coalesce(membership_record.member_email, ''));
  end if;

  insert into public.agenda_shared_activity (
    agenda_id,
    user_id,
    user_email,
    action,
    entity_type,
    entity_id,
    title,
    detail,
    metadata
  )
  values (
    membership_record.agenda_id,
    current_user_id,
    current_email,
    'member_left',
    'member',
    current_user_id::text,
    'Miembro ha salido',
    current_email || ' ha salido de ' || membership_record.agenda_name,
    jsonb_build_object(
      'agendaName', membership_record.agenda_name,
      'memberEmail', current_email,
      'previousRole', membership_record.role
    )
  );

  delete from public.agenda_shared_memberships
  where agenda_id = membership_record.agenda_id
    and member_user_id = current_user_id;
end;
$$;

revoke all on function public.leave_independent_shared_agenda(uuid) from public;
grant execute on function public.leave_independent_shared_agenda(uuid)
to authenticated;

alter table public.agenda_shared_agendas enable row level security;
alter table public.agenda_shared_memberships enable row level security;
alter table public.agenda_shared_invites enable row level security;
alter table public.agenda_shared_activity enable row level security;

drop policy if exists "Users can read independent shared agendas"
on public.agenda_shared_agendas;
drop policy if exists "Owners can insert independent shared agendas"
on public.agenda_shared_agendas;
drop policy if exists "Owners can update independent shared agendas"
on public.agenda_shared_agendas;
drop policy if exists "Owners can delete independent shared agendas"
on public.agenda_shared_agendas;

create policy "Users can read independent shared agendas"
on public.agenda_shared_agendas for select
to authenticated
using (
  auth.uid() = owner_user_id
  or public.can_read_independent_shared_agenda(id)
);

create policy "Owners can insert independent shared agendas"
on public.agenda_shared_agendas for insert
to authenticated
with check (
  auth.uid() = owner_user_id
  and owner_email = lower(owner_email)
);

create policy "Owners can update independent shared agendas"
on public.agenda_shared_agendas for update
to authenticated
using (auth.uid() = owner_user_id)
with check (
  auth.uid() = owner_user_id
  and owner_email = lower(owner_email)
);

create policy "Owners can delete independent shared agendas"
on public.agenda_shared_agendas for delete
to authenticated
using (auth.uid() = owner_user_id);

drop policy if exists "Users can read independent shared memberships"
on public.agenda_shared_memberships;
drop policy if exists "Owners can update independent shared memberships"
on public.agenda_shared_memberships;
drop policy if exists "Owners can delete independent shared memberships"
on public.agenda_shared_memberships;
drop policy if exists "Members can leave independent shared memberships"
on public.agenda_shared_memberships;

create policy "Users can read independent shared memberships"
on public.agenda_shared_memberships for select
to authenticated
using (public.can_read_independent_shared_agenda(agenda_id));

create policy "Owners can update independent shared memberships"
on public.agenda_shared_memberships for update
to authenticated
using (
  public.is_independent_shared_agenda_owner(agenda_id, auth.uid())
)
with check (
  public.is_independent_shared_agenda_owner(agenda_id, auth.uid())
);

create policy "Owners can delete independent shared memberships"
on public.agenda_shared_memberships for delete
to authenticated
using (
  public.is_independent_shared_agenda_owner(agenda_id, auth.uid())
);

create policy "Members can leave independent shared memberships"
on public.agenda_shared_memberships for delete
to authenticated
using (member_user_id = auth.uid());

drop policy if exists "Users can read independent shared invites"
on public.agenda_shared_invites;
drop policy if exists "Owners can insert independent shared invites"
on public.agenda_shared_invites;
drop policy if exists "Owners can update independent shared invites"
on public.agenda_shared_invites;
drop policy if exists "Owners can delete independent shared invites"
on public.agenda_shared_invites;

create policy "Users can read independent shared invites"
on public.agenda_shared_invites for select
to authenticated
using (
  public.is_independent_shared_agenda_owner(agenda_id, auth.uid())
  or lower(coalesce(auth.jwt() ->> 'email', '')) = invitee_email
);

create policy "Owners can insert independent shared invites"
on public.agenda_shared_invites for insert
to authenticated
with check (
  public.is_independent_shared_agenda_owner(agenda_id, auth.uid())
  and owner_user_id = auth.uid()
  and owner_email = lower(owner_email)
  and invitee_email = lower(invitee_email)
  and invitee_email <> owner_email
);

create policy "Owners can update independent shared invites"
on public.agenda_shared_invites for update
to authenticated
using (public.is_independent_shared_agenda_owner(agenda_id, auth.uid()))
with check (
  public.is_independent_shared_agenda_owner(agenda_id, auth.uid())
  and owner_user_id = auth.uid()
  and owner_email = lower(owner_email)
  and invitee_email = lower(invitee_email)
  and invitee_email <> owner_email
);

create policy "Owners can delete independent shared invites"
on public.agenda_shared_invites for delete
to authenticated
using (public.is_independent_shared_agenda_owner(agenda_id, auth.uid()));

drop policy if exists "Users can read independent shared activity"
on public.agenda_shared_activity;
drop policy if exists "Users can insert independent shared activity"
on public.agenda_shared_activity;
drop policy if exists "Owners can delete independent shared activity"
on public.agenda_shared_activity;

create policy "Users can read independent shared activity"
on public.agenda_shared_activity for select
to authenticated
using (public.can_read_independent_shared_agenda(agenda_id));

create policy "Users can insert independent shared activity"
on public.agenda_shared_activity for insert
to authenticated
with check (
  public.can_read_independent_shared_agenda(agenda_id)
  and (user_id is null or user_id = auth.uid())
  and user_email = lower(user_email)
);

create policy "Owners can delete independent shared activity"
on public.agenda_shared_activity for delete
to authenticated
using (public.is_independent_shared_agenda_owner(agenda_id, auth.uid()));

drop policy if exists "Users can read shared agenda events" on public.agenda_events;
drop policy if exists "Editors can insert shared agenda events" on public.agenda_events;
drop policy if exists "Editors can update shared agenda events" on public.agenda_events;
drop policy if exists "Editors can delete shared agenda events" on public.agenda_events;
drop policy if exists "Users can read personal and independent shared agenda events"
on public.agenda_events;
drop policy if exists "Editors can insert personal and independent shared agenda events"
on public.agenda_events;
drop policy if exists "Editors can update personal and independent shared agenda events"
on public.agenda_events;
drop policy if exists "Editors can delete personal and independent shared agenda events"
on public.agenda_events;

create policy "Users can read personal and independent shared agenda events"
on public.agenda_events for select
to authenticated
using (
  (agenda_id is null and auth.uid() = user_id)
  or (
    agenda_id is not null
    and public.can_read_independent_shared_agenda(agenda_id)
    and public.is_independent_shared_agenda_owner(agenda_id, user_id)
  )
);

create policy "Editors can insert personal and independent shared agenda events"
on public.agenda_events for insert
to authenticated
with check (
  (agenda_id is null and auth.uid() = user_id)
  or (
    agenda_id is not null
    and public.can_write_independent_shared_agenda(agenda_id)
    and public.is_independent_shared_agenda_owner(agenda_id, user_id)
  )
);

create policy "Editors can update personal and independent shared agenda events"
on public.agenda_events for update
to authenticated
using (
  (agenda_id is null and auth.uid() = user_id)
  or (
    agenda_id is not null
    and public.can_write_independent_shared_agenda(agenda_id)
    and public.is_independent_shared_agenda_owner(agenda_id, user_id)
  )
)
with check (
  (agenda_id is null and auth.uid() = user_id)
  or (
    agenda_id is not null
    and public.can_write_independent_shared_agenda(agenda_id)
    and public.is_independent_shared_agenda_owner(agenda_id, user_id)
  )
);

create policy "Editors can delete personal and independent shared agenda events"
on public.agenda_events for delete
to authenticated
using (
  (agenda_id is null and auth.uid() = user_id)
  or (
    agenda_id is not null
    and public.can_write_independent_shared_agenda(agenda_id)
    and public.is_independent_shared_agenda_owner(agenda_id, user_id)
  )
);

drop policy if exists "Users can read shared agenda event tasks" on public.agenda_event_tasks;
drop policy if exists "Editors can insert shared agenda event tasks" on public.agenda_event_tasks;
drop policy if exists "Editors can update shared agenda event tasks" on public.agenda_event_tasks;
drop policy if exists "Editors can delete shared agenda event tasks" on public.agenda_event_tasks;
drop policy if exists "Users can read personal and independent shared agenda event tasks"
on public.agenda_event_tasks;
drop policy if exists "Editors can insert personal and independent shared agenda event tasks"
on public.agenda_event_tasks;
drop policy if exists "Editors can update personal and independent shared agenda event tasks"
on public.agenda_event_tasks;
drop policy if exists "Editors can delete personal and independent shared agenda event tasks"
on public.agenda_event_tasks;

create policy "Users can read personal and independent shared agenda event tasks"
on public.agenda_event_tasks for select
to authenticated
using (
  (agenda_id is null and auth.uid() = user_id)
  or (
    agenda_id is not null
    and public.can_read_independent_shared_agenda(agenda_id)
    and public.is_independent_shared_agenda_owner(agenda_id, user_id)
  )
);

create policy "Editors can insert personal and independent shared agenda event tasks"
on public.agenda_event_tasks for insert
to authenticated
with check (
  (agenda_id is null and auth.uid() = user_id)
  or (
    agenda_id is not null
    and public.can_write_independent_shared_agenda(agenda_id)
    and public.is_independent_shared_agenda_owner(agenda_id, user_id)
  )
);

create policy "Editors can update personal and independent shared agenda event tasks"
on public.agenda_event_tasks for update
to authenticated
using (
  (agenda_id is null and auth.uid() = user_id)
  or (
    agenda_id is not null
    and public.can_write_independent_shared_agenda(agenda_id)
    and public.is_independent_shared_agenda_owner(agenda_id, user_id)
  )
)
with check (
  (agenda_id is null and auth.uid() = user_id)
  or (
    agenda_id is not null
    and public.can_write_independent_shared_agenda(agenda_id)
    and public.is_independent_shared_agenda_owner(agenda_id, user_id)
  )
);

create policy "Editors can delete personal and independent shared agenda event tasks"
on public.agenda_event_tasks for delete
to authenticated
using (
  (agenda_id is null and auth.uid() = user_id)
  or (
    agenda_id is not null
    and public.can_write_independent_shared_agenda(agenda_id)
    and public.is_independent_shared_agenda_owner(agenda_id, user_id)
  )
);

drop policy if exists "Users can read shared agenda categories" on public.agenda_categories;
drop policy if exists "Owners can insert shared agenda categories" on public.agenda_categories;
drop policy if exists "Owners can update shared agenda categories" on public.agenda_categories;
drop policy if exists "Owners can delete shared agenda categories" on public.agenda_categories;
drop policy if exists "Users can read personal and independent shared agenda categories"
on public.agenda_categories;
drop policy if exists "Editors can insert personal and independent shared agenda categories"
on public.agenda_categories;
drop policy if exists "Editors can update personal and independent shared agenda categories"
on public.agenda_categories;
drop policy if exists "Editors can delete personal and independent shared agenda categories"
on public.agenda_categories;

create policy "Users can read personal and independent shared agenda categories"
on public.agenda_categories for select
to authenticated
using (
  (agenda_id is null and auth.uid() = user_id)
  or (
    agenda_id is not null
    and public.can_read_independent_shared_agenda(agenda_id)
    and public.is_independent_shared_agenda_owner(agenda_id, user_id)
  )
);

create policy "Editors can insert personal and independent shared agenda categories"
on public.agenda_categories for insert
to authenticated
with check (
  (agenda_id is null and auth.uid() = user_id)
  or (
    agenda_id is not null
    and public.can_write_independent_shared_agenda(agenda_id)
    and public.is_independent_shared_agenda_owner(agenda_id, user_id)
  )
);

create policy "Editors can update personal and independent shared agenda categories"
on public.agenda_categories for update
to authenticated
using (
  (agenda_id is null and auth.uid() = user_id)
  or (
    agenda_id is not null
    and public.can_write_independent_shared_agenda(agenda_id)
    and public.is_independent_shared_agenda_owner(agenda_id, user_id)
  )
)
with check (
  (agenda_id is null and auth.uid() = user_id)
  or (
    agenda_id is not null
    and public.can_write_independent_shared_agenda(agenda_id)
    and public.is_independent_shared_agenda_owner(agenda_id, user_id)
  )
);

create policy "Editors can delete personal and independent shared agenda categories"
on public.agenda_categories for delete
to authenticated
using (
  (agenda_id is null and auth.uid() = user_id)
  or (
    agenda_id is not null
    and public.can_write_independent_shared_agenda(agenda_id)
    and public.is_independent_shared_agenda_owner(agenda_id, user_id)
  )
);

drop policy if exists "Users can read own agenda event templates" on public.agenda_event_templates;
drop policy if exists "Users can insert own agenda event templates" on public.agenda_event_templates;
drop policy if exists "Users can update own agenda event templates" on public.agenda_event_templates;
drop policy if exists "Users can delete own agenda event templates" on public.agenda_event_templates;
drop policy if exists "Users can read personal and independent shared agenda event templates"
on public.agenda_event_templates;
drop policy if exists "Editors can insert personal and independent shared agenda event templates"
on public.agenda_event_templates;
drop policy if exists "Editors can update personal and independent shared agenda event templates"
on public.agenda_event_templates;
drop policy if exists "Editors can delete personal and independent shared agenda event templates"
on public.agenda_event_templates;

create policy "Users can read personal and independent shared agenda event templates"
on public.agenda_event_templates for select
to authenticated
using (
  (agenda_id is null and auth.uid() = user_id)
  or (
    agenda_id is not null
    and public.can_read_independent_shared_agenda(agenda_id)
    and public.is_independent_shared_agenda_owner(agenda_id, user_id)
  )
);

create policy "Editors can insert personal and independent shared agenda event templates"
on public.agenda_event_templates for insert
to authenticated
with check (
  (agenda_id is null and auth.uid() = user_id)
  or (
    agenda_id is not null
    and public.can_write_independent_shared_agenda(agenda_id)
    and public.is_independent_shared_agenda_owner(agenda_id, user_id)
  )
);

create policy "Editors can update personal and independent shared agenda event templates"
on public.agenda_event_templates for update
to authenticated
using (
  (agenda_id is null and auth.uid() = user_id)
  or (
    agenda_id is not null
    and public.can_write_independent_shared_agenda(agenda_id)
    and public.is_independent_shared_agenda_owner(agenda_id, user_id)
  )
)
with check (
  (agenda_id is null and auth.uid() = user_id)
  or (
    agenda_id is not null
    and public.can_write_independent_shared_agenda(agenda_id)
    and public.is_independent_shared_agenda_owner(agenda_id, user_id)
  )
);

create policy "Editors can delete personal and independent shared agenda event templates"
on public.agenda_event_templates for delete
to authenticated
using (
  (agenda_id is null and auth.uid() = user_id)
  or (
    agenda_id is not null
    and public.can_write_independent_shared_agenda(agenda_id)
    and public.is_independent_shared_agenda_owner(agenda_id, user_id)
  )
);

-- Activa Realtime para las tablas que componen las agendas compartidas.
-- Es idempotente para que se pueda ejecutar en producción junto al resto del SQL.
do $$
declare
  realtime_table_name text;
  realtime_tables text[] := array[
    'agenda_events',
    'agenda_event_tasks',
    'agenda_categories',
    'agenda_event_templates',
    'agenda_shared_agendas',
    'agenda_shared_memberships',
    'agenda_shared_invites',
    'agenda_shared_activity'
  ];
begin
  foreach realtime_table_name in array realtime_tables loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = realtime_table_name
    ) then
      execute format(
        'alter publication supabase_realtime add table public.%I',
        realtime_table_name
      );
    end if;
  end loop;
exception
  when undefined_object then
    null;
end;
$$;

-- Fuerza a la API REST de Supabase a refrescar tablas, columnas, politicas y RPCs.
notify pgrst, 'reload schema';
