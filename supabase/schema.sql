-- Schéma Supabase de l'application d'invitation.
-- À exécuter une seule fois : Supabase > SQL Editor > New query > coller > Run.

create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.guests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null default '',
  seats int not null default 1 check (seats between 1 and 30),
  lang text not null default '',
  side text not null default '',
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid references public.guests(id) on delete set null,
  name text not null check (char_length(name) between 1 and 120),
  attending boolean not null,
  count int not null default 0 check (count between 0 and 30),
  events text[] not null default '{}',
  dietary text not null default '' check (char_length(dietary) <= 500),
  song text not null default '' check (char_length(song) <= 200),
  message text not null default '' check (char_length(message) <= 1000),
  lang text not null default '',
  created_at timestamptz not null default now()
);

alter table public.settings enable row level security;
alter table public.guests   enable row level security;
alter table public.rsvps    enable row level security;

-- Réglages : lecture publique (la page d'invitation en a besoin), écriture réservée à l'admin connecté.
drop policy if exists settings_read on public.settings;
create policy settings_read on public.settings for select using (true);
drop policy if exists settings_admin on public.settings;
create policy settings_admin on public.settings for all to authenticated using (true) with check (true);

-- Invités : réservé à l'admin connecté (la liste et les numéros ne sont jamais publics).
drop policy if exists guests_admin on public.guests;
create policy guests_admin on public.guests for all to authenticated using (true) with check (true);

-- Réponses : tout le monde peut répondre, seul l'admin peut lire, modifier ou supprimer.
drop policy if exists rsvps_insert on public.rsvps;
create policy rsvps_insert on public.rsvps for insert to anon, authenticated with check (true);
drop policy if exists rsvps_admin on public.rsvps;
create policy rsvps_admin on public.rsvps for all to authenticated using (true) with check (true);

-- Lien personnel : la page d'invitation peut lire le prénom et le nombre de places
-- d'UN invité à partir de son identifiant (impossible à deviner), sans voir la liste.
create or replace function public.guest_public(gid uuid)
returns table (id uuid, name text, seats int, lang text)
language sql stable security definer set search_path = public as $$
  select g.id, g.name, g.seats, g.lang from public.guests g where g.id = gid;
$$;
grant execute on function public.guest_public(uuid) to anon, authenticated;

insert into public.settings (id, data) values (1, '{}'::jsonb) on conflict (id) do nothing;
