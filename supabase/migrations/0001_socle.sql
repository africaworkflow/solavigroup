-- Socle du dashboard Solavi Group : users, files, settings (SPEC §4).
-- Les tables de la section Plaquettes (brochures, image_generations) viendront
-- dans leur propre migration.

-- ─── users ──────────────────────────────────────────────────────────────────
-- Un profil par compte d'authentification Supabase (auth.users).
-- Le mot de passe est géré par Supabase Auth, jamais stocké ici.
create type public.user_role as enum ('member', 'admin');
create type public.user_status as enum ('invited', 'active', 'removed');

create table public.users (
  id          uuid primary key references auth.users (id) on delete cascade,
  first_name  text not null default '',
  last_name   text not null default '',
  email       text not null unique,
  role        public.user_role not null default 'member',
  status      public.user_status not null default 'invited',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Crée le profil quand un compte d'authentification est créé (invitation ou script).
-- Prénom, nom et rôle sont lus dans les métadonnées passées à la création.
create function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (id, email, first_name, last_name, role, status)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'first_name', ''),
    coalesce(new.raw_user_meta_data ->> 'last_name', ''),
    coalesce((new.raw_user_meta_data ->> 'role')::public.user_role, 'member'),
    case when new.email_confirmed_at is not null and new.encrypted_password <> ''
         then 'active'::public.user_status else 'invited'::public.user_status end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Garde-fou minimal (SPEC §3) : il doit toujours rester au moins un administrateur actif.
-- C'est la seule action que le système refuse.
create function public.keep_one_active_admin()
returns trigger
language plpgsql
as $$
begin
  if old.role = 'admin' and old.status = 'active'
     and (new.role <> 'admin' or new.status <> 'active')
     and not exists (
       select 1 from public.users
       where role = 'admin' and status = 'active' and id <> old.id
     )
  then
    raise exception 'Il doit rester au moins un administrateur actif.'
      using errcode = 'P0001';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger users_keep_one_active_admin
  before update on public.users
  for each row execute function public.keep_one_active_admin();

-- Fonctions d'aide pour les règles d'accès.
create function public.is_active_member()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.users where id = auth.uid() and status = 'active');
$$;

create function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.users where id = auth.uid() and status = 'active' and role = 'admin'
  );
$$;

alter table public.users enable row level security;

-- Tout membre actif voit l'équipe (auteurs des plaquettes, écran Équipe).
create policy "users: lecture par les membres actifs"
  on public.users for select
  using (public.is_active_member() or id = auth.uid());

-- Seul un administrateur modifie les rôles et statuts.
create policy "users: modification par les administrateurs"
  on public.users for update
  using (public.is_admin())
  with check (public.is_admin());

-- ─── files ──────────────────────────────────────────────────────────────────
-- Tout fichier importé ou produit. Stockage privé (bucket « files »), accès par lien signé.
create table public.files (
  id           uuid primary key default gen_random_uuid(),
  storage_key  text not null unique,
  mime_type    text not null,
  size_bytes   bigint not null,
  width        integer,
  height       integer,
  author_id    uuid references public.users (id),
  created_at   timestamptz not null default now()
);

alter table public.files enable row level security;

create policy "files: lecture par les membres actifs"
  on public.files for select using (public.is_active_member());

create policy "files: ajout par les membres actifs"
  on public.files for insert with check (public.is_active_member() and author_id = auth.uid());

-- ─── settings ───────────────────────────────────────────────────────────────
-- Réglages communs : lignes de contact de la plaquette (pays, numéro).
create table public.settings (
  key    text primary key,
  value  jsonb not null
);

alter table public.settings enable row level security;

create policy "settings: lecture par les membres actifs"
  on public.settings for select using (public.is_active_member());

create policy "settings: écriture par les administrateurs"
  on public.settings for all using (public.is_admin()) with check (public.is_admin());

insert into public.settings (key, value) values
  ('brochure_contacts', '[
    {"country": "France", "phone": "+33 6 40 39 06 12"},
    {"country": "Sénégal", "phone": "+221 77 218 51 38"}
  ]'::jsonb);

-- ─── stockage ───────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public) values ('files', 'files', false)
  on conflict (id) do nothing;

create policy "stockage: lecture par les membres actifs"
  on storage.objects for select
  using (bucket_id = 'files' and public.is_active_member());

create policy "stockage: ajout par les membres actifs"
  on storage.objects for insert
  with check (bucket_id = 'files' and public.is_active_member());
