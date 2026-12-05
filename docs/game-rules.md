# Regras do jogo

> **Fonte de verdade para:** regras, peças, tabuleiro, desafios, interações do jogador e visual de referência.
> **Atualize quando:** mudar qualquer coisa em `src/core/` que altere o comportamento do jogo, cores ou visual em `src/ui/palette.ts` / `src/ui/Board.tsx`, ou gestos/controles em `src/ui/`.

> Tabuleiro, peças, controles e interações estão definidos. Desafios com dificuldade e dicas ainda serão especificados.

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

- Dá para jogar com o celular deitado ou em pé.
  - Deitado: o tabuleiro ocupa o maior tamanho que cabe, com a coluna de peças à esquerda e a coluna
    de controles à direita (sem título visível).
  - Em pé: tudo gira 90°. As peças ficam numa faixa em cima, o tabuleiro em pé no meio e os controles
    numa linha embaixo. As peças aparecem giradas como o tabuleiro, então encaixam igual.
- As peças fora do tabuleiro ficam na **coluna de peças**, à esquerda do tabuleiro: em miniatura,
  em pé, divididas em 2 colunas.
  - Cada peça tem um lugar fixo na coluna. Quando vai para o tabuleiro, o lugar dela fica vazio, e as
    outras não mudam de posição; se voltar, ela reaparece no mesmo lugar.
  - Cada lugar tem tamanho fixo (o da peça em pé): girar uma peça na coluna não move as outras.
    A peça girada fica centralizada no lugar dela e, se ficar mais larga que a coluna, aparece
    reduzida para caber.
  - A largura da coluna não muda durante a partida, então o tabuleiro também não muda de tamanho.

### Mover peças

| Gesto                                    | Efeito                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Arrastar da coluna para o tabuleiro      | A peça cresce para um pouco menos (82%) que o tamanho no tabuleiro e segue o dedo, flutuando um pouco acima dele. Menor, ela deixa ver os buracos em volta; ao soltar, encaixa no tamanho real.                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Durante o arrasto                        | Os buracos onde ela cairia acendem: claros se cabe, vermelhos se não cabe.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Soltar onde cabe                         | A peça encaixa na posição mais próxima da grade (com vibração, veja **Resposta tátil**). Se essa posição não couber por pouco, ela encaixa na posição vizinha que couber.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Soltar onde não cabe, sobre o tabuleiro  | Nada muda: a peça volta para onde estava.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Arrastar uma peça do tabuleiro           | Move a peça; soltar fora do tabuleiro a devolve para a coluna de peças.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Segurar uma peça encaixada (toque longo) | Depois de ~0,45 s parada, a peça afunda; ao **soltar** o dedo, ela volta para a coluna de peças. Só vale para peça encaixada e parada: se o dedo se mover (arrasto) ou um segundo dedo tocar (giro), o toque longo é cancelado. Não vale para a peça fixa.                                                                                                                                                                                                                                                                                                                                                                                                   |
| Dois dedos                               | Com um dedo na peça (sendo arrastada ou parada, no tabuleiro ou na coluna), torcer com um segundo dedo, em qualquer lugar da tela, gira a peça junto com os dedos. Uma peça parada é levantada no lugar, sem subir acima do dedo. Ao terminar o giro, ela assenta no ângulo reto mais próximo e, ao soltar, encaixa onde estiver. Durante o giro, os buracos acendem mostrando onde a peça cairia se fosse solta naquele instante (já no ângulo reto mais próximo), e o toque longo não dispara. Os dedos podem sair em qualquer ordem: se o dedo que segura a peça sair primeiro, o outro assume a peça, que só encaixa quando nenhum dedo estiver na tela. |
| Tocar numa peça (sem arrastar)           | Seleciona e gira 90° no sentido horário. No tabuleiro, se não houver espaço, ela "treme".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Botões Girar / Espelhar                  | Giram ou espelham a peça selecionada (a última tocada ou movida).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

- A peça selecionada tem um contorno claro, fino e discreto. Girar no tabuleiro mantém o centro da
  peça e, se não couber, tenta posições vizinhas.
- Devolver uma peça para a coluna (soltando fora do tabuleiro ou com toque longo) não conta movimento.
- A **peça inicial** (do botão aleatório) fica fixa: não move, não gira e não espelha. Ela tem um pino
  discreto no centro de cada bola e "treme" ao ser tocada.
- O toque sem arrastar não usa duplo toque, para o giro ser instantâneo.

### Movimentos, tempo e conclusão

- **Movimento:** soltar uma peça numa posição nova do tabuleiro, ou girar/espelhar uma peça que já
  está nele. Girar na coluna de peças e devolver para ela não contam.
- **Tempo:** começa no primeiro movimento da partida.
- Quando as 12 peças estão no tabuleiro, a partida termina: aparece "Tabuleiro completo!" com o tempo
  e os movimentos (sem cobrir o tabuleiro: embaixo com o celular deitado, em cima com ele em pé), e o resultado vai para o histórico.
  As peças não podem mais ser movidas até começar outra partida.

### Controles (de cima para baixo)

| Botão          | O que faz                                                                                |
| -------------- | ---------------------------------------------------------------------------------------- |
| Esvaziar       | Nova partida livre: todas as peças voltam para a coluna, inclusive a fixa.               |
| Peça aleatória | Nova partida: tudo volta para a coluna e uma peça fixa é colocada numa posição sorteada. |
| Histórico      | Abre a lista de tabuleiros concluídos.                                                   |
| Configurações  | Abre as configurações e as novidades da versão.                                          |
| Girar peça     | Gira 90° a peça selecionada. Desabilitado sem seleção ou com a peça fixa selecionada.    |
| Espelhar peça  | Espelha a peça selecionada. Mesmas condições do botão Girar.                             |

Girar e espelhar ficam por último, separados por um traço e com as cores invertidas (fundo claro no
tema escuro e vice-versa), por serem os controles usados o tempo todo. Os ícones mostram uma peça em L
fazendo o movimento.

### Como jogar

- Tutorial em 7 passos, cada um com uma ilustração animada do gesto (`ui/Onboarding.tsx`):
  1. objetivo (tabuleiro completo);
  2. girar a peça na coluna com toques e depois arrastar para o tabuleiro;
  3. tocar para girar no tabuleiro;
  4. girar com dois dedos;
  5. espelhar (botões Espelhar e Girar);
  6. devolver para a coluna (toque longo ou arrastar para fora);
  7. modo peça aleatória, apresentado como outro jeito de começar a partida.
- Abre sozinho na primeira vez que o jogo é aberto. Fechar de qualquer jeito (×, Esc ou "Jogar")
  conta como visto, e isso fica salvo no aparelho. Se o iOS apagar os dados, ele aparece de novo.
- Quando o tutorial ganhar algo importante (ex.: um gesto novo), incremente `ONBOARDING_REVISION`
  (`app/onboarding.ts`): quem já tinha visto a revisão anterior vê o tutorial de novo.
- Para rever: item **Como jogar** no topo de Configurações. Não há botão nos controles, para eles
  continuarem grandes.
- Troca de passo pelos botões Voltar/Próximo, pelas setas do teclado ou deslizando o dedo para os
  lados em qualquer ponto do passo: o conteúdo acompanha o dedo e troca ao soltar depois de 50 px
  (ou num deslize rápido). No primeiro e no último passo, ele resiste e volta ao lugar. Movimento
  mais vertical que horizontal é rolagem e não troca de passo.
- Com movimento reduzido no aparelho, as ilustrações ficam paradas.
- Ao mudar um gesto ou botão, atualize também o passo correspondente do tutorial.

### Peça aleatória

- A peça usada é a escolhida em Configurações: uma específica ou "qualquer peça" (sorteada).
  O padrão é a **laranja**.
- A posição sorteada **sempre** permite completar o tabuleiro com as peças restantes (verificado
  pelo solver).

### Resposta tátil

Vibração curta (`app/haptics.ts`, biblioteca `web-haptics`), em iOS 18+ e Android:

| Momento                                                           | Pulso |
| ----------------------------------------------------------------- | ----- |
| Tocar em qualquer botão ou opção (jogo, histórico, configurações) | 20 ms |
| Peça encaixada no tabuleiro                                       | 40 ms |
| Peça devolvida para a coluna                                      | 20 ms |
| Durante o arrasto ou giro, a peça passa a caber numa posição nova | 15 ms |

- Cada vibração é um pulso contínuo com intensidade máxima. Os presets da biblioteca com
  intensidade menor não vibram no Android (viram pulsos de 2 a 6 ms, curtos demais para o motor).
- No iOS, cada pulso vira um "clique" tátil do sistema. Exige iOS 18 ou mais novo e "Tato do
  Sistema" ligado em Ajustes → Sons e Tato.
- Com `?debug` na URL, o painel de diagnóstico mostra cada vibração pedida.
- A prévia vibra uma vez por posição: mexer o dedo sem mudar a posição não repete.
- Desligada em Configurações, nada vibra. Ao religar, o próprio toque vibra como confirmação.

### Configurações

- **Como jogar:** reabre o tutorial.
- **Peça do botão aleatório:** qualquer peça ou uma das 12 (padrão: laranja).
- **Resposta tátil:** Ligada (padrão) ou Desligada.
- **Tema:** Automático (segue o aparelho), Claro ou Escuro. O tabuleiro é sempre preto.
- **Novidades:** versão atual e histórico de versões (`CHANGELOG.md`).
- As configurações ficam salvas no aparelho.

### Histórico

- Lista as partidas concluídas, da mais recente para a mais antiga: data, tempo e movimentos.
- Cada partida da lista já mostra o tabuleiro resolvido em miniatura, a data, o tempo e os
  movimentos. Não há tela de detalhe.
- Cada tabuleiro completo é gravado automaticamente, com `completedAt`, `durationMs`, `moves` e o
  layout final (`core/history.ts`).

## A definir

- [ ] Formato e dificuldade dos desafios
- [ ] Mostrar tempo e movimentos durante a partida
- [ ] Interação por teclado (acessibilidade)
- [ ] Progresso, dicas e pontuação
