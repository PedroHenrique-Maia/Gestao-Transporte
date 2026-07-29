# 🏗️ Blueprint de Replicação — GTEP (Documento de Fidelidade 95%)

> **Propósito:** Este documento é o complemento dos 9 arquivos-modelo. Juntos, eles fornecem informação suficiente para uma IA sem acesso ao código-fonte recriar o sistema GTEP com ~95% de fidelidade.

---

## 📦 1. Dependências Exatas (`package.json`)

```json
{
  "name": "gen_trans",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint"
  },
  "dependencies": {
    "@supabase/ssr": "^0.12.3",
    "@supabase/supabase-js": "^2.110.7",
    "leaflet": "^1.9.4",
    "lucide-react": "^1.25.0",
    "next": "16.2.10",
    "react": "19.2.4",
    "react-dom": "19.2.4",
    "react-leaflet": "^5.0.0",
    "zod": "^4.4.3"
  },
  "devDependencies": {
    "@types/leaflet": "^1.9.21",
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "eslint": "^9",
    "eslint-config-next": "16.2.10",
    "typescript": "^5"
  }
}
```

### Variáveis de Ambiente (`.env.local`)
```
NEXT_PUBLIC_SUPABASE_URL="https://url-do-seu-projeto.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="sua-chave-anonima-aqui"
SUPABASE_SERVICE_ROLE_KEY="sua-service-role-key-aqui"
NEXT_PUBLIC_SITE_URL="http://localhost:3001"
```

---

## 🎨 2. Estética e Design (Resumo)

O sistema usa **Vanilla CSS com CSS Modules** (sem Tailwind). Ícones via `lucide-react`. Fonte: `system-ui`. Cada painel tem seu próprio arquivo `.module.css`.

**Tela de Login:** Única tela em **Dark Mode** (`#0f172a`). Card centralizado com efeito Glassmorphism sutil, botão azul `#3b82f6`, inputs com borda `#334155` e foco azul. Inclui divisor "ou" e botão branco para Google OAuth.

**Painéis Admin, Motorista e Passageiro:** Todos em **Light Mode estilo Uber (Preto & Branco)**. Fundo `#ffffff`, texto `#000000`, cards com `border: 1px solid #000000` e `border-radius: 12px`, botões primários pretos full-width com `font-weight: 800`.

**Admin (Desktop):** Sidebar fixa de 280px à esquerda (escondida em mobile com hamburger + overlay). Breakpoint: `1024px`. Navegação por links na sidebar. Conteúdo à direita com `margin-left: 280px` em desktop.

**Motorista e Passageiro (Mobile-First):** Bottom Bar fixa (70px) com `env(safe-area-inset-bottom)` para iPhones. Links com ícone em cima e label embaixo. O check-in do motorista usa um **Swipe-to-Confirm** implementado com `<input type="range">` estilizado (thumb preto redondo de 50px sobre fundo cinza com texto "Deslize para Confirmar >" sobreposto via `position: absolute`).

**Variáveis globais** (`globals.css`): `--cor-primaria: #3b82f6`, `--cor-erro: #ef4444`, `--cor-sucesso: #22c55e`, `--cor-borda: #334155`.

---

## 🧠 3. Algoritmo do Cérebro Matemático (`motor_alocacao.ts`)

> Este é o gap mais crítico. Abaixo está o pseudocódigo EXATO da implementação.

### 3.1. Assinatura
```typescript
export async function recalcularAlocacaoFrota(
  data_viagem: string,    // ISO: "2026-07-28"
  direcao: 'IDA' | 'VOLTA'
): Promise<void>
```

### 3.2. Algoritmo Passo-a-Passo

```
FUNÇÃO recalcularAlocacaoFrota(data_viagem, direcao):

  // Usa cliente Admin (bypass RLS) — visão global obrigatória
  supabaseAdmin = criarClienteSupabaseAdmin()

  // ═══════════════════════════════════════════════════════════
  // PASSO 1: BUSCAR FILA DE PASSAGEIROS CONFIRMADOS
  // ═══════════════════════════════════════════════════════════
  reservasBrutas = SELECT id, passageiro_id, data_confirmacao, grade_horarios(direcao)
                   FROM reservas
                   WHERE data_viagem = @data_viagem
                     AND status = 'CONFIRMADA'
                   ORDER BY data_confirmacao ASC    ← First Come First Served

  // Filtro em memória: só pega a direção correta (IDA ou VOLTA)
  // POR QUE em memória: PostgREST não faz Inner Join com filtro em relacionamento 1:N
  reservas = reservasBrutas.filter(r => r.grade_horarios.direcao === direcao)

  SE reservas está vazio → RETURN (nada a fazer)

  // ═══════════════════════════════════════════════════════════
  // PASSO 2: BUSCAR FROTA E ORDENAR POR PRIORIDADE
  // ═══════════════════════════════════════════════════════════
  veiculosData = SELECT id, capacidade_assentos, usuarios!inner(codigo)
                 FROM veiculos

  SE veiculosData está vazio → RETURN

  // Ordenação: Maiores veículos primeiro (gastar menos gasolina)
  //            Desempate: motorista mais antigo (menor código) primeiro
  veiculos = veiculosData.sort(
    1º → capacidade_assentos DESC
    2º → usuarios.codigo ASC
  )

  passageirosPendentes = [...reservas]    // Cópia da fila
  alocacoes = []                          // Array {reservaId, veiculoId}

  // ═══════════════════════════════════════════════════════════
  // PASSO 3: REGRA DE FIDELIDADE (APENAS NA VOLTA)
  // ═══════════════════════════════════════════════════════════
  // Se é VOLTA: tenta colocar o professor na MESMA VAN da IDA
  SE direcao === 'VOLTA':
    reservasIda = SELECT passageiro_id, veiculo_id
                  FROM reservas
                  WHERE data_viagem = @data_viagem
                    AND status = 'CONFIRMADA'
                    AND veiculo_id IS NOT NULL
                    AND grade_horarios.direcao = 'IDA'

    mapaIda = HashMap(passageiro_id → veiculo_id)

    PARA CADA veículo V em veiculos:
      assentosLivres = V.capacidade_assentos

      // Identifica quem na fila de VOLTA veio nessa VAN na IDA
      clientesFiéis = passageirosPendentes.filter(p => mapaIda[p.passageiro_id] === V.id)

      PARA CADA fiel em clientesFiéis:
        SE assentosLivres > 0:
          alocacoes.push({ reservaId: fiel.id, veiculoId: V.id })
          assentosLivres--
          passageirosPendentes.remove(fiel)

  // ═══════════════════════════════════════════════════════════
  // PASSO 4: ALOCAÇÃO NATURAL (FIRST-IN, FIRST-OUT)
  // ═══════════════════════════════════════════════════════════
  // Preenche 100% do Veículo 1, depois passa pro Veículo 2, etc.
  PARA CADA veículo V em veiculos:
    ocupadosAqui = alocacoes.count(a => a.veiculoId === V.id)
    assentosLivres = V.capacidade_assentos - ocupadosAqui

    ENQUANTO assentosLivres > 0 E passageirosPendentes.length > 0:
      passageiro = passageirosPendentes.shift()  // Tira da ponta (FIFO)
      alocacoes.push({ reservaId: passageiro.id, veiculoId: V.id })
      assentosLivres--

  // ═══════════════════════════════════════════════════════════
  // PASSO 5: TRATAMENTO DE OVERBOOKING
  // ═══════════════════════════════════════════════════════════
  // Se sobrou gente = overbooking. Rebaixa para PENDENTE (alerta na Torre de Controle)
  SE passageirosPendentes.length > 0:
    PARA CADA p em passageirosPendentes:
      UPDATE reservas SET status = 'PENDENTE', veiculo_id = NULL WHERE id = p.id

  // ═══════════════════════════════════════════════════════════
  // PASSO 6: PERSISTÊNCIA (SALVA ALOCAÇÃO NO BANCO)
  // ═══════════════════════════════════════════════════════════
  PARA CADA aloc em alocacoes:
    UPDATE reservas SET veiculo_id = aloc.veiculoId WHERE id = aloc.reservaId
```

### 3.3. Quando o Motor é Disparado
O motor roda automaticamente em **5 gatilhos**:
1. **Passageiro confirma presença** → `confirmacoes.actions.ts`
2. **Passageiro cancela reserva** → `cancelamentos.actions.ts`
3. **Motorista salva/atualiza veículo** → `frota.actions.ts`
4. **Admin deleta ponto de embarque** → `malha_logistica.actions.ts`
5. **Admin deleta grade de horário** → `malha_logistica.actions.ts`

---

## 🔐 4. Middleware — Proteção de Rotas (`src/proxy.ts`)

> **Atenção:** O arquivo se chama `proxy.ts` mas funciona como middleware do Next.js. Deve ser exportado como `middleware` no root do `src/`.

### 4.1. Lógica
```
PARA CADA requisição HTTP:

  1. Criar cliente Supabase SSR com os cookies da request
  2. Validar sessão via supabase.auth.getUser()

  SE (não logado) E (rota não é /entrar, /auth, /api, /):
    → REDIRECT para /entrar

  SE (logado) E (rota é /entrar ou /auth):
    → REDIRECT para /dashboard

  SENÃO:
    → Prosseguir normalmente
```

### 4.2. Matcher
```typescript
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
```

### 4.3. Roteamento Pós-Login (na Server Action de login)
```
SE perfil === 'MOTORISTA'                    → redirect('/motorista')
SE perfil in ['PASSAGEIRO','PROFESSOR','TEMPORARIO'] → redirect('/app')
SE perfil === 'ADMIN' (default)              → redirect('/dashboard')
SE perfil === 'TEMPORARIO' E validade < hoje → signOut + redirect('/entrar?erro=Expirado')
```

---

## 🔌 5. Integrações em Tempo Real (WebSockets e GPS)

### 5.1. Sininho — Notificações Realtime (`Sininho.tsx`)
```
COMPONENTE Sininho({ usuarioId }):
  // É um 'use client' component

  1. No useEffect, busca notificações de HOJE:
     SELECT * FROM notificacoes
       WHERE usuario_id = @usuarioId
         AND criado_em >= HOJE_00:00
       ORDER BY criado_em DESC

  2. Se inscreve no WebSocket do Supabase:
     canal = supabase.channel('realtime_notificacoes')
       .on('postgres_changes', {
         event: 'INSERT',
         schema: 'public',
         table: 'notificacoes',
         filter: `usuario_id=eq.${usuarioId}`
       })
       .subscribe()

  3. Ao clicar no sino: marca todas como lidas (UPDATE lida=true)

  CLEANUP: supabase.removeChannel(canal)
```

**Ícone:** `lucide-react` → `<Bell size={24} color="#475569" />`
**Badge:** Bolinha vermelha `#ef4444` com contagem de não-lidas.
**Dropdown:** 300px de largura, max-height 400px, lista de mensagens com hora.

### 5.2. Rastreador GPS (`RastreadorGPS.tsx`)
```
COMPONENTE RastreadorGPS({ veiculoId }):
  // É um 'use client' que renderiza NULL (invisível)

  1. No useEffect, chama navigator.geolocation.getCurrentPosition()
  2. Envia Lat/Lng via Server Action: atualizarLocalizacaoVeiculo(veiculoId, lat, lng)
  3. Repete a cada 600.000 ms (10 minutos) via setInterval
  4. Se o usuário nega GPS → console.warn (não trava o app)

  CLEANUP: clearInterval
```

**Server Action GPS** (`rastreamento.actions.ts`):
```typescript
// Atualiza 3 campos na tabela veiculos:
UPDATE veiculos SET
  ultima_lat = @lat,
  ultima_lng = @lng,
  ultima_atualizacao = NOW()
WHERE id = @veiculoId
```

### 5.3. ETA + Mapa ao Vivo (`TempoEstimadoChegada.tsx` + `MapaAoVivo.tsx`)
```
COMPONENTE TempoEstimadoChegada({ veiculoId, pontoLat, pontoLng }):

  1. Busca posição inicial: SELECT ultima_lat, ultima_lng FROM veiculos WHERE id = @veiculoId
  2. Se inscreve no WebSocket:
     canal = supabase.channel('rastreamento-veiculo')
       .on('postgres_changes', {
         event: 'UPDATE',
         table: 'veiculos',
         filter: `id=eq.${veiculoId}`
       })
  3. A cada atualização:
     distância = Haversine(vLat, vLng, pontoLat, pontoLng)  → em KM
     tempo = Math.ceil((distância / 30) * 60)               → em minutos (30 km/h)
  4. Renderiza o <MapaAoVivo> com a Polyline (rota OSRM)
```

**MapaAoVivo.tsx** = Envelope `dynamic(() => import('./MapaInterno'), { ssr: false })`
*(Obrigatório porque Leaflet precisa de `window` e Next.js renderiza no servidor)*

**MapaInterno.tsx**:
```
- MapContainer com tiles do OpenStreetMap
- Marker azul = posição da Van (vanIcon)
- Marker vermelho = Ponto de embarque (destinoIcon)
- Polyline azul (#3b82f6, weight 4) = rota OSRM
- API: GET https://router.project-osrm.org/route/v1/driving/{vLng},{vLat};{dLng},{dLat}?overview=full&geometries=geojson
- OSRM retorna [lon,lat], Leaflet precisa de [lat,lon] → inverter
```

**Haversine (`CalculoGeolocalizacao.ts`):**
```typescript
R = 6371 km
distância = R × 2 × atan2(√a, √(1−a))
  onde a = sin²(Δlat/2) + cos(lat1)×cos(lat2)×sin²(Δlon/2)

ETA = Math.ceil((distância / 30) × 60) minutos   // velocidade média: 30 km/h
```

---

## ⚡ 6. Server Actions — Assinaturas e Lógica Completa

### 6.1. Módulo `autenticacao/`

| Função | Assinatura | Lógica |
|--------|-----------|--------|
| `loginComEmail` | `(formData: FormData)` | Valida com Zod (email+senha min 6). Autentica via `signInWithPassword`. Redireciona por perfil. Verifica TTL de temporários. |
| `loginComGoogle` | `()` | `signInWithOAuth({ provider: 'google' })` com callback `/auth/callback`. |
| `sairSistema` | `()` | `signOut()` → redirect `/entrar`. |
| `cadastrarComEmail` | `(formData: FormData)` | `signUp()` → redirect `/dashboard`. Lista VIP verifica via Trigger no banco. |

### 6.2. Módulo `admin/`

| Função | Assinatura | Lógica Resumida |
|--------|-----------|-----------------|
| `criarUsuario` | `(formData: FormData)` | Cria no Auth (cliente stateless sem afetar sessão do Admin) + INSERT em `usuarios`. Se PROFESSOR/PASSAGEIRO, cria `professores_rotina` junto. |
| `editarUsuario` | `(formData: FormData)` | UPDATE `usuarios` (nome, perfil, validade). Não altera senha. |
| `deletarPessoa` | `(formData: FormData)` | DELETE por email. Se era motorista, recalcula alocação futura. |
| `salvarRotinaSemanal` | `(formData: FormData)` | UPSERT em `professores_rotina` (onConflict: passageiro_id). Apenas Admin. |
| `criarPontoEmbarque` | `(formData: FormData)` | Geocoding Nominatim (endereço→lat/lng) + INSERT `pontos_embarque`. |
| `deletarPontoEmbarque` | `(formData: FormData)` | Cancela reservas futuras vinculadas + DELETE ponto + recalcula frota. |
| `criarGradeHorario` | `(formData: FormData)` | Hora e Minuto são `<select>` separados (minutos de 5 em 5). INSERT `grade_horarios`. |
| `deletarGradeHorario` | `(formData: FormData)` | Cancela reservas futuras + DELETE grade + recalcula frota. |
| `aprovarAdHoc` | `(formData: FormData)` | Valida capacidade total da frota vs vagas ocupadas. Se cabe → UPDATE status = 'RESERVADA'. |
| `recusarAdHoc` | `(formData: FormData)` | DELETE da reserva. |
| `obterRaioXDaFrota` | `(): Promise<LinhaRaioX[]>` | BFF que cruza veículos × reservas (D-30 a D+15), agrupa por Data+Veículo, retorna ocupação IDA/VOLTA + lista de passageiros. |

### 6.3. Módulo `motorista/`

| Função | Assinatura | Lógica Resumida |
|--------|-----------|-----------------|
| `salvarVeiculo` | `(formData: FormData)` | Se já existe, UPDATE. Senão, INSERT. Dispara recálculo de alocação para todas as reservas futuras. |
| `fazerCheckin` | `(formData: FormData)` | INSERT `checkins_auditoria` + UPDATE reserva → status 'ANDAMENTO'. |
| `registrarFalta` | `(formData: FormData)` | UPDATE reserva → status 'CANCELADA'. |
| `finalizarCorrida` | `(formData: FormData)` | Busca reservas por data+veículo+direção+horário. ANDAMENTO→ENCERRADA. CONFIRMADA→CANCELADA (não embarcou). |
| `atualizarLocalizacaoVeiculo` | `(veiculoId, lat, lng)` | UPDATE `veiculos` (ultima_lat, ultima_lng, ultima_atualizacao). Silencioso, sem revalidatePath. |

### 6.4. Módulo `passageiro/`

| Função | Assinatura | Lógica Resumida |
|--------|-----------|-----------------|
| `confirmarReserva` | `(formData: FormData)` | Calcula capacidade total da frota. Conta vagas ocupadas (via Admin client para bypass RLS). Se cabe → UPDATE 'CONFIRMADA' + timestamp. Roda motor de alocação. Notifica motorista via insert em `notificacoes` (Admin client). |
| `solicitarVagaAdHoc` | `(formData: FormData)` | Bloqueia D+0 (apenas D+1+). Trava duplicidade. Cruza com `professores_rotina`: se dia+horário batem → 'RESERVADA' (auto-aprovada). Senão → 'PENDENTE' (vai pro Admin). |
| `cancelarReserva` | `(formData: FormData)` | UPDATE 'CANCELADA_NOSHOW' + limpa veiculo_id. Se era CONFIRMADA → notifica motorista + recalcula frota. |

### 6.5. Módulo `mensageria/`

| Função | Assinatura | Lógica Resumida |
|--------|-----------|-----------------|
| `adminEnviarComunicado` | `(alvo, mensagem)` | Busca IDs do tipo (professores/motoristas/todos). INSERT batch em `notificacoes` com prefixo "📢 [COMUNICADO ADMIN]". |
| `motoristaAvisarPassageiros` | `(motorista_id, mensagem)` | Busca passageiros CONFIRMADOS do dia na van do motorista. INSERT batch com prefixo "🚌 [AVISO DO MOTORISTA]". |
| `professorAvisarMotorista` | `(reserva_id, nome, mensagem, contexto?)` | Busca veículo→motorista via reserva. INSERT 1 notificação com prefixo "💬 [Mensagem de X]" + remetente_id + contexto. |
| `enviarMensagemLote` | `(remetente_nome, ids[], mensagem, contexto?)` | INSERT batch para lista de IDs selecionados via checkbox. |
| `buscarHistoricoChat` | `(contexto): Promise<[]>` | SELECT notificações por contexto. Admin vê tudo. Outros vêem só onde são remetente ou destinatário. Desduplicação via Map. |

---

## 🔀 7. Diagramas de Fluxo (Sequências Ponta-a-Ponta)

### 7.1. Fluxo de Confirmação Matutina

```mermaid
sequenceDiagram
    participant Cron as pg_cron (05:00)
    participant BD as PostgreSQL
    participant Prof as Professor (App)
    participant Motor as motor_alocacao.ts
    participant Mot as Motorista

    Cron->>BD: Incrementa tentativas (< 3)
    BD->>Prof: INSERT notificação "Lembrete (1/3)"
    Note over Prof: Sininho toca via WebSocket

    alt Professor confirma
        Prof->>BD: UPDATE status='CONFIRMADA'
        Prof->>Motor: recalcularAlocacaoFrota()
        Motor->>BD: UPDATE veiculo_id (alocação)
        Motor->>Mot: INSERT notificação "Professor confirmou"
    end

    Cron->>BD: (05:30) Incrementa novamente
    Cron->>BD: (06:00) Incrementa novamente

    alt Sem resposta após 3 tentativas
        Cron->>BD: UPDATE status='CANCELADA_NOSHOW'
        BD->>Prof: INSERT "Reserva cancelada"
        BD->>Mot: INSERT "Passageiro cancelado (No Show)"
    end
```

### 7.2. Fluxo de Solicitação Ad-Hoc

```mermaid
sequenceDiagram
    participant Prof as Professor
    participant SA as solicitacoes.actions.ts
    participant BD as PostgreSQL
    participant Admin as Administrador

    Prof->>SA: solicitarVagaAdHoc(ponto, grade, data)
    SA->>SA: Valida D+1 e duplicidade
    SA->>BD: SELECT professores_rotina

    alt Dia + Horário batem com rotina
        SA->>BD: INSERT status='RESERVADA'
        Note over Prof: Auto-aprovado!
    else Fora da rotina
        SA->>BD: INSERT status='PENDENTE'
        Note over Admin: Aparece no painel de Aprovações
    end

    alt Admin aprova
        Admin->>BD: UPDATE status='RESERVADA'
        Note over Admin: Valida limite de frota antes
    else Admin recusa
        Admin->>BD: DELETE reserva
    end
```

### 7.3. Fluxo de Checkin e Finalização

```mermaid
sequenceDiagram
    participant Mot as Motorista
    participant SA as viagens.actions.ts
    participant BD as PostgreSQL

    Mot->>SA: fazerCheckin(reserva_id, 'IDA')
    SA->>BD: INSERT checkins_auditoria
    SA->>BD: UPDATE reserva status='ANDAMENTO'

    Note over Mot: Faz a viagem...

    Mot->>SA: finalizarCorrida(data, veiculo, direcao, horario)
    SA->>BD: SELECT reservas do veículo+direção+horário

    loop Para cada reserva
        alt status='ANDAMENTO'
            SA->>BD: UPDATE status='ENCERRADA'
        else status='CONFIRMADA' (não embarcou)
            SA->>BD: UPDATE status='CANCELADA'
        end
    end
```

---

## 🏠 8. Estrutura de Layouts e Rotas

### 8.1. Layout Root (`src/app/layout.tsx`)
- Importa `globals.css`
- Metadata: `title: "GTEP"`, `description: "Gestão de Transporte"`
- Envolve `{children}` num `<html>` + `<body>`

### 8.2. Layouts por Painel

| Rota | Layout | Proteção | Componentes Fixos |
|------|--------|----------|-------------------|
| `/entrar` | Nenhum (card centrado) | Público | — |
| `/dashboard/*` | `Sidebar` + `Sininho` | Verifica perfil ADMIN | `MenuLateral.tsx` (sidebar colapsável) |
| `/motorista/*` | `BottomBar` + `Sininho` + `RastreadorGPS` | Verifica perfil MOTORISTA + veículo cadastrado | `MenuInferior.tsx` |
| `/app/*` | `BottomBar` + `Sininho` | Verifica perfil PASSAGEIRO/PROFESSOR/TEMPORARIO | `MenuInferior.tsx` |

### 8.3. Proteção dentro dos Layouts (Server Component)
```typescript
// Padrão usado em todos os layouts protegidos:
const supabase = await criarClienteSupabaseServer()
const { data: { user } } = await supabase.auth.getUser()
if (!user) redirect('/entrar')

const { data: usuario } = await supabase
  .from('usuarios').select('perfil, nome').eq('id', user.id).single()

if (usuario?.perfil !== 'ADMIN') redirect('/entrar')  // ou MOTORISTA, etc.
```

### 8.4. Menu do Admin (MenuLateral.tsx) — Links da Sidebar
```
/dashboard           → "Dashboard" (Torre de Controle)
/dashboard/usuarios  → "Usuários"
/dashboard/embarque  → "Embarque"
/dashboard/grade_horarios → "Horários"
/dashboard/aprovacoes → "Aprovações"
[Botão Sair]         → sairSistema()
```

### 8.5. Menu Mobile (MenuInferior.tsx) — Links da Bottom Bar
**Motorista:**
```
/motorista           → 🚐 "Rota" (ícone: Truck)
/motorista/veiculo   → 🔧 "Veículo" (ícone: Settings)
[Botão Sair]         → sairSistema()
```

**Passageiro:**
```
/app                 → 📋 "Viagens" (ícone: Calendar)
/app/solicitar       → ➕ "Solicitar" (ícone: PlusCircle)
[Botão Sair]         → sairSistema()
```

---

## 🏗️ 9. Arquitetura Supabase — 3 Clientes

| Cliente | Arquivo | Uso | RLS |
|---------|---------|-----|-----|
| **Browser** | `compartilhado/supabase/client.ts` | Componentes `'use client'` (Sininho, ETA, Mapa) | ✅ Respeita |
| **Server** | `compartilhado/supabase/server.ts` | Server Components + Server Actions (via cookies) | ✅ Respeita |
| **Admin** | `compartilhado/supabase/admin.ts` | Motor Matemático, Mensageria, Contagem global | ❌ Bypass total |

**Padrão do Admin Client:**
```typescript
export function criarClienteSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY,  // ← Chave secreta!
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}
```

**Padrão de Importação Dinâmica:** O Admin é sempre importado via `await import()` para evitar que o Next.js exponha a Service Role Key em bundles do cliente.

---

## 📊 10. Torre de Controle — Motor Raio-X (`motor_raiox.ts`)

### Tipo de Retorno:
```typescript
type LinhaRaioX = {
  id_linha: string          // "2026-07-28_uuid-veiculo"
  data: string              // "2026-07-28"
  veiculo_id: string
  placa: string
  motorista_id: string
  motorista_nome: string
  capacidade: number
  ocupacaoIda: number
  ocupacaoVolta: number
  passageirosIda: { id: string, nome: string }[]
  passageirosVolta: { id: string, nome: string }[]
}
```

### Lógica:
1. Busca todos os veículos ativos (+ nome do motorista via JOIN)
2. Define janela temporal: D-30 até D+15
3. Busca reservas CONFIRMADAS/ANDAMENTO/ENCERRADAS da janela com veículo alocado
4. Pré-preenche o dia de HOJE com todos os veículos (mesmo vazios)
5. Agrupa por chave `${data}_${veiculoId}` num Map
6. Conta ocupação IDA/VOLTA e guarda lista de passageiros
7. Ordena: data DESC, placa ASC

---

## 🔧 11. Configurações Auxiliares

### `next.config.ts`
```typescript
const nextConfig: NextConfig = {}  // Vazio — sem customizações especiais
export default nextConfig
```

### `tsconfig.json` — Destaques
```json
{
  "compilerOptions": {
    "target": "ES2017",
    "strict": true,
    "jsx": "react-jsx",
    "paths": { "@/*": ["./src/*"] }
  }
}
```

### Correção Leaflet no Next.js (obrigatória):
```typescript
// No MapaInterno.tsx, ANTES de qualquer uso:
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
})
```

---

## ⚠️ 12. Errata do Schema SQL

O arquivo `schema_completo_gtep.sql` tem 2 divergências do código em produção:

1. **Coluna `veiculo_id` duplicada** na tabela `reservas` (linhas 54 e 60). Remover a segunda ocorrência.
2. **Campos GPS ausentes** na tabela `veiculos`. Adicionar:
```sql
ALTER TABLE public.veiculos ADD COLUMN ultima_lat numeric;
ALTER TABLE public.veiculos ADD COLUMN ultima_lng numeric;
ALTER TABLE public.veiculos ADD COLUMN ultima_atualizacao timestamptz;
```
3. **Falta a policy `DELETE` de `professores_rotina`** (a linha 215 está cortada). Deve ser:
```sql
CREATE POLICY "Admin gerencia rotinas (DELETE)"
ON public.professores_rotina FOR DELETE TO authenticated USING (public.is_admin());
```

---

*Este documento, combinado com os 9 arquivos originais, fornece o blueprint técnico completo para replicação do GTEP.*
