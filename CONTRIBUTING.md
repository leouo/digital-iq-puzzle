# Contribuindo

## Fluxo

1. Crie uma branch a partir da `main`: `feat/descricao`, `fix/descricao`, `chore/...`, `docs/...`.
2. Faça commits pequenos, em inglês, seguindo [Conventional Commits](https://www.conventionalcommits.org/):

   ```
   feat(core): add piece rotation
   fix(ui): prevent double tap zoom on board
   ```
3. Atualize a documentação afetada no mesmo commit (veja a tabela **Se você alterar... atualize...**
   no [`AGENTS.md`](AGENTS.md)) e termine a mensagem com o trailer `Docs-Impact:`:

   ```
   Docs-Impact: docs/game-rules.md, CHANGELOG.md
   Docs-Impact: none (internal refactor, no behavior change)
   ```
4. Rode `pnpm check` antes de abrir o PR.
5. Abra o PR para a `main` preenchendo o template. O CI precisa passar.
6. Faça merge com _squash_. O deploy é automático.

## Padrões

- Regras de arquitetura e convenções estão em [`AGENTS.md`](AGENTS.md) e valem para pessoas e agentes.
- Lógica nova em `src/core/` precisa de testes.
- Decisões de arquitetura relevantes viram um ADR em `docs/adr/`, no mesmo formato do `0001`.
- Mudanças visíveis para quem joga criam uma versão nova no [`CHANGELOG.md`](CHANGELOG.md) e no `package.json`,
  seguindo a seção **Changelog e versões** do [`AGENTS.md`](AGENTS.md). O changelog aparece dentro do app.
