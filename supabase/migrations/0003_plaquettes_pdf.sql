-- Lot 4 : PDF enregistré et vérifications.
-- pdf_hash : empreinte de ce qui a produit le PDF (données, visuels, contacts, version du gabarit).
--   Le PDF n'est refait que si elle change ; une modification produit un nouveau PDF qui remplace l'ancien.
-- pdf_checks : résultat des vérifications automatiques du dernier rendu (SPEC §8).
alter table public.brochures
  add column pdf_hash text,
  add column pdf_checks jsonb,
  add column pdf_size_bytes integer;

-- Le remplacement d'un PDF ou d'un visuel retire l'ancien fichier : suppression réservée aux membres actifs.
create policy "files: suppression par les membres actifs"
  on public.files for delete using (public.is_active_member());

create policy "stockage: suppression par les membres actifs"
  on storage.objects for delete
  using (bucket_id = 'files' and public.is_active_member());
