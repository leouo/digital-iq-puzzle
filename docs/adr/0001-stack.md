# ADR 0001: Stack e estrutura inicial

- **Status:** aceito
- **Data:** 2026-11-28

## Contexto

O jogo precisa ser publicado como site estático no GitHub Pages, ser instalável como PWA no
iOS e no Android e funcionar offline. Vários agentes de IA (Codex, Claude e outros) vão trabalhar
no código, então a stack precisa ser popular, simples e verificável com um único comando.

## Decisão

- **Vite + TypeScript strict**: build estático rápido, com `base` configurável para o Pages.
- **Preact**: mesma API do React, bem conhecida pelos modelos, em cerca de 4 KB.
- **SVG** para o tabuleiro: girar e espelhar peças é simples, a imagem fica nítida em qualquer tela e a detecção de toque é nativa.
- **vite-plugin-pwa**: manifest e service worker via Workbox.
- **Vitest + Testing Library**: aproveitam a configuração do Vite.
- **Biome**: lint e formatação em uma única ferramenta.
- **pnpm**, com versão fixada em `packageManager`, e Node fixado em `.nvmrc`.
- **GitHub Actions**: CI em PRs e deploy no Pages via `actions/deploy-pages`.
- **`AGENTS.md`** como fonte única de instruções para agentes. Os arquivos de cada ferramenta só apontam para ele.

## Consequências

- `pnpm check` é o contrato de qualidade, para pessoas e agentes.
- A lógica do jogo fica isolada em `src/core/` e pode ser testada sem DOM.
- Se um dia for preciso trocar SVG por canvas/WebGL por desempenho, só a camada `ui` muda.
