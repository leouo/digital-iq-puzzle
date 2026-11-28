# ADR 0002: Changelog exibido no app e uma versão por merge

- **Status:** aceito
- **Data:** 2026-11-28

## Contexto

O app precisa mostrar, em Configurações, a versão atual e o que mudou em cada versão. O projeto
é mantido por vários agentes, então a regra de atualização precisa ser simples e estar escrita
onde eles leem.

## Decisão

- O `CHANGELOG.md` é a fonte única: é importado como texto no build (`?raw`) e lido por
  `src/core/changelog.ts`. Não há cópia em JSON nem em outro lugar.
- O changelog é escrito para quem joga, em pt-BR, com as seções Novidades, Melhorias e Correções.
  O histórico técnico fica no git.
- Cada PR com mudança visível para quem joga cria uma versão SemVer nova ao entrar na `main`
  (correção → patch, funcionalidade/melhoria → minor) e atualiza o `version` do `package.json`.
- A regra fica no `AGENTS.md` (seção "Changelog e versões"), seguindo a decisão de manter a
  documentação atualizada por contexto para os agentes, sem verificação automática no CI.

## Consequências

- A tela de novidades é sempre igual ao arquivo do repositório, sem passo de sincronização.
- Um formato fora do padrão faz a versão sumir da tela, mas não quebra o app (o parser ignora
  o que não reconhece).
- PRs abertos ao mesmo tempo podem disputar o mesmo número de versão. Quem fizer o merge por último renumera a sua.
