ALTER TYPE public.funcao_responsavel ADD VALUE IF NOT EXISTS 'Supervisor SENAI — Consultoria';

ALTER TABLE public.contrato_comentarios
  ADD COLUMN IF NOT EXISTS destinatarios uuid[] NOT NULL DEFAULT '{}'::uuid[];