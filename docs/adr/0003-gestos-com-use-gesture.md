# ADR 0003: Giro com dois dedos usando @use-gesture/vanilla

- **Status:** aceito (protótipo em validação no iPhone)
- **Data:** 2026-11-29

## Contexto

Uma primeira versão do giro com dois dedos, feita à mão com Pointer Events, foi removida: no
iPhone a peça pulava, tremia e às vezes voltava para a origem. O rastreamento manual dos dedos
(qual dedo é qual, ponto médio, ângulo, cancelamentos do navegador) concentrava os bugs, e a
emulação de toque do Chrome não reproduzia o comportamento do Safari do iOS.

## Decisão

- Usar **`@use-gesture/vanilla`** (sem framework, pequena) só para reconhecer o gesto de dois dedos
  (`PinchGesture`). O arrasto de um dedo continua no código próprio do `GameArea`, que já funciona.
- O reconhecedor usa **eventos de toque** (`pointer: { touch: true }`) e observa a página inteira
  (`document.body`), porque o segundo dedo pode cair em qualquer lugar.
- Comportamento: com um dedo na peça (em arrasto ou parada, que então é levantada no lugar), a
  peça gira junto com os dedos (ângulo contínuo) e, ao terminar o giro, assenta no ângulo reto
  mais próximo (`twistTurns`, `turnGrab`).
- Painel de diagnóstico (`?debug` na URL) para ver no aparelho os toques, ponteiros, eventos de
  gesto do Safari e o ângulo calculado.

Alternativas descartadas: interact.js (pesada, com sistemas de encaixe próprios), Hammer.js
(abandonada desde 2016) e ZingTouch (parada desde 2022).

## Consequências

- Uma dependência de runtime a mais (~10 KB no build). A última versão é de 2024: estável, mas sem
  atualizações frequentes.
- Encaixe, prévia, conversão de coordenadas e regras continuam no código do projeto.
- Peça girada durante o arrasto e solta fora do tabuleiro volta para a coluna na orientação
  anterior (limitação do protótipo).
