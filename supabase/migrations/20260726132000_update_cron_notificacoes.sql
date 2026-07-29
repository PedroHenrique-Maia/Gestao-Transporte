CREATE OR REPLACE FUNCTION public.processar_notificacoes_e_expurgo()
RETURNS void AS $$
DECLARE
  r RECORD;
  m_id uuid;
BEGIN
    -- PASSO A: Cancelar quem já bateu 3 tentativas e não confirmou
    FOR r IN (
      WITH updated_rows AS (
        UPDATE public.reservas
        SET status = 'CANCELADA_NOSHOW'::status_reserva
        WHERE status = 'RESERVADA'::status_reserva
          AND data_viagem = CURRENT_DATE
          AND tentativas_confirmacao >= 3
        RETURNING passageiro_id, veiculo_id
      )
      SELECT * FROM updated_rows
    )
    LOOP
      -- Notifica Passageiro do Cancelamento
      INSERT INTO public.notificacoes (usuario_id, mensagem)
      VALUES (r.passageiro_id, 'Sua reserva foi cancelada por falta de confirmação em 3 tentativas.');

      -- Notifica Motorista (se houver van alocada)
      IF r.veiculo_id IS NOT NULL THEN
        SELECT motorista_id INTO m_id FROM public.veiculos WHERE id = r.veiculo_id;
        IF m_id IS NOT NULL THEN
          INSERT INTO public.notificacoes (usuario_id, mensagem)
          VALUES (m_id, 'Atenção: A reserva de um passageiro foi cancelada automaticamente (No Show).');
        END IF;
      END IF;
    END LOOP;

    -- PASSO B: Incrementar tentativas de quem ainda está pendente hoje
    FOR r IN (
      WITH updated_rows AS (
        UPDATE public.reservas
        SET tentativas_confirmacao = tentativas_confirmacao + 1
        WHERE status = 'RESERVADA'::status_reserva
          AND data_viagem = CURRENT_DATE
          AND tentativas_confirmacao < 3
        RETURNING passageiro_id, tentativas_confirmacao
      )
      SELECT * FROM updated_rows
    )
    LOOP
      -- Envia solicitação de confirmação para o passageiro
      INSERT INTO public.notificacoes (usuario_id, mensagem)
      VALUES (r.passageiro_id, 'Lembrete urgente: Confirme sua viagem de hoje (' || r.tentativas_confirmacao || '/3 tentativas)');
    END LOOP;

    -- PASSO C: Limpeza Ecológica (Apaga mensagens de dias anteriores para economizar banco)
    DELETE FROM public.notificacoes
    WHERE criado_em::date < CURRENT_DATE;

END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
