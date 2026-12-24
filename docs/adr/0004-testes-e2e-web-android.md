# ADR 0004: Testes E2E no navegador e no Android

- **Status:** aceito (execução diária da bateria Android completa substituída por 0006)
- **Data:** 2026-11-29

## Contexto

Vitest cobre regras e componentes, mas não verifica a navegação no navegador, o cache offline
nem os gestos de toque no Android. Os testes precisam rodar localmente e em PRs, com vídeos de
cada cenário de gesto para diagnóstico.

## Decisão

- Usar **Playwright** como dependência de desenvolvimento para os fluxos no Chromium, incluindo
  navegação, configurações, histórico persistido e recarga offline após o cache do PWA.
- Usar o Chrome no emulador Android para os gestos. O executor acessa o DOM com Playwright via
  Chrome DevTools Protocol e envia eventos de toque pelo mesmo protocolo, inclusive com dois
  pontos simultâneos. O ADB prepara o dispositivo e grava um vídeo por cenário.
- O smoke Android cobre navegação, movimento, giro, espelho e giro com dois dedos em retrato.
  A bateria completa acrescenta devolução fora do tabuleiro, toque longo e repete os fluxos
  principais em paisagem.
- Executar `pnpm check`, E2E web e smoke Android em PRs e pushes na `main`. Executar a bateria
  Android completa diariamente ou por acionamento manual. Guardar vídeos como artefatos do CI.

## Consequências

- Uma dependência de desenvolvimento a mais e um job com emulador no CI. O build de produção
  é servido localmente durante os testes, sob o mesmo caminho base do GitHub Pages.
- O teste Android precisa de um emulador com Chrome e Android SDK; o runner não instala nem
  inicia um emulador local automaticamente.
- O protocolo injeta toques no Chrome Android, mas não cobre o Safari do iOS nem a instalação
  da PWA pela interface do sistema. Esses fluxos ainda exigem validação no aparelho correspondente.
