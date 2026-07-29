# 📋 ÍNDICE DE REPLICAÇÃO — SISTEMA GTEP

> **Para a IA:** Este projeto contém toda a documentação necessária para recriar o Sistema de Gestão de Transporte (GTEP) do zero. Leia os arquivos NA ORDEM abaixo — cada um constrói em cima do anterior.

---

## Ordem de Leitura

### 1️⃣ Entenda O QUE construir
| # | Arquivo | Descrição |
|---|---------|-----------|
| 1 | `requsitos_sistema_transporte_Final.txt` | Requisitos funcionais, não-funcionais e regras de negócio do cliente. É a verdade absoluta. |
| 2 | `.INSTRUCTIONS.md` | Constituição do projeto: regras de código, padrões DDD, regras de negócio, tabela de requisitos × módulos. |
| 3 | `AGENTS.md` | Padrões de código (CSS Modules, TypeScript, comentários didáticos) e diretrizes de UI por perfil. |

### 2️⃣ Entenda POR QUE cada decisão foi tomada
| # | Arquivo | Descrição |
|---|---------|-----------|
| 4 | `Architecture.md` | ADRs (Architecture Decision Records): por que Leaflet, OSRM, Nominatim, CSS Modules e Supabase. |
| 5 | `Historico_Desenvolvimento.md` | Cronologia das 10 fases, máquina de estados, decisões "out-of-the-box" e fluxos resolvidos. |

### 3️⃣ Entenda COMO o banco funciona
| # | Arquivo | Descrição |
|---|---------|-----------|
| 6 | `schema_completo_gtep.sql` | SQL executável: tabelas, ENUMs, RLS, políticas, cron job e função de expurgo. |
| 7 | `Database.md` | Documentação legível do schema: campos, tipos, descrições e regras RLS por tabela. |

### 4️⃣ Entenda COMO o código funciona (o arquivo mais importante)
| # | Arquivo | Descrição |
|---|---------|-----------|
| 8 | `Blueprint.md` | **LEIA COM ATENÇÃO.** Contém: package.json, pseudocódigo do algoritmo de alocação, middleware, todas as 22 Server Actions, diagramas de fluxo, integração WebSocket/GPS/Mapa, design system e errata do schema. |

### 5️⃣ Referência rápida
| # | Arquivo | Descrição |
|---|---------|-----------|
| 9 | `README.md` | Visão geral, stack, mapa de arquivos DDD e como rodar o projeto. |
| 10 | `Roadmap.md` | Histórico de entregas e backlog de melhorias futuras. |

---

## Stack para Replicação

- **Framework:** Next.js 15 (App Router) + TypeScript
- **Banco + Auth + Realtime:** Supabase (PostgreSQL + RLS + WebSockets)
- **Mapas:** Leaflet + react-leaflet + OpenStreetMap
- **Rotas no Mapa:** OSRM (router.project-osrm.org)
- **Geocoding:** Nominatim (OpenStreetMap)
- **Estilos:** Vanilla CSS / CSS Modules (sem Tailwind)
- **Ícones:** lucide-react
- **Validação:** Zod (apenas no login, restante pendente)

---

*Total: 10 arquivos (8 na raiz + 2 em Planejamento/). Fidelidade estimada: ~95%.*
