# Regras do jogo

> **Fonte de verdade para:** regras, peças, tabuleiro, desafios, interações do jogador e visual de referência.
> **Atualize quando:** mudar qualquer coisa em `src/core/` que altere o comportamento do jogo, cores ou visual em `src/ui/palette.ts` / `src/ui/Board.tsx`, ou gestos/controles em `src/ui/`.

> Rascunho: tabuleiro, peças e controles estão definidos. Mover peças ainda será especificado.

## Conceito

- Um tabuleiro de 5 × 11 buracos (`src/core/board.ts`).
- 12 peças formadas por bolas conectadas (poliominós), que juntas somam exatamente 55 células.
- Cada desafio começa com algumas peças já posicionadas, e o jogador encaixa as restantes
  até preencher todo o tabuleiro.
- As peças podem ser movidas, giradas e espelhadas.

## Tabuleiro

- 5 linhas × 11 colunas, dividido em três seções: **3 colunas laterais | 5 centrais | 3 laterais**
  (`BOARD_SECTIONS`, `columnSection()`).
- O visual reproduz o jogo físico de referência: tabuleiro preto, buracos num preto mais claro.
  Os buracos laterais são brilhantes, e os 25 centrais ficam num painel destacado com acabamento fosco.
- Alinhamento: o espaçamento entre buracos é uniforme no tabuleiro todo, já que as peças atravessam as seções.
  A borda do painel central passa no meio do vão entre buracos, com folga igual nos quatro lados,
  e os cantos arredondados são concêntricos aos buracos dos cantos (constantes em `src/ui/Board.tsx`).

## Peças

Definidas em `src/core/pieces.ts`. Os ids correspondem às cores das peças físicas, e as cores
ficam em `src/ui/palette.ts`. A letra é usada nos layouts em texto (`src/core/layout.ts`).

| Letra | Id        | Cor          | Hex       | Células | Forma (orientação de referência) |
| ----- | --------- | ------------ | --------- | ------- | -------------------------------- |
| A     | `pink`    | rosa         | `#f3c3c6` | 4       | `###` / `#..`                    |
| B     | `lime`    | verde-limão  | `#6fdc2a` | 4       | `####`                           |
| C     | `magenta` | pink         | `#ec2f72` | 5       | `##.` / `###`                    |
| D     | `red`     | vermelha     | `#d40d14` | 5       | `##` / `.#` / `##`               |
| E     | `navy`    | azul-escura  | `#2a2199` | 5       | `.##` / `##.` / `#..`            |
| F     | `cream`   | branca       | `#f1ece2` | 5       | `.#.` / `###` / `.#.`            |
| G     | `sky`     | azul-clara   | `#3aa8ec` | 5       | `###.` / `..##`                  |
| H     | `green`   | verde-escura | `#04773f` | 5       | `.#..` / `####`                  |
| I     | `gray`    | cinza        | `#d2d2d4` | 5       | `..#` / `..#` / `###`            |
| J     | `yellow`  | amarela      | `#ffbe12` | 3       | `.#` / `##`                      |
| K     | `purple`  | roxa         | `#7a2bc0` | 5       | `#...` / `####`                  |
| L     | `orange`  | laranja      | `#ff4a12` | 4       | `##` / `##`                      |

As cores foram calibradas a partir de fotos do jogo físico. Na UI, cada bola tem um gradiente
(brilho → cor base → sombra), e bolas vizinhas da mesma peça são ligadas por um conector.

## Layouts em texto

Uma disposição de peças é escrita como 5 strings de 11 caracteres, usando as letras da tabela
e `.` para buraco vazio. `parseLayout()` valida dimensões, letras e se cada peça tem a forma correta.
Exemplo (uma solução completa, `EXAMPLE_SOLUTION`, usada em testes):

```
AAABBBBCCDD
AEEFGGGCCCD
EEFFFHGGIDD
EJKFHHHHILL
JJKKKKIIILL
```

## Interface

- Jogado sempre na horizontal. Com o celular em pé, aparece o aviso para girar o aparelho.
- O tabuleiro abre vazio e ocupa o maior tamanho que cabe, com uma coluna de controles à direita
  (sem título visível).

### Controles (de cima para baixo)

| Botão          | O que faz                                                                                      |
| -------------- | ---------------------------------------------------------------------------------------------- |
| Esvaziar       | Remove todas as peças do tabuleiro. Fica desabilitado com o tabuleiro vazio.                   |
| Peça aleatória | Começa uma partida: esvazia o tabuleiro e coloca uma peça numa posição e orientação sorteadas. |
| Histórico      | Abre a lista de tabuleiros concluídos.                                                         |
| Configurações  | Abre as configurações e as novidades da versão.                                                |

### Peça aleatória

- A peça usada é a escolhida em Configurações: uma específica ou "qualquer peça" (sorteada).
- A posição sorteada **sempre** permite completar o tabuleiro com as peças restantes (verificado
  pelo solver).

### Configurações

- **Peça do botão aleatório:** qualquer peça ou uma das 12.
- **Tema:** Automático (segue o aparelho), Claro ou Escuro. O tabuleiro é sempre preto.
- **Novidades:** versão atual e histórico de versões (`CHANGELOG.md`).
- As configurações ficam salvas no aparelho.

### Histórico

- Lista as partidas concluídas, da mais recente para a mais antiga: data, tempo e movimentos.
- Ao tocar numa, mostra o tabuleiro final em miniatura, a data, o tempo e os movimentos.
- Ainda não há registros: a conclusão de partidas será gravada quando for possível mover as peças.
  Cada registro guarda `completedAt`, `durationMs`, `moves` e o layout final (`core/history.ts`).

## A definir

- [ ] Formato e dificuldade dos desafios
- [ ] Contagem de tempo e movimentos durante a partida
- [ ] Interações: arrastar, girar, espelhar
- [ ] Área de peças fora do tabuleiro
- [ ] Progresso, dicas e pontuação
