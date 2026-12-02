-- Suppression d'une plaquette : par son auteur ou par un administrateur.
-- Les fichiers de la plaquette (visuels, PDF, vignette) sont retirés par l'application.
create policy "brochures: suppression par l'auteur ou un administrateur"
  on public.brochures for delete
  using (public.is_admin() or (public.is_active_member() and author_id = auth.uid()));
