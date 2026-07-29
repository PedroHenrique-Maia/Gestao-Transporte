# 🗄️ Database Schema & Segurança (RLS) — GTEP

Schema completo do banco PostgreSQL (Supabase). Este documento é a **fonte da verdade** para recriar o banco do zero.

---

## 📊 Extensões Obrigatórias

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;
```

---

## 🏗️ ENUMs (Tipos Restritos)

```sql
CREATE TYPE tipo_perfil AS ENUM ('ADMIN', 'MOTORISTA', 'PASSAGEIRO', 'PROFESSOR', 'TEMPORARIO');
CREATE TYPE status_reserva AS ENUM ('PENDENTE', 'CONFIRMADA', 'CANCELADA_NOSHOW', 'SOLICITADA_AD_HOC', 'RESERVADA');
CREATE TYPE tipo_checkin AS ENUM ('IDA', 'VOLTA');
```

---

## 📋 Tabelas

### 1. `usuarios` — Contas Validadas
| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | uuid (PK, FK auth.users) | ID do Supabase Auth |
| `codigo` | bigint (auto) | Sequencial legível |
| `nome` | text NOT NULL | Nome completo |
| `email` | text NOT NULL | E-mail institucional |
| `perfil` | tipo_perfil NOT NULL | ADMIN, MOTORISTA, PASSAGEIRO, PROFESSOR, TEMPORARIO |
| `validade_acesso` | date | TTL para temporários (nulo = permanente) |

### 2. `veiculos` — Frota Ativa
| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | uuid (PK) | Identificador |
| `codigo` | bigint (auto) | Sequencial legível |
| `motorista_id` | uuid (FK usuarios) NOT NULL | Dono do veículo |
| `placa` | text NOT NULL | Placa do veículo |
| `capacidade_assentos` | int NOT NULL (CHECK > 0) | Assentos disponíveis |
| `ultima_lat` | numeric | Última latitude GPS |
| `ultima_lng` | numeric | Última longitude GPS |
| `ultima_atualizacao` | timestamptz | Horário da última posição |

### 3. `pontos_embarque` — Locais de Parada
| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | uuid (PK) | Identificador |
| `codigo` | bigint (auto) | Sequencial legível |
| `nome` | text NOT NULL | Nome do ponto (ex: "Portaria 1 PUC") |
| `latitude` | numeric NOT NULL | Coordenada |
| `longitude` | numeric NOT NULL | Coordenada |

### 4. `grade_horarios` — Malha Logística
| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | uuid (PK) | Identificador |
| `codigo` | bigint (auto) | Sequencial legível |
| `ponto_origem_id` | uuid (FK pontos_embarque) | Ponto de saída |
| `ponto_destino_id` | uuid (FK pontos_embarque) | Ponto de chegada |
| `horario_saida` | time NOT NULL | Horário padrão de saída |
| `direcao` | tipo_checkin NOT NULL | IDA ou VOLTA |

### 5. `professores_rotina` — Dias Fixos de Uso
| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | uuid (PK) | Identificador |
| `passageiro_id` | uuid (FK usuarios, UNIQUE) | Quem é o professor |
| `grade_horario_id_ida` | uuid (FK grade_horarios) | Horário padrão de IDA |
| `grade_horario_id_volta` | uuid (FK grade_horarios) | Horário padrão de VOLTA |
| `seg..dom` | boolean (7 campos) | Dias da semana ativos |

### 6. `reservas` — Intenções de Viagem
| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | uuid (PK) | Identificador |
| `codigo` | bigint (auto) | Sequencial legível |
| `passageiro_id` | uuid (FK usuarios) NOT NULL | Quem vai viajar |
| `ponto_embarque_id` | uuid (FK pontos_embarque) NOT NULL | Onde vai embarcar |
| `veiculo_id` | uuid (FK veiculos) | Van alocada (preenchido pelo Cérebro Matemático) |
| `grade_horario_id` | uuid (FK grade_horarios) | Horário da grade |
| `data_viagem` | date NOT NULL | Data do transporte |
| `status` | status_reserva DEFAULT 'PENDENTE' | Estado atual do fluxo |
| `tentativas_confirmacao` | int DEFAULT 0 | Contador de lembretes (0-3) |
| `data_confirmacao` | timestamp | Quando o professor confirmou |
| `observacao_passageiro` | text | Informações adicionais |

### 7. `checkins_auditoria` — Prova Física de Presença
| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | uuid (PK) | Identificador |
| `codigo` | bigint (auto) | Sequencial legível |
| `reserva_id` | uuid (FK reservas) NOT NULL | Qual reserva |
| `motorista_id` | uuid (FK usuarios) NOT NULL | Quem auditou |
| `tipo` | tipo_checkin NOT NULL | IDA ou VOLTA |
| `timestamp` | timestamptz DEFAULT now() | Hora exata do check-in |

### 8. `notificacoes` — Mensageria e Sininho
| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | uuid (PK) | Identificador |
| `usuario_id` | uuid (FK usuarios) NOT NULL | Destinatário |
| `remetente_id` | uuid (FK usuarios) | Quem mandou (nulo = sistema) |
| `mensagem` | text NOT NULL | Corpo da mensagem |
| `lida` | boolean DEFAULT false | Foi lida? |
| `criado_em` | timestamptz DEFAULT now() | Data de criação |
| `contexto` | text | Chave para agrupar histórico de chat |

---

## 🛡️ Políticas de Segurança (RLS)

> Todas as políticas usam `TO authenticated`. Admin é validado via função `public.is_admin()`.

### `usuarios`
- **SELECT:** Todos autenticados leem.
- **INSERT:** Apenas Admin.
- **UPDATE:** O próprio usuário ou Admin.
- **DELETE:** Apenas Admin.

### `veiculos`
- **SELECT:** Todos autenticados leem.
- **INSERT / UPDATE / DELETE:** Apenas o motorista dono (`auth.uid() = motorista_id`). **Admin é bloqueado** (RN001).

### `pontos_embarque`
- **SELECT:** Todos autenticados leem.
- **INSERT / UPDATE / DELETE:** Apenas Admin.

### `grade_horarios`
- **SELECT:** Todos autenticados leem.
- **INSERT / UPDATE / DELETE:** Apenas Admin.

### `professores_rotina`
- **SELECT:** Todos autenticados leem.
- **INSERT / UPDATE / DELETE:** Apenas Admin.

### `reservas`
- **SELECT:** O passageiro vê as próprias. O motorista vê as da sua van. Admin vê tudo.
- **INSERT:** Passageiro cria a própria (`passageiro_id = auth.uid()`).
- **UPDATE:** Passageiro, motorista da van ou Admin.

### `checkins_auditoria`
- **SELECT:** Todos autenticados leem.
- **INSERT:** Apenas o motorista (`motorista_id = auth.uid()`).

### `notificacoes`
- **SELECT:** O próprio destinatário ou Admin.
- **INSERT:** Admin ou o remetente autenticado.
- **UPDATE:** O próprio destinatário ou Admin.

---

## ⏰ Cron Job — Motor de Expurgo Automático

```sql
-- Função: processar_notificacoes_e_expurgo()
-- Roda 4 vezes: 05:00, 05:30, 06:00, 06:30 (horário do servidor)
-- Expressão: '0,30 5,6 * * *'

-- PASSO A: Cancela reservas com tentativas >= 3 (status → CANCELADA_NOSHOW)
--          Notifica passageiro e motorista.
-- PASSO B: Incrementa tentativas das reservas RESERVADAS de hoje (< 3)
--          Envia lembrete: "Lembrete (X/3): Confirme suas viagens de hoje."
-- PASSO C: Limpa notificações de dias anteriores.
```

---

## 🔧 Função Utilitária

```sql
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.usuarios
    WHERE id = auth.uid() AND perfil = 'ADMIN'
  );
END;
$$ LANGUAGE plpgsql SECURITY INVOKER SET search_path = public;
```

---

> **Arquivo SQL completo:** `schema_completo_gtep.sql`