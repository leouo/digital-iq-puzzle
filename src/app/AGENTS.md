# src/app: regras locais

Composição da aplicação, estado da partida e persistência. Complementa o [`AGENTS.md`](../../AGENTS.md) da raiz.

## Regras

- Aqui `core` e `ui` se encontram: o estado vive aqui e as regras são chamadas de `src/core/`.
- O acesso a `localStorage`/IndexedDB fica concentrado num único módulo de persistência.
- Dados persistidos são versionados. Ao mudar o formato, escreva a migração e trate dados
  ausentes ou corrompidos (o iOS pode apagar o armazenamento).

## Documentação deste código

- Mudanças no formato, nas chaves ou nas versões dos dados persistidos → `docs/architecture.md`,
  seção Persistência.
- Telas ou fluxos de navegação novos → `docs/architecture.md`.
- Mudanças visíveis → `CHANGELOG.md`.
