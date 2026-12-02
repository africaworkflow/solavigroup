-- Section Plaquettes : table brochures (SPEC §4).
-- La table image_generations viendra avec la génération d'illustrations (lot 5).

create type public.brochure_template as enum ('owner');
create type public.brochure_status as enum ('draft', 'ready');
create type public.brochure_page2_kind as enum ('plan', 'illustration', 'import');

create table public.brochures (
  id                 uuid primary key default gen_random_uuid(),
  template           public.brochure_template not null default 'owner',
  -- Version du gabarit qui a produit la plaquette : une évolution de mise en page
  -- ne modifie pas en silence les anciennes plaquettes.
  template_version   integer not null default 1,
  status             public.brochure_status not null default 'draft',
  -- Champs saisis, selon le schéma du gabarit (src/sections/plaquettes/templates/owner/schema.ts).
  data               jsonb not null default '{}'::jsonb,
  cover_file_id      uuid references public.files (id),
  page2_file_id      uuid references public.files (id),
  page2_kind         public.brochure_page2_kind,
  pdf_file_id        uuid references public.files (id),
  thumbnail_file_id  uuid references public.files (id),
  author_id          uuid not null references public.users (id),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index brochures_updated_at_idx on public.brochures (updated_at desc);
create index brochures_author_idx on public.brochures (author_id);

create function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger brochures_touch_updated_at
  before update on public.brochures
  for each row execute function public.touch_updated_at();

alter table public.brochures enable row level security;

-- Tout membre actif voit toutes les plaquettes, pas seulement les siennes (SPEC §2).
create policy "brochures: lecture par les membres actifs"
  on public.brochures for select using (public.is_active_member());

create policy "brochures: création par les membres actifs"
  on public.brochures for insert
  with check (public.is_active_member() and author_id = auth.uid());

-- Tout membre peut modifier toute plaquette (SPEC §3). L'auteur ne change pas.
create policy "brochures: modification par les membres actifs"
  on public.brochures for update
  using (public.is_active_member())
  with check (public.is_active_member());

create function public.keep_brochure_author()
returns trigger
language plpgsql
as $$
begin
  new.author_id := old.author_id;
  new.created_at := old.created_at;
  return new;
end;
$$;

create trigger brochures_keep_author
  before update on public.brochures
  for each row execute function public.keep_brochure_author();
