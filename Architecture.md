# 🏛️ Architecture Decision Records (ADRs)

Histórico evolutivo das decisões arquiteturais do projeto GTEP.

---

### ADR-007: Hosting e CI/CD (Vercel)
*   **Data:** 2026-07-29
*   **Status:** Aceito
*   **Contexto:** O projeto precisa de uma infraestrutura confiável e escalável para hospedagem do Next.js (App Router), incluindo funções Serverless e Edge.
*   **Decisão:** Utilizar a plataforma **Vercel** acoplada ao repositório GitHub para integração e entrega contínua (CI/CD).
*   **Consequência:**
    - *Positivo:* Deploy automático a cada push no repositório, configuração zero para rotas dinâmicas do Next.js e escalonamento instantâneo.
    - *Negativo:* Vendor lock-in com características específicas da plataforma (embora mitigável pelo uso nativo do Next.js).

---

### ADR-006: Geocoding Reverso (Nominatim / OpenStreetMap)
*   **Data:** 2026-07-25
*   **Status:** Aceito
*   **Contexto:** O Administrador precisa cadastrar Pontos de Embarque informando apenas coordenadas (Lat/Lng) e o sistema deve exibir o endereço legível automaticamente.
*   **Decisão:** Usar a API gratuita **Nominatim** (OpenStreetMap) para geocoding reverso, acessada via um proxy local (`src/proxy.ts`) para contornar restrições de CORS.
*   **Consequência:**
    - *Positivo:* Custo zero e sem limites de API Key. O Google Geocoding API cobra por requisição.
    - *Negativo:* Nominatim tem rate-limit público (1 req/s). Aceitável, pois o cadastro de pontos é uma operação rara do Admin.

---

### ADR-005: Rotas de Rua Reais (OSRM — Open Source Routing Machine)
*   **Data:** 2026-07-25
*   **Status:** Aceito
*   **Contexto:** O mapa do passageiro exibe o trajeto do veículo até o ponto de embarque. A rota precisa seguir as ruas reais (e não uma linha reta entre dois pontos).
*   **Decisão:** Usar o servidor público do **OSRM** (`router.project-osrm.org`) para obter a polyline (geometria real das vias) e desenhá-la no Leaflet.
*   **Consequência:**
    - *Positivo:* Custo zero. O Google Directions API cobra por cada rota calculada.
    - *Negativo:* Servidor público do OSRM pode ter instabilidade. Para produção, considerar instanciar OSRM próprio via Docker.

---

### ADR-004: Mapas Interativos (Leaflet vs Google Maps)
*   **Data:** 2026-07-25
*   **Status:** Aceito
*   **Contexto:** O passageiro (Professor) precisa visualizar os locais de embarque em um mapa e selecioná-los para realizar uma reserva ad-hoc.
*   **Decisão:** Utilização da biblioteca de código aberto **Leaflet** com as integrações React (`react-leaflet`), alimentada por tiles do OpenStreetMap.
*   **Consequência:**
    - *Positivo:* Custo zero. O Google Maps exige cartão de crédito e tem cota limitada.
    - *Negativo:* Design do mapa menos premium, mas atende ao caso acadêmico.

---

### ADR-003: Autenticação por Cadastro Direto (Admin cria a conta)
*   **Data:** 2026-07-19
*   **Status:** Aceito (Evoluído)
*   **Contexto:** Para segurança absoluta, apenas o Administrador pode criar contas de acesso. O sistema **não** possui tela de auto-cadastro pública.
*   **Decisão:** O Admin cria o usuário via `criarUsuario()` que registra no Supabase Auth e insere na tabela `public.usuarios` em sequência. A sessão do Admin não é afetada (usa um cliente stateless separado).
*   **Consequência:** Controle total sobre quem acessa o sistema. Nenhum cadastro fantasma.

---

### ADR-002: Escolha de Stack (Next.js PWA + Supabase)
*   **Data:** 2026-07-19
*   **Status:** Aceito
*   **Contexto:** Sistema requer uso mobile e web, rastreamento em tempo real (ETA), baixa latência e garantia transacional para assentos.
*   **Decisão:** **Next.js como PWA** (instala no celular sem loja), backend via **Supabase** (PostgreSQL + Realtime + Auth), lógica pesada via **Server Actions** em TypeScript.
*   **Consequência:**
    - *Positivo:* Codebase único. Supabase acelera infra com WebSockets quase gratuitos.
    - *Negativo:* PWA requer atenção à fluidez mobile. Latência limitada pelo Serverless.

---

### ADR-001: CSS Modules (Vanilla) vs Tailwind
*   **Data:** 2026-07-19
*   **Status:** Aceito
*   **Contexto:** Design premium com flexibilidade máxima e sem conflitos globais.
*   **Decisão:** Usar `CSS Modules` nativos do Next.js.
*   **Consequência:** Estilos escopados por componente, micro-animações avançadas com código limpo.

---

### ADR-000: Inicialização do Boilerplate Mestre
*   **Data:** 2026-07-19
*   **Status:** Aceito
*   **Contexto:** Padronizar projetos futuros com economia de tokens e alta governança.
*   **Decisão:** Repositório "Modelo" com separação de contexto (`AGENTS.md`, `.INSTRUCTIONS.md`) e restrições (`.geminiignore`).
*   **Consequência:** Qualquer clone já nasce seguro e escalável.
