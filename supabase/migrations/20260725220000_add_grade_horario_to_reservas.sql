-- Adiciona a coluna grade_horario_id na tabela reservas
ALTER TABLE public.reservas
ADD COLUMN grade_horario_id uuid REFERENCES public.grade_horarios(id) ON DELETE SET NULL;

-- (Opcional) Podemos deixar ponto_embarque_id para manter retrocompatibilidade, 
-- mas grade_horario_id será usado para identificar exatamente qual viagem o professor quer.
