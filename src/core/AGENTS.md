# src/core: regras locais

Lógica do jogo. Complementa o [`AGENTS.md`](../../AGENTS.md) da raiz.

## Regras

- TypeScript puro: nada de `preact`, `window`, `document`, `localStorage` ou imports de `ui/` e `app/`.
- Funções puras e dados imutáveis. Sem estado global nem efeitos colaterais.
- Cada módulo tem testes ao lado (`board.ts` → `board.test.ts`). Bug corrigido ganha um teste
  que o reproduz.
- Tipos públicos são o contrato com `ui/` e `app/`. Ao mudar um tipo exportado, revise quem o usa.

## Documentação deste código

- **`docs/game-rules.md`** descreve o que este código implementa. Ao mudar peças, tabuleiro,
  movimentos (girar/espelhar), desafios ou condição de vitória, atualize-o **no mesmo commit**.
- Comportamento que o jogador percebe também gera uma versão nova no `CHANGELOG.md`
  (veja **Changelog e versões** no `AGENTS.md` raiz).
- Algoritmos não óbvios (solver, gerador de desafios) recebem uma seção em `docs/architecture.md`
  ou um ADR, se envolverem escolha entre abordagens.
