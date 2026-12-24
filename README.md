# IQ Puzzle

Quebra-cabeça lógico de encaixe de peças, feito para jogar no celular.
É um site estático publicado no GitHub Pages, instalável como PWA e que funciona offline.

**Jogar:** https://leouo.github.io/digital-iq-puzzle/

## Instalar no celular

- **iPhone (Safari):** abra o link → botão _Compartilhar_ → _Adicionar à Tela de Início_.
- **Android (Chrome):** abra o link → menu ⋮ → _Instalar app_, ou aceite o aviso de instalação.

Dá para jogar com o celular deitado ou em pé.

## Desenvolvimento

Pré-requisitos: Node (versão em [`.nvmrc`](.nvmrc)) e pnpm. O `corepack enable` instala a versão certa do pnpm.

```bash
pnpm install
pnpm dev        # http://localhost:5173/digital-iq-puzzle/
pnpm check      # lint + typecheck + testes + build
```

Outros scripts: `pnpm test:watch`, `pnpm lint:fix`, `pnpm preview`, `pnpm icons`.

Para testar no celular durante o desenvolvimento, rode `pnpm dev --host` e acesse o IP da máquina
pela mesma rede. O service worker só é gerado no build, então use `pnpm build && pnpm preview --host`
para testar o comportamento de PWA.

### Testes E2E e CI

```bash
pnpm test:e2e:web            # Chromium: tutorial, navegação, configurações, histórico, vibração e uso offline
pnpm test:e2e:android:smoke  # emulador: navegação, mover, girar, espelhar, dois dedos
pnpm test:e2e:android:full   # mais gestos, em retrato e paisagem
```

Instale o Chromium uma vez com `pnpm exec playwright install chromium`. Para os testes Android,
instale o Android SDK e inicie um emulador com Chrome (imagem Google Play). Se houver mais de um dispositivo, defina
`ANDROID_SERIAL`. O executor inicia o preview de produção, abre o jogo no Chrome do emulador e
usa o protocolo de depuração do Chrome para toques simultâneos. Os vídeos e resultados ficam em
`artifacts/e2e/android/` e não entram no Git. O teste web salva traces e capturas de falhas em
`test-results/`. As suítes que começam no jogo marcam o tutorial "Como jogar" como visto
(`iq-puzzle:onboarding`); só `onboarding.spec.ts` testa a primeira abertura.

O workflow `ci.yml` roda `pnpm check`, E2E web e o smoke Android em cada PR e push na `main`.
O workflow `android-full.yml` roda a bateria Android completa e só é iniciado manualmente, em
**Actions → Android E2E full → Run workflow**. Para impedir o merge quando um teste falhar, marque os jobs do PR como
verificações obrigatórias na proteção da branch `main`. Não há hook `pre-push` obrigatório; rode
`pnpm check` localmente antes de enviar a branch.

## Stack

Vite · TypeScript · Preact · SVG · vite-plugin-pwa · @use-gesture · web-haptics · Vitest · Biome ·
GitHub Actions/Pages.
Os motivos de cada escolha estão em [`docs/adr/`](docs/adr/).

## Estrutura

```
src/core/   regras do jogo (TypeScript puro, testável)
src/ui/     componentes Preact
src/app/    composição e estado da aplicação
e2e/        testes de navegador e do emulador Android
public/     ícones e arquivos estáticos
docs/       arquitetura, regras do jogo, ADRs
```

Mais detalhes em [`docs/architecture.md`](docs/architecture.md).

## Deploy

Cada push na `main` dispara o workflow [`deploy.yml`](.github/workflows/deploy.yml), que roda
`pnpm check` e publica `dist/` no GitHub Pages.
Configuração necessária uma única vez no GitHub: **Settings → Pages → Source: GitHub Actions**.

## Agentes de IA

O repositório está preparado para vários agentes (Codex, Claude, Copilot, Gemini etc.).
As instruções ficam em [`AGENTS.md`](AGENTS.md), que é a fonte única, e as pastas importantes têm
um `AGENTS.md` próprio com regras locais. Os agentes atualizam a documentação junto com o código
e declaram isso no trailer `Docs-Impact:` de cada commit. `CLAUDE.md` e
`.gemini/settings.json` só apontam para ele.

## Contribuindo

Veja [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Licença

[MIT](LICENSE). Projeto independente, sem vínculo com fabricantes de jogos comerciais.
