# 🚌 GTEP — Sistema de Gestão de Transporte Docente

Sistema logístico de "Cérebro Matemático" que erradica **Vagas Fantasmas** no transporte de docentes e colaboradores (Case PUC-Rio). Exige confirmações ativas, cancela reservas não confirmadas automaticamente e recalcula a frota em tempo real.

---

## 🎯 Requisitos Funcionais Atendidos (Originais do Cliente)

| # | Requisito Original | Status | Módulo Responsável |
|---|-------------------|--------|-------------------|
| 1 | Definição de perfis de usuários (admin, professor, motorista, temporário) | ✅ | ENUM `tipo_perfil` no Banco + RLS |
| 2 | Cadastro de professores, motoristas e temporários (apenas o admin) | ✅ | `modulos/admin/usuarios.actions.ts` |
| 3 | Cadastro de temporários com período de validade (apenas o admin) | ✅ | Campo `validade_acesso` na tabela `usuarios` |
| 4 | Cadastro de veículos e assentos (apenas motoristas) | ✅ | `modulos/motorista/frota.actions.ts` + RLS bloqueia Admin |
| 5 | Cadastro de locais e horários de embarque padrão (apenas o admin) | ✅ | `modulos/admin/malha_logistica.actions.ts` |
| 6 | Envio automático de solicitação de confirmação na manhã da viagem | ✅ | `pg_cron` + função `processar_notificacoes_e_expurgo()` |
| 7 | Edição do local de embarque via mapa + informações adicionais | ✅ | Leaflet + `passageiro/solicitacoes.actions.ts` |
| 8 | Reenvio automático após 30 min sem resposta | ✅ | Cron `'0,30 5,6 * * *'` (05:00, 05:30, 06:00, 06:30) |
| 9 | Cancelamento automático após 3 tentativas sem confirmação | ✅ | Cron Job: `tentativas_confirmacao >= 3 → CANCELADA_NOSHOW` |
| 10 | Cálculo automático da quantidade de veículos necessária | ✅ | `modulos/motorista/motor_alocacao.ts` (Cérebro Matemático) |
| 11 | Envio de mensagens individuais ou coletivas | ✅ | `modulos/mensageria/actions.ts` + Sininho (WebSocket) |
| 12 | Solicitação de vaga em dia diferente (endereçada ao admin) | ✅ | `passageiro/solicitacoes.actions.ts` → `admin/aprovacoes.actions.ts` |
| 13 | Cancelamento do uso com notificação automática ao motorista | ✅ | `passageiro/cancelamentos.actions.ts` (notifica via `notificacoes`) |
| 14 | Acompanhamento em tempo real + estimativa de chegada (ETA) | ✅ | `RastreadorGPS.tsx` + `TempoEstimadoChegada.tsx` + `MapaAoVivo.tsx` |
| 15 | Geração de relatórios e histórico de utilização | ✅ | `admin/motor_raiox.ts` + `TorreDeControle.tsx` (D-30 a D+15) |
| 16 | Registro de presença ida e volta (apenas o motorista) | ✅ | `motorista/viagens.actions.ts` (Check-in IDA/VOLTA) |

---

## 💻 Stack Tecnológica

| Camada | Tecnologia | Motivo |
|--------|-----------|--------|
| Framework | Next.js 15 (App Router) | SSR + Server Actions + PWA |
| Linguagem | TypeScript | Tipagem rigorosa |
| Estilos | Vanilla CSS / CSS Modules | Controle total sem Tailwind |
| Banco + Auth + Realtime | Supabase (PostgreSQL + RLS) | Custo zero + WebSockets nativos |
| Mapas | Leaflet + react-leaflet + OpenStreetMap | Custo zero (sem Google Maps) |
| Rotas no Mapa | OSRM (Open Source Routing Machine) | Trajeto real pelas ruas, custo zero |
| Geocoding | Nominatim (OpenStreetMap) | Converter coordenadas em endereços |
| Padrão Arquitetural | Domain-Driven Design (DDD) | Código agrupado por contexto de negócio |

---

## 🗺️ Mapa de Navegação DDD (Estrutura de Arquivos)

```
src/
├── app/                              # ROTAS DO NEXT.JS (Interface Visual)
│   ├── layout.tsx                    # Layout raiz (HTML, fontes, metadata)
│   ├── page.tsx                      # Landing page (redireciona por perfil)
│   ├── globals.css                   # Reset CSS global
│   ├── entrar/                       # Tela de Login (E-mail + Senha)
│   │   ├── page.tsx
│   │   └── entrar.module.css
│   ├── auth/callback/                # OAuth callback (Google)
│   │   └── route.ts
│   ├── dashboard/                    # PAINEL DO ADMIN (Desktop)
│   │   ├── layout.tsx                # Sidebar + Proteção de perfil ADMIN
│   │   ├── page.tsx                  # Dashboard analítico (KPIs)
│   │   ├── admin.module.css
│   │   ├── MenuLateral.tsx           # Navegação lateral
│   │   ├── TorreDeControle.tsx       # Tabela Raio-X da frota (D-30 a D+15)
│   │   ├── usuarios/page.tsx         # CRUD de Usuários + Lista VIP
│   │   ├── embarque/page.tsx         # CRUD de Pontos de Embarque (Geocoding)
│   │   ├── grade_horarios/page.tsx   # CRUD da Malha Logística
│   │   └── aprovacoes/page.tsx       # Aprovação de Solicitações Ad-Hoc
│   ├── motorista/                    # PAINEL DO MOTORISTA (PWA Mobile)
│   │   ├── layout.tsx                # Menu Inferior + Proteção de perfil
│   │   ├── page.tsx                  # Rota do dia + Lista de passageiros
│   │   ├── motorista.module.css
│   │   ├── MenuInferior.tsx          # Bottom Bar (Mobile-First)
│   │   ├── ArrastarParaCheckin.tsx   # Swipe-to-Confirm (Auditoria)
│   │   └── veiculo/page.tsx          # Cadastro de Veículo (Placa/Assentos)
│   └── app/                          # PAINEL DO PASSAGEIRO (PWA Mobile)
│       ├── layout.tsx                # Menu Inferior + Proteção de perfil
│       ├── page.tsx                  # Viagens ativas + Cancelamento
│       ├── app.module.css
│       ├── MenuInferior.tsx
│       └── solicitar/page.tsx        # Solicitação Ad-Hoc (Mapa Leaflet)
│
├── modulos/                          # LÓGICA DE NEGÓCIO (DDD)
│   ├── admin/
│   │   ├── usuarios.actions.ts       # RF001: CRUD de Usuários + Lista VIP
│   │   ├── malha_logistica.actions.ts# RF001: Pontos de Embarque + Grades
│   │   ├── aprovacoes.actions.ts     # RF011: Aprovação de Solicitações Ad-Hoc
│   │   └── motor_raiox.ts           # RF010: Dashboard Analítico (Raio-X)
│   ├── motorista/
│   │   ├── frota.actions.ts          # RF002: Cadastro de Veículos
│   │   ├── motor_alocacao.ts         # RF006: Cérebro Matemático (Alocação)
│   │   ├── viagens.actions.ts        # RF008: Check-in + Finalização
│   │   └── rastreamento.actions.ts   # RF007: Atualizar GPS do veículo
│   ├── passageiro/
│   │   ├── solicitacoes.actions.ts   # RF011: Solicitar vaga Ad-Hoc
│   │   ├── confirmacoes.actions.ts   # RF004: Confirmar viagem
│   │   └── cancelamentos.actions.ts  # RF013: Cancelar + Notificar motorista
│   ├── mensageria/
│   │   └── actions.ts               # RF009: Chat 1:1 e Avisos Coletivos
│   └── autenticacao/
│       └── actions.ts               # Login por e-mail (Supabase Auth)
│
├── components/                       # COMPONENTES VISUAIS REUTILIZÁVEIS
│   ├── Sininho.tsx                   # RF009: Notificações Realtime (WebSocket)
│   ├── TempoEstimadoChegada.tsx      # RF007: ETA + Mapa ao Vivo
│   ├── MapaAoVivo.tsx                # Envelope SSR-safe para Leaflet
│   ├── MapaInterno.tsx               # Motor de renderização do mapa
│   ├── RastreadorGPS.tsx             # Worker invisível (GPS a cada 10 min)
│   └── mensageria/
│       ├── FormAdminComunicado.tsx    # Comunicado global (Admin → Todos)
│       ├── FormMensagemDirecionada.tsx# Chat 1:1 (Admin → Usuário)
│       ├── FormMotoristaAviso.tsx     # Aviso rápido (Motorista → Passageiros)
│       └── FormProfessorAviso.tsx     # Chat (Professor → Motorista)
│
├── compartilhado/                    # UTILITÁRIOS TRANSVERSAIS
│   ├── CalculoGeolocalizacao.ts      # Fórmula de Haversine + ETA
│   └── supabase/
│       ├── admin.ts                  # Cliente Service Role (bypass RLS)
│       ├── client.ts                 # Cliente Browser (PWA)
│       └── server.ts                 # Cliente SSR (Cookies + RLS)
│
└── proxy.ts                          # CORS Proxy para Nominatim
```

---

## 🚀 Como Iniciar

1. Instale as dependências:
```bash
npm install
```

2. Configure as variáveis de ambiente (`.env.local`):
```
NEXT_PUBLIC_SUPABASE_URL=sua_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua_anon_key
SUPABASE_SERVICE_ROLE_KEY=sua_service_role_key
```

3. Execute o schema SQL no Supabase (ver `Database.md` e `schema_completo_gtep.sql`).

4. Rode o servidor:
```bash
npm run dev
```

5. Acesse [http://localhost:3000](http://localhost:3001).

### 🚀 Deploy (Produção)

O ambiente de produção e CI/CD está configurado para rodar na **Vercel** através de integração direta com o GitHub.
Para espelhar o deploy ou recriar a infraestrutura:
1. Importe o repositório no Dashboard da Vercel.
2. Adicione as variáveis de ambiente (Supabase URL, Anon Key, e Service Role Key).
3. O build (`next build`) será feito automaticamente.

---

## 📚 Documentação Complementar

| Arquivo | Descrição |
|---------|-----------|
| `.INSTRUCTIONS.md` | Constituição e regras globais do projeto |
| `AGENTS.md` | Personas multi-agente para assistentes de IA |
| `Architecture.md` | Decisões Arquiteturais (ADRs) |
| `Database.md` | Schema completo + RLS + Cron Jobs |
| `Roadmap.md` | Histórico de entregas e backlog |

---
*Projeto estruturado com Domain-Driven Design, Clean Code e Documentação Extrema Didática.*
