-- -----------------------------------------------------------------------------
-- O QUE FAZ: Adiciona o status Ad-Hoc e a Tabela de Grade de Horários.
-- POR QUE: Cumprir RF001 e RF011 permitindo ao Admin configurar a grade padrão
-- e aprovar solicitações esporádicas.
-- -----------------------------------------------------------------------------

-- 1. Alteração do Tipo Enum
ALTER TYPE status_reserva ADD VALUE IF NOT EXISTS 'SOLICITADA_AD_HOC';

-- 2. Tabela de Grade de Horários
CREATE TABLE public.grade_horarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo bigint GENERATED ALWAYS AS IDENTITY,
  ponto_origem_id uuid NOT NULL REFERENCES public.pontos_embarque(id) ON DELETE CASCADE,
  ponto_destino_id uuid NOT NULL REFERENCES public.pontos_embarque(id) ON DELETE CASCADE,
  horario_saida time NOT NULL,
  direcao tipo_checkin NOT NULL -- IDA ou VOLTA
);

-- 3. Habilitar RLS
ALTER TABLE public.grade_horarios ENABLE ROW LEVEL SECURITY;

-- 4. Políticas RLS (Somente Leitura global, Modificação restrita ao Admin)
CREATE POLICY "Leitura global da grade_horarios" 
ON public.grade_horarios FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin gerencia grade_horarios (INSERT)" 
ON public.grade_horarios FOR INSERT TO authenticated WITH CHECK (public.is_admin());

CREATE POLICY "Admin gerencia grade_horarios (UPDATE)" 
ON public.grade_horarios FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admin gerencia grade_horarios (DELETE)" 
ON public.grade_horarios FOR DELETE TO authenticated USING (public.is_admin());
