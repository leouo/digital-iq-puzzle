# docs: regras locais

Documentação do projeto. Complementa o [`AGENTS.md`](../AGENTS.md) da raiz.

## Regras

- Escreva em pt-BR, de forma direta. Descreva o estado **atual** do código, não o histórico
  (o histórico fica no git, no `CHANGELOG.md` e nos ADRs).
- Todo documento (exceto ADRs) começa com um cabeçalho de dono:

  ```
  > **Fonte de verdade para:** <assunto>.
  > **Atualize quando:** <arquivos ou tipos de mudança que tornam este documento desatualizado>.
  ```
- Ao criar um documento, adicione-o à tabela **Se você alterar... atualize...** do `AGENTS.md` raiz.
- Ao ler um documento para fazer uma tarefa e notar que ele está desatualizado, corrija-o na mesma tarefa.

## ADRs (`docs/adr/`)

- Um arquivo por decisão: `NNNN-titulo-curto.md`, numeração sequencial.
- ADRs aceitos não são reescritos. Se a decisão mudar, crie um ADR novo e marque o antigo como
  `substituído por NNNN`.
