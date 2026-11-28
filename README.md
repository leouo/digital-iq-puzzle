# IQ Puzzle

Quebra-cabeça lógico de encaixe de peças, feito para jogar no celular.
É um site estático publicado no GitHub Pages, instalável como PWA e que funciona offline.

> 🚧 Em construção: por enquanto o repositório tem só a estrutura base. A lógica do jogo ainda não foi implementada.

**Jogar:** https://leouo.github.io/digital-iq-puzzle/

## Instalar no celular

- **iPhone (Safari):** abra o link → botão _Compartilhar_ → _Adicionar à Tela de Início_.
- **Android (Chrome):** abra o link → menu ⋮ → _Instalar app_, ou aceite o aviso de instalação.

O jogo é jogado com o celular na horizontal. No iPhone, desligue a trava de rotação para poder girar a tela.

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

## Stack

Vite · TypeScript · Preact · SVG · vite-plugin-pwa · Vitest · Biome · GitHub Actions/Pages.
Os motivos de cada escolha estão em [`docs/adr/0001-stack.md`](docs/adr/0001-stack.md).

## Estrutura

```
src/core/   regras do jogo (TypeScript puro, testável)
src/ui/     componentes Preact
src/app/    composição e estado da aplicação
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
