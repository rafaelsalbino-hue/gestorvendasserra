-- Leitura restrita por acesso ao contrato
DROP POLICY IF EXISTS "Authenticated read anexos" ON public.contrato_anexos;
CREATE POLICY "Read anexos by contract access" ON public.contrato_anexos
  FOR SELECT TO authenticated
  USING (public.can_read_contrato(auth.uid(), contrato_id));

DROP POLICY IF EXISTS "Authenticated read contrato_arquivos" ON public.contrato_arquivos;
CREATE POLICY "Read contrato_arquivos by contract access" ON public.contrato_arquivos
  FOR SELECT TO authenticated
  USING (public.can_read_contrato(auth.uid(), contrato_id));

-- Exclusão: uploader, admin/gestor ou coordenador
DROP POLICY IF EXISTS "Uploader or gestor delete anexos" ON public.contrato_anexos;
CREATE POLICY "Uploader or admin delete anexos" ON public.contrato_anexos
  FOR DELETE TO authenticated
  USING (uploaded_by = auth.uid() OR public.is_admin(auth.uid()) OR public.is_coordenador(auth.uid()));

DROP POLICY IF EXISTS "Uploader or gestor delete contrato_arquivos" ON public.contrato_arquivos;
CREATE POLICY "Uploader or admin delete contrato_arquivos" ON public.contrato_arquivos
  FOR DELETE TO authenticated
  USING (uploaded_by = auth.uid() OR public.is_admin(auth.uid()) OR public.is_coordenador(auth.uid()));

-- Storage: exclusão alinhada (dono do objeto, uploader registrado, admin/gestor, coordenador)
DROP POLICY IF EXISTS "Owner or gestor delete contratos-anexos" ON storage.objects;
CREATE POLICY "Delete contratos-anexos by uploader or admin" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'contratos-anexos'
    AND (
      auth.uid() = owner
      OR public.is_admin(auth.uid())
      OR public.is_coordenador(auth.uid())
      OR EXISTS (
        SELECT 1 FROM public.contrato_anexos a
        WHERE a.storage_path = storage.objects.name AND a.uploaded_by = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "Owner or gestor delete contratos-arquivos" ON storage.objects;
CREATE POLICY "Delete contratos-arquivos by uploader or admin" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'contratos-arquivos'
    AND (
      auth.uid() = owner
      OR public.is_admin(auth.uid())
      OR public.is_coordenador(auth.uid())
      OR EXISTS (
        SELECT 1 FROM public.contrato_arquivos a
        WHERE a.storage_path = storage.objects.name AND a.uploaded_by = auth.uid()
      )
    )
  );

-- Leitura no storage: também para quem acabou de enviar (objeto sem registro ainda) e admins
DROP POLICY IF EXISTS "Read contratos-anexos by contract access" ON storage.objects;
CREATE POLICY "Read contratos-anexos by contract access" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'contratos-anexos'
    AND (
      auth.uid() = owner
      OR EXISTS (
        SELECT 1 FROM public.contrato_anexos a
        WHERE a.storage_path = storage.objects.name
          AND public.can_read_contrato(auth.uid(), a.contrato_id)
      )
    )
  );

DROP POLICY IF EXISTS "Read contratos-arquivos by contract access" ON storage.objects;
CREATE POLICY "Read contratos-arquivos by contract access" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'contratos-arquivos'
    AND (
      auth.uid() = owner
      OR EXISTS (
        SELECT 1 FROM public.contrato_arquivos a
        WHERE a.storage_path = storage.objects.name
          AND public.can_read_contrato(auth.uid(), a.contrato_id)
      )
    )
  );