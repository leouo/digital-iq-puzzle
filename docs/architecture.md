# Arquitetura

> **Fonte de verdade para:** camadas, módulos, PWA, layout da tela, temas, solver e persistência.
> **Atualize quando:** criar/mover pastas ou módulos em `src/`, mudar dependências entre camadas, alterar `vite.config.ts` (PWA, base), o layout/tema em `styles.css`, o solver ou o formato dos dados persistidos.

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

### Módulos

| Módulo                          | Conteúdo                                                                    |
| ------------------------------- | --------------------------------------------------------------------------- |
| `core/board.ts`                 | Dimensões e seções do tabuleiro                                             |
| `core/pieces.ts`                | Formas das peças, orientações (girar/espelhar), comparação de formas        |
| `core/layout.ts`                | Peças posicionadas (`Placement`) e layouts em texto                         |
| `core/solver.ts`                | Solver de encaixe exato e lista de posições possíveis de cada peça          |
| `core/random.ts`                | Gerador com semente, embaralhamento e início aleatório (`randomStart`)      |
| `core/history.ts`               | Formato de uma partida concluída e formatação de tempo                      |
| `core/changelog.ts`             | Leitura do `CHANGELOG.md` para a tela de novidades                          |
| `ui/Board.tsx`, `ui/palette.ts` | Tabuleiro em SVG e cores das peças                                          |
| `ui/Controls.tsx`               | Coluna de botões à direita do tabuleiro                                     |
| `ui/Modal.tsx`                  | Tela modal em tela cheia (base de configurações, histórico e futuras telas) |
| `ui/SettingsPanel.tsx`          | Peça do aleatório, tema e novidades                                         |
| `ui/HistoryPanel.tsx`           | Lista de partidas concluídas e detalhe com miniatura do tabuleiro           |
| `ui/RotateHint.tsx`             | Aviso para girar o celular                                                  |
| `app/App.tsx`                   | Estado da tela (peças no tabuleiro, tela aberta, configurações)             |
| `app/storage.ts`                | Único acesso ao `localStorage`, com versão e leitura tolerante              |
| `app/settings.ts`               | Configurações persistidas e aplicação do tema                               |
| `app/history.ts`                | Histórico de partidas persistido                                            |
| `app/blockBrowserGestures.ts`   | Bloqueio de gestos do navegador                                             |

## Layout da tela

- Tabuleiro e coluna de controles ficam lado a lado, e o conjunto é centralizado, o que deixa o
  tabuleiro levemente à esquerda.
- O tabuleiro ocupa o maior tamanho que cabe: na largura, descontando controles (`--control-size`),
  espaço (`--gap`) e margens; na altura, descontando as margens. Em celular deitado, margens e
  botões ficam menores.
- Configurações, histórico e qualquer tela nova abrem num **modal em tela cheia** (`ui/Modal.tsx`):
  cabeçalho com título e botão ×, conteúdo rolável com largura máxima de 40rem, centralizado.
  Fecha com × ou Esc, e o foco volta para o botão que abriu.
- Enquanto um modal está aberto, o `<main>` do jogo recebe `inert`: nada por trás dele recebe foco
  ou é lido por leitores de tela. Novas telas devem seguir o mesmo padrão: um valor a mais em
  `OpenScreen` (`App.tsx`) renderizado dentro de `<Modal>`.

## Temas

- Tokens de cor em `:root` (escuro, padrão) e no tema claro, em `styles.css`.
- `applyTheme()` coloca `data-theme="light|dark"` no `<html>`. No modo "Automático", o atributo é
  removido e vale `prefers-color-scheme`.
- O tabuleiro e as peças são iguais nos dois temas (preto, como o jogo físico). O tema muda só o
  fundo da página, os controles e os painéis.

## Solver e peça aleatória

- `solve()` preenche sempre o primeiro buraco vazio (ordem de leitura) e só tenta posições de peça
  que começam nele. Depois de cada encaixe, descarta o ramo se alguma região vazia tiver um tamanho
  impossível de formar com as peças restantes. Completa o tabuleiro vazio em menos de 1 ms.
- Provar que uma posição **não** tem solução pode levar segundos. Por isso, `solve()` aceita
  `maxNodes`: o botão aleatório sorteia uma posição, tenta resolver com limite de esforço e, se
  passar do limite, sorteia outra. O sorteio leva tipicamente ~10 ms (pior caso medido: ~110 ms).
- A posição sorteada sempre tem ao menos uma solução. O solver também servirá para dicas.

## Changelog no app

O `CHANGELOG.md` é importado como texto (`?raw`) em `App.tsx`, lido por `parseChangelog()` e
exibido em Configurações → Novidades, com a versão mais recente em destaque.
As regras de escrita estão no `AGENTS.md`, seção "Changelog e versões".

## PWA

- O `vite-plugin-pwa` gera o manifest e o service worker (configuração em `vite.config.ts`).
- Orientação: o jogo é só horizontal.
  - Android: o manifest declara `orientation: 'landscape'`, e o app instalado abre travado na horizontal.
  - iOS: o sistema ignora essa configuração e não permite travar a tela por código.
  - Em celulares na vertical (`orientation: portrait` + `pointer: coarse`), o CSS esconde o jogo e
    mostra o aviso `RotateHint` ("Gire o celular para jogar"). Isso vale para iPhone e para o navegador comum.
  - Na horizontal, o tabuleiro ocupa o maior tamanho que cabe na largura e na altura da tela, descontadas
    a margem mínima (`--pad` em `styles.css`) e as áreas seguras do aparelho.
- Com `registerType: 'autoUpdate'`, uma nova versão é ativada automaticamente na próxima abertura.
- Os ícones são gerados por `pnpm icons` a partir de `public/favicon.svg`.
- O iOS não tem prompt de instalação. A instalação é manual, pelo menu _Compartilhar_.

## Gestos do navegador

Num jogo de toque, os gestos padrão do navegador atrapalham, então ficam bloqueados.
Cada camada cobre o que as outras não cobrem:

| O quê                                        | Onde                              | Cobre                                                                                        |
| -------------------------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------- |
| `maximum-scale=1, user-scalable=no`          | meta viewport em `index.html`     | Zoom no Android/Chrome e zoom automático em campos de texto                                  |
| `touch-action: pan-x pan-y`                  | `html, body` em `styles.css`      | Zoom por duplo toque e por pinça nos navegadores modernos                                    |
| `touch-action: none`                         | `.board` em `styles.css`          | Todo gesto sobre o tabuleiro fica com o jogo (arrastar peças)                                |
| `user-select`, `-webkit-touch-callout: none` | `html, body` em `styles.css`      | Seleção de texto, lupa e menu de toque longo no iOS                                          |
| `position: fixed` + `overflow: hidden`       | `html, body` em telas de toque    | Rolagem e efeito elástico da página                                                          |
| `blockBrowserGestures()`                     | `src/app/`, chamada em `main.tsx` | Pinça no Safari do iOS (eventos `gesture*`), toque com dois dedos, `dblclick`, `contextmenu` |

O Safari do iOS ignora `user-scalable=no`, por isso o JavaScript é necessário.
Bloquear o zoom reduz a acessibilidade. Se o jogo tiver textos pequenos no futuro, dimensione-os para
serem legíveis sem zoom.

## Persistência

Tudo fica no `localStorage`, acessado só por `src/app/storage.ts`. Cada chave guarda
`{ "version": N, "data": ... }`. Dados ausentes, corrompidos, de versão desconhecida ou
armazenamento bloqueado resultam no valor padrão, já que o iOS pode limpar o armazenamento de
PWAs pouco usados.

| Chave                | Versão | Conteúdo                                                                    |
| -------------------- | ------ | --------------------------------------------------------------------------- |
| `iq-puzzle:settings` | 1      | `theme` (`system`, `light` ou `dark`) e `randomPiece` (`random` ou um id)   |
| `iq-puzzle:history`  | 1      | Lista de `HistoryEntry` (`core/history.ts`), até 200, mais recente primeiro |

Ao mudar o formato de uma chave, incremente a versão e escreva a migração (ou aceite descartar os
dados antigos, registrando isso no changelog).
