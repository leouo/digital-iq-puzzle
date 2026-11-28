# Regras do jogo

> **Fonte de verdade para:** regras, peças, tabuleiro, desafios e interações do jogador.
> **Atualize quando:** mudar qualquer coisa em `src/core/` que altere o comportamento do jogo, ou gestos/controles em `src/ui/`.

> Rascunho: as regras definitivas serão especificadas antes de implementar a lógica.

## Conceito

- Um tabuleiro em grade, inicialmente 5 × 11.
- Um conjunto de peças originais formadas por células conectadas (poliominós).
- Cada desafio começa com algumas peças já posicionadas, e o jogador encaixa as restantes
  até preencher todo o tabuleiro.
- As peças podem ser movidas, giradas e espelhadas.

## A definir

- [ ] Conjunto de peças (formas e cores)
- [ ] Formato e dificuldade dos desafios
- [ ] Geração e validação de desafios (solver)
- [ ] Interações: arrastar, girar, espelhar
- [ ] Progresso, dicas e pontuação
