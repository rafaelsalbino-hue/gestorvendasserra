CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_admin(_user_id) OR EXISTS (
    SELECT 1 FROM public.responsaveis r
    WHERE r.user_id = _user_id AND r.ativo = true
  )
$$;
REVOKE EXECUTE ON FUNCTION public.is_staff(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "Authenticated users can read comments" ON public.contrato_comentarios;
CREATE POLICY "Read comments of readable contratos" ON public.contrato_comentarios
  FOR SELECT TO authenticated
  USING (public.can_read_contrato((select auth.uid()), contrato_id));

DROP POLICY IF EXISTS "Authenticated users can read historico" ON public.contratos_historico;
CREATE POLICY "Read historico of readable contratos" ON public.contratos_historico
  FOR SELECT TO authenticated
  USING (public.can_read_contrato((select auth.uid()), contrato_id));

DROP POLICY IF EXISTS "Authenticated users can read responsaveis" ON public.responsaveis;
CREATE POLICY "Staff read responsaveis" ON public.responsaveis
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_staff((select auth.uid()))));

DROP POLICY IF EXISTS "Autenticados leem permissoes" ON public.notificacao_permissoes;
CREATE POLICY "Staff read notificacao_permissoes" ON public.notificacao_permissoes
  FOR SELECT TO authenticated
  USING ((select public.is_staff((select auth.uid()))));

DROP POLICY IF EXISTS "Autenticados leem matriz" ON public.etapa_cargo_permissoes;
CREATE POLICY "Staff read etapa_cargo_permissoes" ON public.etapa_cargo_permissoes
  FOR SELECT TO authenticated
  USING ((select public.is_staff((select auth.uid()))));

DROP POLICY IF EXISTS "Authenticated read unit_subdivisions" ON public.unit_subdivisions;
CREATE POLICY "Staff read unit_subdivisions" ON public.unit_subdivisions
  FOR SELECT TO authenticated
  USING ((select public.is_staff((select auth.uid()))));