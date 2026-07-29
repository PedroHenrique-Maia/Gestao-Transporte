# 🗺️ Roadmap de Evolução do Projeto — GTEP

Documento vivo do escopo e progresso. Toda feature é listada e atualizada ao ser concluída.

## 🚧 Em Andamento
(Nenhuma tarefa em andamento no momento)

## 🗃️ Backlog / Melhorias Futuras
- [ ] Implementar validação Zod em todas as Server Actions
- [ ] Criptografia PII via pgcrypto (e-mails mascarados no banco)
- [ ] OSRM próprio em Docker para produção
- [ ] Middleware de Rate Limiting e CSP rigoroso
- [ ] Testes automatizados (unitários + integração)

## ✅ Concluído (Histórico de Entrega)
- [x] **Fase 10: Blindagem dos Arquivos MODELO**
  - [x] Sincronização dos 8 arquivos MODELO com a realidade do código.
  - [x] Verificação cruzada dos 16 requisitos originais do cliente.
  - [x] Remoção de referências a pastas/rotas inexistentes.
- [x] **Fase 9: Documentação Extrema (Global)**
  - [x] Comentários didáticos linha a linha em `src/modulos/`, `src/compartilhado/`, `src/components/`, `src/app/`.
  - [x] Expurgo de menções não profissionais (IA, grill-me) de toda a codebase.
- [x] **Fase 8: Acompanhamento em Tempo Real**
  - [x] Rastreador GPS do Motorista (`RastreadorGPS.tsx`) com envio silencioso a cada 10 min.
  - [x] Painel ETA Matemático (Haversine + Leaflet/OSRM).
- [x] **Fase 7: Comunicação e Notificações In-App (Sininho)**
  - [x] Central de Notificações Realtime (Supabase Realtime / WebSockets).
  - [x] Notificação imediata de confirmação e cancelamento ao Motorista.
  - [x] Mensageria bidirecional: Admin→Todos, Motorista→Passageiros, Professor→Motorista.
  - [x] Chat 1:1 com histórico persistente.
- [x] **Fase 6: Controle de Frota Avançado (Cérebro Matemático)**
  - [x] Motor de Alocação e Preenchimento Natural (`motor_alocacao.ts`).
  - [x] Trava de Limite de Vagas em tempo real (anti-overbooking).
  - [x] Re-alocação matemática para cancelamentos e quebras de veículos.
- [x] **Fase 5: Refatoração DDD e Modularização**
  - [x] Fragmentação de monólitos (`actions.ts`) em micro-módulos nomeados.
  - [x] Passageiro: `solicitacoes`, `confirmacoes`, `cancelamentos`.
  - [x] Admin: `usuarios`, `malha_logistica`, `aprovacoes`, `motor_raiox`.
  - [x] Motorista: `frota`, `viagens`, `rastreamento`, `motor_alocacao`.
- [x] **Fase 4A: App do Passageiro (Professor) — PWA Mobile**
  - [x] Rota `/app` com viagens ativas e banner dinâmico de lembrete.
  - [x] Solicitação Ad-Hoc com mapa interativo (Leaflet).
  - [x] Confirmação e Cancelamento de viagens.
- [x] **Fase 3B: Painel do Motorista — PWA Mobile**
  - [x] Rota `/motorista` com cadastro de veículo (placa/assentos).
  - [x] Lista de passageiros confirmados do dia.
  - [x] Swipe-to-Confirm (Check-in IDA/VOLTA).
  - [x] Bloqueio Fraco (sem veículo = sem ações).
- [x] **Fase 3A: Painel do Administrador — Desktop**
  - [x] Rota `/dashboard` com sidebar responsiva.
  - [x] Gestão de Pontos de Embarque com Geocoding (Nominatim OSM).
  - [x] Grade de Horários e Malha Logística.
  - [x] Dashboard Analítico (Raio-X da Frota D-30 a D+15).
  - [x] Gestão da Lista VIP e Aprovação Ad-Hoc.
- [x] **Fase 3: Motor de Confirmação (Cron Job)**
  - [x] `pg_cron` dispara 4 vezes por manhã (05:00, 05:30, 06:00, 06:30).
  - [x] Incrementa tentativas + envia lembrete.
  - [x] Cancela automaticamente após 3 tentativas (CANCELADA_NOSHOW).
  - [x] Notifica passageiro e motorista.
- [x] **Fase 1: Infraestrutura Base**
  - [x] Next.js 15 com PWA e CSS Modules.
  - [x] Supabase: Tabelas, RLS, ENUMs e Triggers.
  - [x] Autenticação SSR (Cookies seguros).
  - [x] Login por e-mail (Admin cria as contas).
- [x] Levantamento de requisitos e visão de produto.
- [x] Definição de stack: Next.js + Supabase.
- [x] Inicialização arquitetural (Boilerplate MODELO).
