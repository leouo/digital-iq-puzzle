# ADR 0006: Bateria Android completa só por acionamento manual

- **Status:** aceito
- **Data:** 2026-12-24

## Contexto

O ADR 0004 definiu que a bateria Android completa rodaria todos os dias, além do acionamento
manual. Quem mantém o projeto prefere decidir quando executá-la.

## Decisão

- Remover o agendamento do workflow `android-full.yml` e manter apenas o `workflow_dispatch`.
- As demais decisões do ADR 0004 continuam valendo, inclusive `pnpm check`, E2E web e smoke
  Android em PRs e pushes na `main`.

## Consequências

- Regressões cobertas só pela bateria completa (devolução fora do tabuleiro, toque longo e
  paisagem) aparecem apenas quando alguém a executa.
