-- -----------------------------------------------------------------------------
-- O QUE FAZ: Habilita a extensão nativa de criptografia avançada do PostgreSQL.
-- POR QUE: Regra de Ouro (LGPD). Precisamos proteger dados sensíveis de contato (email, telefone, etc.) caso o banco vaze.
-- -----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- O QUE FAZ: Criação dos tipos enumerados (Enums) estruturais.
-- POR QUE: O TypeScript vai adorar isso. Impede que lixo ou dados incorretos sejam salvos no banco. Se não for 'ADMIN', 'MOTORISTA' ou 'PASSAGEIRO', o banco recusa a inserção.
-- -----------------------------------------------------------------------------
CREATE TYPE tipo_perfil AS ENUM ('ADMIN', 'MOTORISTA', 'PASSAGEIRO');
CREATE TYPE tipo_docente AS ENUM ('DOCENTE', 'TEMPORARIO');
CREATE TYPE status_reserva AS ENUM ('PENDENTE', 'CONFIRMADA', 'CANCELADA_NOSHOW');
CREATE TYPE tipo_checkin AS ENUM ('IDA', 'VOLTA');

-- -----------------------------------------------------------------------------
-- O QUE FAZ: Cria a tabela "usuarios" espelhando o painel de autenticação do Supabase.
-- POR QUE: O Supabase gerencia senhas na tabela restrita "auth.users". Nós criamos essa tabela pública para salvar os dados de negócio (perfil, nome) atrelados ao ID seguro de Auth (auth.users.id).
-- -----------------------------------------------------------------------------
CREATE TABLE public.usuarios (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  codigo bigint GENERATED ALWAYS AS IDENTITY,
  nome text NOT NULL,
  email text NOT NULL,
  perfil tipo_perfil NOT NULL,
  tipo_passageiro tipo_docente,
  validade_acesso date
);

-- -----------------------------------------------------------------------------
-- O QUE FAZ: Cria a tabela "veiculos", que armazena a frota de carros/vans.
-- POR QUE: Domínio absoluto do Motorista (RN001 e RF002). O motorista_id é uma Chave Estrangeira ligada ao dono. O Cérebro Matemático usará a "capacidade_assentos" para calcular quantas reservas cabem.
-- -----------------------------------------------------------------------------
CREATE TABLE public.veiculos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo bigint GENERATED ALWAYS AS IDENTITY,
  motorista_id uuid NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
  placa text NOT NULL,
  capacidade_assentos int NOT NULL CHECK (capacidade_assentos > 0)
);

-- -----------------------------------------------------------------------------
-- O QUE FAZ: Cria a tabela "pontos_embarque", pontos fixos com GPS.
-- POR QUE: Domínio do Administrador (RF001). É onde a viagem começa e termina. A latitude e longitude alimentam o cálculo do "Dynamic ETA" (RF007).
-- -----------------------------------------------------------------------------
CREATE TABLE public.pontos_embarque (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo bigint GENERATED ALWAYS AS IDENTITY,
  nome text NOT NULL,
  latitude numeric NOT NULL,
  longitude numeric NOT NULL
);

-- -----------------------------------------------------------------------------
-- O QUE FAZ: Cria a tabela "reservas", o coração operacional e logístico do sistema.
-- POR QUE: Guarda a intenção do professor e a alocação do Cérebro Matemático. O campo veiculo_id pode começar vazio e ser preenchido dinamicamente pelo algoritmo.
-- -----------------------------------------------------------------------------
CREATE TABLE public.reservas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo bigint GENERATED ALWAYS AS IDENTITY,
  passageiro_id uuid NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
  ponto_embarque_id uuid NOT NULL REFERENCES public.pontos_embarque(id),
  veiculo_id uuid REFERENCES public.veiculos(id),
  data_viagem date NOT NULL,
  status status_reserva NOT NULL DEFAULT 'PENDENTE',
  observacao_passageiro text
);

-- -----------------------------------------------------------------------------
-- O QUE FAZ: Cria a tabela "checkins_auditoria", registro imutável do embarque físico.
-- POR QUE: Verdade absoluta (RF008). O motorista cria um registro na hora que a pessoa sobe no carro, e a data/hora é gerada pelo relógio seguro do servidor (now()), evitando fraudes no celular do motorista.
-- -----------------------------------------------------------------------------
CREATE TABLE public.checkins_auditoria (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo bigint GENERATED ALWAYS AS IDENTITY,
  reserva_id uuid NOT NULL REFERENCES public.reservas(id) ON DELETE CASCADE,
  motorista_id uuid NOT NULL REFERENCES public.usuarios(id),
  tipo tipo_checkin NOT NULL,
  timestamp timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- O QUE FAZ: Tranca TODAS as portas do banco de dados imediatamente.
-- POR QUE: Princípio "Security First". Sem ativar o RLS, qualquer usuário logado veria os dados de todo mundo.
-- -----------------------------------------------------------------------------
ALTER TABLE public.usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.veiculos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pontos_embarque ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkins_auditoria ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- RLS: VEÍCULOS (Segregação de Frota RN001)
-- ==========================================

-- -----------------------------------------------------------------------------
-- O QUE FAZ: Libera a leitura da tabela Veículos para todos os usuários logados.
-- POR QUE: O algoritmo e o Admin precisam ver os veículos para roteirizar. O Supabase exige a cláusula explícita "TO authenticated".
-- -----------------------------------------------------------------------------
CREATE POLICY "Leitura global de veículos" 
ON public.veiculos FOR SELECT 
TO authenticated 
USING ( true );

-- -----------------------------------------------------------------------------
-- O QUE FAZ: Regra de Inserção rigorosa. Impede a inserção de veículos para outro motorista.
-- POR QUE: A função `auth.uid()` pega o ID verdadeiro emitido pelo token criptográfico do servidor. O motorista só pode injetar o veículo atrelado ao próprio ID dele.
-- -----------------------------------------------------------------------------
CREATE POLICY "Motorista insere seu veículo" 
ON public.veiculos FOR INSERT 
TO authenticated 
WITH CHECK ( (select auth.uid()) = motorista_id );

-- -----------------------------------------------------------------------------
-- O QUE FAZ: Regra dupla de Atualização (Vulnerabilidade mapeada pela Skill).
-- POR QUE: Se usássemos apenas "USING", um motorista malicioso poderia atualizar a placa de um veículo que pertence a outro e roubar o carro virtualmente. O "WITH CHECK" trava a operação tanto antes de buscar quanto na hora de gravar.
-- -----------------------------------------------------------------------------
CREATE POLICY "Motorista atualiza seu veículo" 
ON public.veiculos FOR UPDATE 
TO authenticated 
USING ( (select auth.uid()) = motorista_id )
WITH CHECK ( (select auth.uid()) = motorista_id );

-- -----------------------------------------------------------------------------
-- O QUE FAZ: Exclusão restrita ao dono.
-- POR QUE: Só o motorista dono (ou o sistema de cascata se o usuário for deletado) pode apagar a van.
-- -----------------------------------------------------------------------------
CREATE POLICY "Motorista deleta seu veículo" 
ON public.veiculos FOR DELETE 
TO authenticated 
USING ( (select auth.uid()) = motorista_id );
