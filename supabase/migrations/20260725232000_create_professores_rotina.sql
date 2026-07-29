-- Criação da tabela de Rotina Padrão dos Professores
CREATE TABLE public.professores_rotina (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  passageiro_id uuid NOT NULL UNIQUE REFERENCES public.usuarios(id) ON DELETE CASCADE,
  grade_horario_id_ida uuid REFERENCES public.grade_horarios(id) ON DELETE SET NULL,
  grade_horario_id_volta uuid REFERENCES public.grade_horarios(id) ON DELETE SET NULL,
  seg boolean NOT NULL DEFAULT false,
  ter boolean NOT NULL DEFAULT false,
  qua boolean NOT NULL DEFAULT false,
  qui boolean NOT NULL DEFAULT false,
  sex boolean NOT NULL DEFAULT false,
  sab boolean NOT NULL DEFAULT false,
  dom boolean NOT NULL DEFAULT false
);

-- Habilitar RLS
ALTER TABLE public.professores_rotina ENABLE ROW LEVEL SECURITY;

-- Políticas
CREATE POLICY "Leitura global de rotinas" 
ON public.professores_rotina FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin gerencia rotinas (INSERT)" 
ON public.professores_rotina FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM public.usuarios WHERE id = auth.uid() AND perfil = 'ADMIN')
);

CREATE POLICY "Admin gerencia rotinas (UPDATE)" 
ON public.professores_rotina FOR UPDATE TO authenticated USING (
  EXISTS (SELECT 1 FROM public.usuarios WHERE id = auth.uid() AND perfil = 'ADMIN')
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.usuarios WHERE id = auth.uid() AND perfil = 'ADMIN')
);

CREATE POLICY "Admin gerencia rotinas (DELETE)" 
ON public.professores_rotina FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM public.usuarios WHERE id = auth.uid() AND perfil = 'ADMIN')
);
