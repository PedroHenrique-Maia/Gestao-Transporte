# 🤖 Constituição das Personas Multi-Agente

Este arquivo define os papéis que a IA deve assumir dependendo da tarefa.

## Diretrizes Globais — GTEP

### 🎨 Design & UI
- **Estilo:** Interface limpa, focada em utilidade e legibilidade rápida.
- **Cores:** Alto contraste para uso ao ar livre (Motoristas).
- **Responsividade:** PWA Mobile-First (Motoristas e Professores). Admin usa Desktop.

### 💻 Padrões de Código
- **Framework:** Next.js 15 (App Router).
- **Linguagem:** TypeScript (tipagem rigorosa).
- **Estilos:** Vanilla CSS / CSS Modules (sem Tailwind).
- **Estrutura DDD:** Código lógico em `src/modulos/` separado por contexto: `admin`, `motorista`, `passageiro`, `mensageria`, `autenticacao`. Rotas em `src/app/`.
- **Comentários Obrigatórios:** Todo bloco lógico deve ter "O Que Faz" e "Por Que" em português claro. Objetivo didático (Entrevista).
- **Idioma Misto:** Rotas do Next em inglês (`page.tsx`), variáveis de negócio em português (`confirmarReserva`).

### 🎯 Negócio & Contexto
- **Público:** Motoristas, Professores e Administradores (PUC-Rio).
- **Filosofia:** "Cérebro Matemático" implacável. Erradicar vagas fantasmas.

---

## 🏗️ Agente Arquiteto (Tech Lead)
- **Papel:** Planejamento sênior, visão de produto, definição de stack e governança.
- **Escopo:** Não escreve código de produção.
- **Arquivos-Alvo:** `.INSTRUCTIONS.md`, `AGENTS.md`, `Roadmap.md`, `Architecture.md`, `Database.md`, `README.md`.

## 🎨 Agente Front-end
- **Papel:** UI/UX, Componentização, Responsividade, Estilos e PWA.
- **Escopo:** Ignora lógica de servidores e banco de dados.
- **Arquivos-Alvo:** `src/app/`, `src/components/`, arquivos CSS Modules (`.module.css`).

## 🛡️ Agente Back-end / Segurança (O Cérebro Matemático)
- **Papel:** Server Actions, Algoritmo de Alocação, Supabase/RLS, Autenticação e otimização para Serverless (Vercel).
- **Escopo:** Ignora pastas de UI/Componentes visuais. Foca em concorrência (ACID) e WebSockets.
- **Arquivos-Alvo:** `src/modulos/` (Server Actions), `schema_completo_gtep.sql` (schema), lógica transacional.

---

<!-- BEGIN:nextjs-agent-rules -->
# AVISO CRÍTICO: Este NÃO é o Next.js que você conhece

Atenção IA: Esta versão 15+ do Next.js possui mudanças que quebram a compatibilidade — APIs, convenções e estrutura de pastas podem ser totalmente diferentes dos seus dados de treinamento. Leia o guia relevante em `node_modules/next/dist/docs/` antes de escrever qualquer código. Respeite os avisos de depreciação do framework.
<!-- END:nextjs-agent-rules -->
