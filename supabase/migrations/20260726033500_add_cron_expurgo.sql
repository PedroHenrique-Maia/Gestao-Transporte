-- 1. Adicionar a coluna de contagem de tentativas na tabela de reservas
ALTER TABLE public.reservas 
ADD COLUMN IF NOT EXISTS tentativas_confirmacao int NOT NULL DEFAULT 0;

-- 2. Habilitar a extensão pg_cron (Caso não esteja)
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;

-- 3. Criar a Função Autônoma (Cérebro do Expurgo)
CREATE OR REPLACE FUNCTION public.processar_notificacoes_e_expurgo()
RETURNS void AS $$
BEGIN
    -- PASSO A: Cancelar quem já bateu 3 tentativas e não confirmou
    UPDATE public.reservas
    SET status = 'CANCELADA_NOSHOW'::status_reserva
    WHERE status = 'RESERVADA'::status_reserva
      AND data_viagem = CURRENT_DATE
      AND tentativas_confirmacao >= 3;

    -- PASSO B: Incrementar tentativas de quem ainda está pendente hoje
    -- (Isso serve como a 'notificação' de que mais 30 mins se passaram)
    UPDATE public.reservas
    SET tentativas_confirmacao = tentativas_confirmacao + 1
    WHERE status = 'RESERVADA'::status_reserva
      AND data_viagem = CURRENT_DATE
      AND tentativas_confirmacao < 3;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Agendar a rotina no pg_cron
-- Roda exatamente às 05:00, 05:30, 06:00 e 06:30
SELECT cron.schedule(
    'motor_expurgo_reservas',
    '0,30 5,6 * * *',
    $$ SELECT public.processar_notificacoes_e_expurgo(); $$
);
