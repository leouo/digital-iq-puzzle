# src/ui: regras locais

Componentes Preact de apresentação. Complementa o [`AGENTS.md`](../../AGENTS.md) da raiz.

## Regras

- Componentes recebem dados por props e emitem eventos. Regras de jogo ficam em `src/core/`.
- Renderização em SVG. Use `viewBox` e unidades relativas, sem tamanhos fixos em pixels.
- Mobile primeiro: alvos de toque de pelo menos 44×44 px, sem depender de hover, e sem zoom
  ou rolagem acidental durante o arrasto.
- Acessibilidade: `role`/`aria-label` em elementos interativos ou que representam conteúdo.
- Textos da interface em pt-BR.
- Testes com Testing Library (`*.test.tsx`), focados no que o usuário vê e faz.

## Documentação deste código

- Interações novas ou alteradas (gestos, botões, atalhos) → `docs/game-rules.md`, seção de interações.
- Componentes novos que mudam a organização das telas → `docs/architecture.md`.
- Mudanças visíveis → nova versão no `CHANGELOG.md` (veja **Changelog e versões** no `AGENTS.md` raiz).
