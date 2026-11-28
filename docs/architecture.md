# Arquitetura

> **Fonte de verdade para:** camadas, organização de pastas, PWA e persistência.
> **Atualize quando:** criar/mover pastas em `src/`, mudar dependências entre camadas, alterar `vite.config.ts` (PWA, base) ou o formato dos dados persistidos.

## Visão geral

Aplicação 100% client-side. O Vite gera um site estático, servido pelo GitHub Pages
em `/digital-iq-puzzle/`. Um service worker (Workbox) pré-carrega todos os assets, então o jogo
funciona offline depois da primeira visita.

```
src/app  ──props──▶  src/ui
   │                   │
   └──────chama───────▶ src/core  (regras puras, sem DOM)
```

## Camadas

| Camada      | Responsabilidade                                                                                                           | Pode depender de                         |
| ----------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `src/core/` | Modelo do tabuleiro e das peças, rotação/espelhamento, validação de encaixe, detecção de vitória, solver/gerador de níveis | nada além de TypeScript                  |
| `src/ui/`   | Renderização em SVG, interação por toque/mouse                                                                             | `core` (tipos e funções puras), `preact` |
| `src/app/`  | Composição das telas, estado da partida, persistência local                                                                | `core`, `ui`, `preact`                   |

Com o `core` isolado, as regras são testadas sem navegador e a UI pode ser trocada sem mexer nelas.

## PWA

- O `vite-plugin-pwa` gera o manifest e o service worker (configuração em `vite.config.ts`).
- Com `registerType: 'autoUpdate'`, uma nova versão é ativada automaticamente na próxima abertura.
- Os ícones são gerados por `pnpm icons` a partir de `public/favicon.svg`.
- O iOS não tem prompt de instalação. A instalação é manual, pelo menu _Compartilhar_.

## Persistência

Será definida junto com a lógica do jogo. Diretriz: `localStorage` ou IndexedDB, com dados
versionados e tolerância à perda, já que o iOS pode limpar o armazenamento de PWAs pouco usados.
