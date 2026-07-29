CREATE OR REPLACE FUNCTION public.processar_notificacoes_e_expurgo()
RETURNS void AS $$
/**
 * ============================================================================
 * 🧠 CÉREBRO MATEMÁTICO: O CRON JOB DE CONFIRMAÇÕES E EXPURGO
 * ============================================================================
 * O QUE FAZ: 
 * Esta função acorda a cada 30 minutos nas primeiras horas da manhã (05:00, 
 * 05:30, 06:00 e 06:30) para forçar os professores a confirmarem presença.
 * 
 * A LINHA DO TEMPO:
 * - 05:00 AM (Tentativa 1): Manda notificação no Sininho.
 * - 05:30 AM (Tentativa 2): Manda notificação no Sininho.
 * - 06:00 AM (Tentativa 3): Manda notificação no Sininho.
 * - 06:30 AM (O Expurgo)  : Bateu 3 tentativas e não respondeu? O status vira 
 *                           'CANCELADA_NOSHOW' e a vaga é devolvida para a frota.
 * ============================================================================
 */
DECLARE
BEGIN
    -- PASSO A: Cancelar quem já bateu 3 tentativas e não confirmou
    WITH updated_rows AS (
      UPDATE public.reservas
      SET status = 'CANCELADA_NOSHOW'::status_reserva,
          data_cancelamento = NOW()
      WHERE status = 'RESERVADA'::status_reserva
        AND data_viagem = CURRENT_DATE
        AND tentativas_confirmacao >= 3
      RETURNING passageiro_id, veiculo_id
    ),
    notifica_passageiros AS (
      INSERT INTO public.notificacoes (usuario_id, mensagem)
      SELECT passageiro_id, 'Sua(s) reserva(s) de hoje foi(ram) cancelada(s) por falta de confirmação.'
      FROM updated_rows
      GROUP BY passageiro_id
    )
    -- Notifica Motorista (se por acaso a van já estava alocada)
    INSERT INTO public.notificacoes (usuario_id, mensagem)
    SELECT v.motorista_id, 'Atenção: A reserva de um passageiro foi cancelada automaticamente (No Show).'
    FROM updated_rows ur
    INNER JOIN public.veiculos v ON v.id = ur.veiculo_id
    WHERE ur.veiculo_id IS NOT NULL AND v.motorista_id IS NOT NULL;


    -- PASSO B: Incrementar tentativas de quem ainda está pendente hoje
    WITH updated_rows AS (
      UPDATE public.reservas
      SET tentativas_confirmacao = tentativas_confirmacao + 1
      WHERE status = 'RESERVADA'::status_reserva
        AND data_viagem = CURRENT_DATE
        AND tentativas_confirmacao < 3
      RETURNING passageiro_id, tentativas_confirmacao, grade_horario_id
    )
    -- Envia solicitação de confirmação agrupando as viagens do dia
    INSERT INTO public.notificacoes (usuario_id, mensagem)
    SELECT 
      ur.passageiro_id, 
      'Lembrete (' || MAX(ur.tentativas_confirmacao) || '/3): Confirme suas viagens de hoje: ' || string_agg(gh.direcao || ' (' || left(gh.horario_saida::text, 5) || ')', ' e ') || '.'
    FROM updated_rows ur
    LEFT JOIN public.grade_horarios gh ON ur.grade_horario_id = gh.id
    GROUP BY ur.passageiro_id;


    -- PASSO C: Limpeza Ecológica (Apaga mensagens de dias anteriores para economizar banco)
    DELETE FROM public.notificacoes
    WHERE criado_em::date < CURRENT_DATE;

END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
