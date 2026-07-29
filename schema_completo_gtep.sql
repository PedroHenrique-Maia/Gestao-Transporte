-- =============================================================================
-- 🚀 SISTEMA GTEP - SCHEMA UNIFICADO (BACKUP COMPLETO)
-- Este arquivo contém a infraestrutura inteira do banco de dados (Fase 1 e 2).
-- Pode ser usado para clonar ou recriar o banco de dados do zero no Supabase.
-- Inclui Tabelas, Triggers, RLS, Segurança e Políticas.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. EXTENSÕES
-- -----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;

-- -----------------------------------------------------------------------------
-- 2. ENUMS (TIPOS RESTRITOS)
-- -----------------------------------------------------------------------------
CREATE TYPE tipo_perfil AS ENUM ('ADMIN', 'MOTORISTA', 'PASSAGEIRO', 'PROFESSOR', 'TEMPORARIO');
CREATE TYPE status_reserva AS ENUM ('PENDENTE', 'CONFIRMADA', 'CANCELADA_NOSHOW', 'SOLICITADA_AD_HOC', 'RESERVADA');
CREATE TYPE tipo_checkin AS ENUM ('IDA', 'VOLTA');

-- -----------------------------------------------------------------------------
-- 3. TABELAS BASE
-- -----------------------------------------------------------------------------
CREATE TABLE public.usuarios (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  codigo bigint GENERATED ALWAYS AS IDENTITY,
  nome text NOT NULL,
  email text NOT NULL,
  perfil tipo_perfil NOT NULL,
  validade_acesso date
);

CREATE TABLE public.veiculos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo bigint GENERATED ALWAYS AS IDENTITY,
  motorista_id uuid NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
  placa text NOT NULL,
  capacidade_assentos int NOT NULL CHECK (capacidade_assentos > 0)
);

CREATE TABLE public.pontos_embarque (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo bigint GENERATED ALWAYS AS IDENTITY,
  nome text NOT NULL,
  latitude numeric NOT NULL,
  longitude numeric NOT NULL
);

CREATE TABLE public.reservas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo bigint GENERATED ALWAYS AS IDENTITY,
  passageiro_id uuid NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
  ponto_embarque_id uuid NOT NULL REFERENCES public.pontos_embarque(id),
  veiculo_id uuid REFERENCES public.veiculos(id),
  grade_horario_id uuid REFERENCES public.grade_horarios(id),
  data_viagem date NOT NULL,
  status status_reserva NOT NULL DEFAULT 'PENDENTE',
  tentativas_confirmacao int NOT NULL DEFAULT 0,
  data_confirmacao timestamp,
  veiculo_id uuid REFERENCES public.veiculos(id),
  observacao_passageiro text
);

CREATE TABLE public.checkins_auditoria (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo bigint GENERATED ALWAYS AS IDENTITY,
  reserva_id uuid NOT NULL REFERENCES public.reservas(id) ON DELETE CASCADE,
  motorista_id uuid NOT NULL REFERENCES public.usuarios(id),
  tipo tipo_checkin NOT NULL,
  timestamp timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.grade_horarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo bigint GENERATED ALWAYS AS IDENTITY,
  ponto_origem_id uuid NOT NULL REFERENCES public.pontos_embarque(id) ON DELETE CASCADE,
  ponto_destino_id uuid NOT NULL REFERENCES public.pontos_embarque(id) ON DELETE CASCADE,
  horario_saida time NOT NULL,
  direcao tipo_checkin NOT NULL
);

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

CREATE TABLE public.notificacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
  remetente_id uuid REFERENCES public.usuarios(id) ON DELETE SET NULL,
  mensagem text NOT NULL,
  lida boolean NOT NULL DEFAULT false,
  criado_em timestamp with time zone NOT NULL DEFAULT now(),
  contexto text
);
-- -----------------------------------------------------------------------------
-- 4. SEGURANÇA BÁSICA (RLS ON)
-- -----------------------------------------------------------------------------
ALTER TABLE public.usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.veiculos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pontos_embarque ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkins_auditoria ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grade_horarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.professores_rotina ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 5. FUNÇÕES E GATILHOS (CÉREBRO DO BANCO)
-- -----------------------------------------------------------------------------

-- Função utilitária para RLS
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.usuarios 
    WHERE id = auth.uid() AND perfil = 'ADMIN'
  );
END;
$$ LANGUAGE plpgsql SECURITY INVOKER SET search_path = public;

-- USUARIOS
CREATE POLICY "Leitura global de usuarios" 
ON public.usuarios FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin pode inserir usuarios" 
ON public.usuarios FOR INSERT TO authenticated WITH CHECK (public.is_admin());

CREATE POLICY "Atualizacao de usuarios" 
ON public.usuarios FOR UPDATE TO authenticated 
USING (auth.uid() = id OR public.is_admin())
WITH CHECK (auth.uid() = id OR public.is_admin());

CREATE POLICY "Admin pode deletar usuarios" 
ON public.usuarios FOR DELETE TO authenticated USING (public.is_admin());

-- VEICULOS
CREATE POLICY "Leitura global de veículos" 
ON public.veiculos FOR SELECT TO authenticated USING ( true );

CREATE POLICY "Motorista insere seu veículo" 
ON public.veiculos FOR INSERT TO authenticated WITH CHECK ( (select auth.uid()) = motorista_id );

CREATE POLICY "Motorista atualiza seu veículo" 
ON public.veiculos FOR UPDATE TO authenticated USING ( (select auth.uid()) = motorista_id ) WITH CHECK ( (select auth.uid()) = motorista_id );

CREATE POLICY "Motorista deleta seu veículo" 
ON public.veiculos FOR DELETE TO authenticated USING ( (select auth.uid()) = motorista_id );

-- PONTOS DE EMBARQUE
CREATE POLICY "Leitura de pontos de embarque" 
ON public.pontos_embarque FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin gerencia pontos_embarque (INSERT)" 
ON public.pontos_embarque FOR INSERT TO authenticated WITH CHECK (public.is_admin());

CREATE POLICY "Admin gerencia pontos_embarque (UPDATE)" 
ON public.pontos_embarque FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admin gerencia pontos_embarque (DELETE)" 
ON public.pontos_embarque FOR DELETE TO authenticated USING (public.is_admin());

-- RESERVAS
CREATE POLICY "Leitura de reservas" 
ON public.reservas FOR SELECT TO authenticated 
USING (passageiro_id = auth.uid() OR public.is_admin() OR EXISTS (SELECT 1 FROM public.veiculos v WHERE v.id = reservas.veiculo_id AND v.motorista_id = auth.uid()));

CREATE POLICY "Passageiro cria reserva" 
ON public.reservas FOR INSERT TO authenticated WITH CHECK (passageiro_id = auth.uid());

CREATE POLICY "Atualizacao de reservas" 
ON public.reservas FOR UPDATE TO authenticated 
USING (passageiro_id = auth.uid() OR public.is_admin() OR EXISTS (SELECT 1 FROM public.veiculos v WHERE v.id = reservas.veiculo_id AND v.motorista_id = auth.uid()))
WITH CHECK (passageiro_id = auth.uid() OR public.is_admin() OR EXISTS (SELECT 1 FROM public.veiculos v WHERE v.id = reservas.veiculo_id AND v.motorista_id = auth.uid()));

-- CHECKINS AUDITORIA
CREATE POLICY "Leitura de checkins" 
ON public.checkins_auditoria FOR SELECT TO authenticated USING (true);

CREATE POLICY "Motorista insere checkin" 
ON public.checkins_auditoria FOR INSERT TO authenticated WITH CHECK (motorista_id = auth.uid());

-- GRADE DE HORARIOS
CREATE POLICY "Leitura global da grade_horarios" 
ON public.grade_horarios FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin gerencia grade_horarios (INSERT)" 
ON public.grade_horarios FOR INSERT TO authenticated WITH CHECK (public.is_admin());

CREATE POLICY "Admin gerencia grade_horarios (UPDATE)" 
ON public.grade_horarios FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admin gerencia grade_horarios (DELETE)" 
ON public.grade_horarios FOR DELETE TO authenticated USING (public.is_admin());

-- PROFESSORES ROTINA
CREATE POLICY "Leitura global de rotinas" 
ON public.professores_rotina FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin gerencia rotinas (INSERT)" 
ON public.professores_rotina FOR INSERT TO authenticated WITH CHECK (public.is_admin());

CREATE POLICY "Admin gerencia rotinas (UPDATE)" 
ON public.professores_rotina FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

ON public.professores_rotina FOR DELETE TO authenticated USING (public.is_admin());

-- NOTIFICACOES
ALTER TABLE public.notificacoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Leitura de notificacoes do usuario" ON public.notificacoes FOR SELECT TO authenticated USING (usuario_id = auth.uid() OR public.is_admin());
CREATE POLICY "Atualizacao de notificacoes" ON public.notificacoes FOR UPDATE TO authenticated USING (usuario_id = auth.uid() OR public.is_admin()) WITH CHECK (usuario_id = auth.uid() OR public.is_admin());
CREATE POLICY "Admin pode enviar notificacoes" ON public.notificacoes FOR INSERT TO authenticated WITH CHECK (public.is_admin() OR remetente_id = auth.uid());


-- -----------------------------------------------------------------------------
-- 6. CRON JOBS (EXPURGO AUTOMÁTICO DE OVERBOOKING)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.processar_notificacoes_e_expurgo()
RETURNS void AS $$
DECLARE
BEGIN
    -- PASSO A: Cancelar quem já bateu 3 tentativas e não confirmou
    WITH updated_rows AS (
      UPDATE public.reservas
      SET status = 'CANCELADA_NOSHOW'::status_reserva,
          data_confirmacao = NOW()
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
    -- Notifica Motorista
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
    -- Envia solicitação de confirmação
    INSERT INTO public.notificacoes (usuario_id, mensagem)
    SELECT 
      ur.passageiro_id, 
      'Lembrete (' || MAX(ur.tentativas_confirmacao) || '/3): Confirme suas viagens de hoje.'
    FROM updated_rows ur
    GROUP BY ur.passageiro_id;

    -- PASSO C: Limpeza
    DELETE FROM public.notificacoes
    WHERE criado_em::date < CURRENT_DATE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Agendamento (Roda às 05:00, 05:30, 06:00 e 06:30)
SELECT cron.schedule(
    'motor_expurgo_reservas',
    '0,30 5,6 * * *',
    $$ SELECT public.processar_notificacoes_e_expurgo(); $$
);
