-- Lot 6 : lecture automatique des plans cadastraux (SPEC §7).
-- Une ligne par lecture : elle suit l'avancement (la lecture dure environ deux minutes, en tâche de fond)
-- et garde le coût, affiché dans « Équipe et accès ».
create type public.plan_reading_status as enum ('pending', 'done', 'error');

create table public.plan_readings (
  id              uuid primary key default gen_random_uuid(),
  brochure_id     uuid not null references public.brochures (id) on delete cascade,
  source_file_id  uuid not null references public.files (id),
  status          public.plan_reading_status not null default 'pending',
  -- Résultat de la lecture : texte du cartouche, parcelle, voisines, éléments remarquables, nord, échelle.
  result          jsonb,
  error           text,
  model           text not null,
  cost_usd        numeric(10, 4),
  author_id       uuid not null references public.users (id),
  created_at      timestamptz not null default now(),
  finished_at     timestamptz
);

create index plan_readings_brochure_idx on public.plan_readings (brochure_id, created_at desc);

alter table public.plan_readings enable row level security;

create policy "plan_readings: lecture par les membres actifs"
  on public.plan_readings for select using (public.is_active_member());

create policy "plan_readings: création par les membres actifs"
  on public.plan_readings for insert
  with check (public.is_active_member() and author_id = auth.uid());

-- La mise à jour (résultat, coût) est faite par le serveur avec la clé secrète, après la lecture.
