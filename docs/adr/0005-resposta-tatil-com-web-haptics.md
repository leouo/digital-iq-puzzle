# ADR 0005: Resposta tátil com web-haptics

- **Status:** aceito (funciona no Android; no iOS ainda não vibra, ver Consequências)
- **Data:** 2026-12-05

## Contexto

Quem joga pediu vibração curta ao tocar nos botões, ao encaixar uma peça e quando a peça arrastada
passa a caber no tabuleiro (os buracos acendem em claro), em iOS e Android, com opção de desligar.
O jogo vibrava só no Android, chamando `navigator.vibrate` direto. O Safari do iOS não tem a API de
vibração, então no iPhone nada vibrava.

## Decisão

- Usar **`web-haptics`** (MIT, sem dependências, ~6 KB, API sem framework: `new WebHaptics()` e
  `trigger(preset)`). No Android ela usa `navigator.vibrate`. No iOS, onde não há essa API, ela
  clica num `<input type="checkbox" switch>` escondido, que o sistema faz vibrar (iOS 18 ou mais
  novo).
- Todo o acesso fica em `src/app/haptics.ts`: um tipo por momento do jogo (`tap`, `place`,
  `remove`, `preview`), cada um com um pulso contínuo próprio (15 a 40 ms, intensidade 1), e uma
  chave global ligada à configuração **Resposta tátil**.
- Não usamos os presets da biblioteca (`light`, `selection`, `medium`): no Android ela simula a
  intensidade ligando e desligando o motor em pulsos de 2 a 6 ms, e o celular não vibra. Testado
  num Android real: com os presets nada vibrava.
- Os botões vibram por um único ouvinte de `click` no documento (`installTapHaptics`), sem mexer
  em cada componente. Ele usa `click` porque o iOS só vibra dentro de um gesto do usuário.
- O `GameArea` avisa por `onPreviewFits` quando a prévia de encaixe passa a ser válida numa posição
  nova. A `ui` continua sem saber de vibração.

Alternativa descartada: continuar com `navigator.vibrate` à mão, que não funciona no iOS.

## Consequências

- Uma dependência de runtime a mais, pequena e sem dependências próprias. A versão está fixada
  (0.0.x).
- No iOS, a vibração da prévia acontece durante o movimento do dedo, fora de um evento de toque
  "ativador". O sistema pode ignorá-la; o toque nos botões e o encaixe (ao soltar o dedo) são os
  casos mais confiáveis.
- **Testado em 2026-12-05:** vibra no Chrome do Android. No iPhone (Safari e Chrome) nada vibrou,
  nem no site de demonstração da biblioteca, com o modo Não Perturbe desligado. Falta verificar se
  é limitação da biblioteca ou do iOS (procurar issues no repositório `lochie/web-haptics`).
- No iOS anterior ao 18, com "Tato do Sistema" desligado (Ajustes → Sons e Tato) e em navegadores
  de desktop, nada vibra, e o jogo segue normal.
- A biblioteca coloca um elemento escondido no `<body>`, fora do `<main>`, que não interfere no
  `inert` dos modais.
