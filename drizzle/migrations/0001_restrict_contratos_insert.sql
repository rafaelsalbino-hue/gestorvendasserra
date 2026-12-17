DROP POLICY IF EXISTS "Insert contratos" ON public.contratos;
CREATE POLICY "Insert contratos by staff" ON public.contratos
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_staff(auth.uid())
    OR public.is_gestor(auth.uid())
    OR public.is_coordenador(auth.uid())
    OR public.is_backoffice(auth.uid())
  );