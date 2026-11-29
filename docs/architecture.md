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

| Módulo                          | Conteúdo                                                                         |
| ------------------------------- | -------------------------------------------------------------------------------- |
| `core/board.ts`                 | Dimensões e seções do tabuleiro                                                  |
| `core/pieces.ts`                | Formas das peças, orientações (girar/espelhar), comparação de formas             |
| `core/layout.ts`                | Peças posicionadas (`Placement`) e layouts em texto                              |
| `core/solver.ts`                | Solver de encaixe exato e lista de posições possíveis de cada peça               |
| `core/random.ts`                | Gerador com semente, embaralhamento e início aleatório (`randomStart`)           |
| `core/game.ts`                  | Estado da partida e ações (colocar, mover, devolver, girar, espelhar, conclusão) |
| `core/history.ts`               | Formato de uma partida concluída e formatação de tempo                           |
| `core/changelog.ts`             | Leitura do `CHANGELOG.md` para a tela de novidades                               |
| `ui/Board.tsx`, `ui/palette.ts` | Tabuleiro em SVG (com prévia de encaixe) e cores das peças                       |
| `ui/PieceShape.tsx`             | Desenho de uma peça e gradientes compartilhados (`SharedDefs`)                   |
| `ui/geometry.ts`                | Medidas do tabuleiro e das peças (unidades do SVG)                               |
| `ui/GameArea.tsx`               | Coluna de peças + tabuleiro, com arrastar e soltar (Pointer Events)              |
| `ui/Tray.tsx`                   | Coluna de peças: distribuição fixa em 2 colunas e lugares reservados             |
| `ui/CompletionCard.tsx`         | Aviso de tabuleiro completo                                                      |
| `ui/Controls.tsx`               | Coluna de botões: ações gerais e, por último, girar/espelhar a peça selecionada  |
| `ui/Modal.tsx`                  | Tela modal em tela cheia (base de configurações, histórico e futuras telas)      |
| `ui/SettingsPanel.tsx`          | Peça do aleatório, tema e novidades                                              |
| `ui/HistoryPanel.tsx`           | Lista de partidas concluídas, cada uma com a miniatura do tabuleiro e os dados   |
| `ui/svgFrame.ts`                | Conversão tela ↔ coordenadas do SVG, considerando giros CSS (celular em pé)      |
| `app/App.tsx`                   | Estado da tela: partida, peça selecionada, tela aberta, gravação no histórico    |
| `app/storage.ts`                | Único acesso ao `localStorage`, com versão e leitura tolerante                   |
| `app/settings.ts`               | Configurações persistidas e aplicação do tema                                    |
| `app/history.ts`                | Histórico de partidas persistido                                                 |
| `app/blockBrowserGestures.ts`   | Bloqueio de gestos do navegador                                                  |

## Layout da tela

- Da esquerda para a direita: coluna de peças, tabuleiro e coluna de controles, centralizados.
- Tamanhos em `.app` (`styles.css`):
  - `--avail-w`/`--avail-h`: espaço livre, sem margens e áreas seguras.
  - `--tray-cell`: uma célula das peças da coluna. A coluna mais alta (`--tray-height-cells`,
    calculada em `ui/Tray.tsx` e passada pelo `GameArea`) cabe na altura livre, com folga.
  - `--tray-w`: largura fixa da coluna de peças (2 colunas de 3 células).
  - `--board-w`: o tabuleiro ocupa o que sobra da largura, limitado pela altura livre.
  - `--cell-px`: uma célula do tabuleiro em px.
- A distribuição das peças nas 2 colunas (`TRAY_COLUMNS`) é calculada uma vez para o conjunto
  completo, com as peças em pé, equilibrando a altura. Cada lugar (`.tray__slot`) tem tamanho fixo:
  largura da coluna (3 células) e altura da peça em pé. Girar uma peça na coluna ou colocá-la no
  tabuleiro não muda o lugar, então nada muda de posição nem de tamanho durante a partida.
- Em celular deitado, margens e botões ficam menores.
- Configurações, histórico e qualquer tela nova abrem num **modal em tela cheia** (`ui/Modal.tsx`):
  cabeçalho com título e botão ×, conteúdo rolável com largura máxima de 40rem, centralizado.
  Fecha com × ou Esc, e o foco volta para o botão que abriu.
- Enquanto um modal está aberto, o `<main>` do jogo recebe `inert`: nada por trás dele recebe foco
  ou é lido por leitores de tela. Novas telas devem seguir o mesmo padrão: um valor a mais em
  `OpenScreen` (`App.tsx`) renderizado dentro de `<Modal>`.

## Arrastar e soltar

- `ui/GameArea.tsx` usa Pointer Events (mouse e toque com o mesmo código). O `pointerdown` numa peça
  registra o ponto pego; os `pointermove`/`pointerup` seguintes são ouvidos na `window`, para o
  arrasto continuar mesmo fora do elemento.
- Até andar 6 px, o gesto é um toque (gira). Depois, vira arrasto: a peça original some e uma
  cópia (`.floating-piece`, `position: fixed`) segue o ponteiro. No toque, ela fica 1 célula acima
  do dedo.
- A cópia é desenhada a `DRAG_SCALE` (82%) do tamanho do tabuleiro, reduzida em volta do ponto pego:
  o dedo continua sobre o mesmo ponto da peça. O destino usa o tamanho **real** (px → células do
  tabuleiro pelo `getBoundingClientRect()` do SVG → `nearestPose()`), e `canPlace()` decide se a
  prévia é válida. A prévia nos buracos mostra exatamente onde ela vai cair.
- O destino é calculado pelo **centro** da peça desenhada: a peça em tamanho real com o mesmo
  centro é arredondada para a grade. Se a posição arredondada não couber, `dropTarget()` tenta as
  posições vizinhas (arredondando para cima/baixo em cada eixo) e usa a válida mais próxima.
- **Toque longo:** numa peça do tabuleiro, parada, um timer de `LONG_PRESS_MS` (450 ms) chama
  `onRemove` (volta para a coluna). Mover além de 6 px (arrasto) desarma o timer. Enquanto armado,
  a peça recebe `.piece--pressing` (afunda aos poucos, com um pequeno atraso para toques e arrastos
  normais não a fazerem "piscar"). O ponteiro fica marcado como consumido, para o `pointerup`
  seguinte não virar toque.
- Regras do jogo ficam em `core/game.ts`; a UI só mede a tela e chama as ações.
- Os gradientes das bolas e dos buracos são definidos uma vez (`SharedDefs`, fora do `<main>`) e
  usados por todos os SVGs: tabuleiro, coluna de peças, peça arrastada e miniatura do histórico.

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
- A posição sorteada sempre tem ao menos uma solução e vira a peça fixa da partida
  (`newGame(start)`). O solver também servirá para dicas.

## Changelog no app

O `CHANGELOG.md` é importado como texto (`?raw`) em `App.tsx`, lido por `parseChangelog()` e
exibido em Configurações → Novidades, com a versão mais recente em destaque.
As regras de escrita estão no `AGENTS.md`, seção "Changelog e versões".

## PWA

- O `vite-plugin-pwa` gera o manifest e o service worker (configuração em `vite.config.ts`).
- Orientação: o jogo funciona deitado e em pé (o manifest declara `orientation: 'any'`).
  - Deitado: coluna de peças, tabuleiro e controles lado a lado (seção **Layout da tela**).
  - Em pé (`orientation: portrait` + `pointer: coarse`): a mesma área do jogo (`.play`) é girada 90°
    no sentido horário dentro de `.play-frame`, que reserva o espaço com largura e altura trocadas.
    A coluna de peças fica em cima, o tabuleiro em pé ocupando a altura, e os controles numa linha
    embaixo. As variáveis `--avail-w`/`--avail-h` trocam de eixo, então as contas de tamanho são
    as mesmas.
  - O arrasto funciona nas duas orientações porque o `GameArea` converte coordenadas com
    `svgFrame()` (matriz `getScreenCTM()`, que inclui o giro CSS), e a peça arrastada é desenhada
    girada como o tabuleiro. Ela fica fora de `.play`: dentro de um elemento girado,
    `position: fixed` passaria a ser relativo a ele.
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
