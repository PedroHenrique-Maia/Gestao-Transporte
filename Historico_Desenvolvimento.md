# 📖 Contexto e Histórico de Desenvolvimento — A Saga do "Cérebro Matemático"

Este documento é o registro definitivo e detalhado de **todas as vitórias, decisões arquiteturais e implementações bem-sucedidas** construídas ao longo do nosso chat. Ele consolida o contexto da conversa, os planos de implementação, as tasks e os walkthroughs, servindo como a "caixa preta" e o cérebro do projeto.

---

## 🎯 A Visão Original
Tudo começou com o desafio de erradicar as **Vagas Fantasmas** no transporte logístico da PUC-Rio. O objetivo era sair de um processo manual para um "Cérebro Matemático" implacável (Custo Zero, focado em Next.js e Supabase).

---

## 🚦 A Máquina de Estados (Ciclo de Vida da Viagem)
Ao longo do desenvolvimento, chegamos à arquitetura perfeita de status para representar o mundo real:
- **`SOLICITADA_AD_HOC`:** O passageiro solicitou, aguardando aprovação do Admin.
- **`RESERVADA`:** A vaga é do professor, mas ele ainda precisa apertar "Confirmar".
- **`CONFIRMADA`:** O professor confirmou. O Motor Matemático roda e aloca a van, gravando o timestamp da confirmação.
- **`ANDAMENTO`:** (Antigo *Concluída*). O Motorista fez o check-in (swipe). O professor embarcou e a viagem está rodando.
- **`ENCERRADA`:** O Motorista apertou o botão "Finalizar Corrida". A corrida some da tela dele e vai para o histórico.
- **`CANCELADA_NOSHOW`:** Punição automática. Aplicada se o professor não confirmar de manhã, ou se não embarcar até o final da corrida.

---

## 🚧 Fases de Execução e Sucessos (Cronologia Detalhada)

### Fase 1: A Fundação e o Banco de Dados (Modelagem Perfeita)
- **O Desafio:** Criar uma base de dados que suportasse concorrência (ACID) e que impedisse vazamento de dados, respeitando o princípio do *Menor Privilégio*.
- **A Vitória:**
  - Desenhamos **8 tabelas** no PostgreSQL via Supabase.
  - Implementamos **Row Level Security (RLS)** extrema (`TO authenticated`), garantindo que o Motorista só mexesse na sua frota e que o Admin fosse impedido de criar veículos (RN001).
  - Resolvemos a segurança do cadastro criando a tabela `autorizacoes` (Lista VIP).

### Fase 2: O Painel do Administrador (Centro de Comando)
- **O Desafio:** Construir a interface Desktop PWA para gestão blindada contra erros humanos.
- **A Vitória:**
  - Criamos o `TorreDeControle.tsx`, um Raio-X completo da frota (D-30 a D+15).
  - **Blindagem de Inputs:** Na Grade de Horários, criamos `<selects>` separados para Horas e Minutos (pulando de 5 em 5 minutos). Isso impede o admin de criar horários quebrados acidentalmente (ex: 17:03).
  - Adotamos o *Nominatim (OpenStreetMap)* para geocoding reverso gratuito, contornando a API paga do Google Maps.

### Fase 3: O Painel do Motorista e a Auditoria Física
- **O Desafio:** Garantir check-ins ultrarrápidos e limpeza da tela de trabalho.
- **A Vitória:**
  - Desenvolvemos o **Swipe-to-Confirm** (`ArrastarParaCheckin.tsx`), forçando a auditoria in-loco (gerando logs na tabela `checkins_auditoria`).
  - **O Botão Finalizar Corrida:** Varre os professores em `ANDAMENTO`, converte para `ENCERRADA` (gravando o timestamp exato para relatórios), e pune quem ficou para trás com `CANCELADA_NOSHOW`. O painel do motorista fica limpo instantaneamente.

### Fase 4: O App do Professor (Passageiro)
- **O Desafio:** Uma tela simples e reativa focada no "hoje".
- **A Vitória:**
  - Rota protegida `/app` que puxa apenas viagens do dia. Integração visual com solicitações Ad-Hoc.

### Fase 5: O Cérebro Matemático e a Alocação Dinâmica
- **O Desafio:** Impedir o overbooking e otimizar gasolina.
- **A Vitória:**
  - O módulo `motor_alocacao.ts` recalcula o agrupamento a cada confirmação. Caso a lotação máxima seja atingida, novas aprovações são barradas.

### Fase 6: O Carrasco Matutino (Cron Job de Expurgo Inteligente)
- **O Desafio:** Cancelar não-confirmados e enviar cobranças sem fazer SPAM no celular do professor.
- **A Vitória:**
  - Delegamos a lógica para o banco usando `pg_cron` rodando às 05:00, 05:30 e 06:00.
  - **CTEs e `string_agg`:** Ao invés de mandar um aviso para cada viagem, o SQL agrupa tudo inteligentemente (Ex: *"Lembrete: Confirme suas viagens de hoje: IDA e VOLTA"*). Às 06:30, quem não respondeu toma No-Show automático.

### Fase 7: Mensageria e Notificações In-App (O Sininho)
- **O Desafio:** Como avisar usuários em tempo real de forma barata e nativa, descartando arquiteturas complexas como Web Push (Service Workers).
- **A Vitória:**
  - Escolhemos a elegância In-App: ativamos os WebSockets do *Supabase Realtime* na tabela `notificacoes`.
  - Construímos o `Sininho.tsx`. Quando o passageiro cancela, o sistema bypassa o RLS (usando o cliente Admin) e injeta o alerta direto na tela do motorista afetado, na mesma fração de segundo. Limpeza das mensagens antigas garante performance.

### Fase 8: Rastreamento e Dynamic ETA (GPS)
- **O Desafio:** Rastreio 100% gratuito e visualmente atrativo.
- **A Vitória:**
  - Componente invisível envia a Lat/Lng do motorista a cada 10 segundos (custo zero de banco via WebSockets).
  - No celular do professor, *Leaflet* + *OSRM* desenham uma linha azul cirúrgica pelas ruas exatas da cidade, conectando a Van ao Ponto de Embarque, mostrando o Tempo Estimado de Chegada (ETA). E quando a corrida encerra, o mapa some, liberando a tela.

### Fase 9: A Cartada Final do Chat (Mensagens e Mural)
- **O Desafio:** Atender o último requisito oficial (Mensagens Individuais e Coletivas) sem criar dezenas de tabelas novas e complexas.
- **A Vitória:**
  - Arquitetura enxuta: tratamos mensagens diretas como "Eventos de Notificação". O professor recebe o chat do Motorista ou o Comunicado Geral do Admin direto no mesmo Sininho. Tudo protegido pelo cliente `supabaseAdmin` no back-end.

### Fase 10: Documentação DDD e Blindagem dos Modelos
- **O Desafio:** Preparar o código para ser um "Case" de Entrevista.
- **A Vitória:**
  - Pastas separadas por domínio (`src/modulos/`). Arquivos `.md` de arquitetura sincronizados com a realidade do código. 16/16 requisitos atendidos e documentados.

### Fase 11: CI/CD e Hosting em Produção (Vercel)
- **O Desafio:** Subir o repositório na nuvem com garantia de implantação contínua (CI/CD) e total segurança das credenciais (Supabase API Keys).
- **A Vitória:**
  - O projeto foi versionado no GitHub protegendo segredos via `.env.local` e `.gitignore`.
  - Integrado diretamente à plataforma **Vercel** para deploy automático via importação do repositório, garantindo compilação livre de erros para as rotas Next.js (App Router) e execução fluida do SSR (Server-Side Rendering).

---

## 🏆 Resumo das Melhores Decisões "Out-of-the-Box" da IA e do Usuário
1. **O Sininho em vez de Push Notification:** Salvou a complexidade do projeto, manteve o orçamento em $0 e resolveu 100% da necessidade de urgência usando WebSockets.
2. **CTEs para Agrupar Notificações:** Impediu que o Cron Job irritasse os usuários com múltiplas mensagens de aviso iguais na mesma manhã.
3. **OpenStreetMap + OSRM:** Burlou os altos custos do Google Maps, garantindo roteamento de rua (linha azul) de grau enterprise gratuitamente.
4. **Substituição de Triggers por Server Actions:** Elevou o código para TypeScript puro, permitindo uso seguro do `criarClienteSupabaseAdmin()` para furar o RLS de maneira intencional nas mensagens e cancelamentos.
5. **A Máquina de Status:** A separação milimétrica entre intenção (`RESERVADA`/`CONFIRMADA`) e a realidade física (`checkins_auditoria` / `ANDAMENTO`), provando o valor da auditoria contra furos na malha logística.

*Fim da saga. Este arquivo guarda o DNA completo da engenharia e da parceria firmada nas sessões de chat.*
