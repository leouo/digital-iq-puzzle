# AGENTS.md

Instruções para agentes de código (Codex, Claude, Copilot, Gemini, Cursor etc.).
Este arquivo é a **fonte única de verdade**. Os arquivos específicos de cada ferramenta
(`CLAUDE.md`, `.gemini/settings.json`) apenas apontam para cá. Não duplique conteúdo neles.

Pastas importantes têm o próprio `AGENTS.md` com regras locais (ex.: `src/core/AGENTS.md`).
Ao trabalhar em uma pasta, leia o `AGENTS.md` dela além deste.

## Documentação viva: leia antes de concluir qualquer tarefa

A documentação faz parte da entrega. Código e docs mudam **no mesmo commit/PR**, e uma tarefa
só está concluída quando os documentos afetados refletem o estado atual do código.

### Se você alterar... atualize...

| Se você alterar...                                                    | Atualize...                                                                              |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Regras, peças, tabuleiro, desafios, condição de vitória (`src/core/`) | `docs/game-rules.md`                                                                     |
| Camadas, pastas, dependências entre `core`/`ui`/`app`                 | `docs/architecture.md`, seção **Estrutura** deste arquivo, `README.md`                   |
| Scripts do `package.json`, ferramentas, versões de Node/pnpm          | Tabela **Comandos** deste arquivo, `README.md` (Desenvolvimento)                         |
| Suítes E2E, gestos Android, vídeos e gatilhos de CI                   | `README.md` (Testes E2E e CI)                                                            |
| Manifest, service worker, ícones, caminho base, deploy                | `docs/architecture.md` (PWA), `README.md` (Instalar/Deploy)                              |
| Persistência (formato, chaves, versões dos dados)                     | `docs/architecture.md` (Persistência)                                                    |
| Decisão de stack, biblioteca nova ou mudança de arquitetura           | Novo ADR em `docs/adr/` (próximo número, mesmo formato do `0001`)                        |
| Algo visível para quem joga (funcionalidade, melhoria, correção)      | `CHANGELOG.md` (nova versão) e `version` do `package.json`; veja **Changelog e versões** |
| Regras, convenções ou fluxo de trabalho dos agentes                   | Este arquivo ou o `AGENTS.md` da pasta afetada                                           |

Se a mudança não se encaixa em nenhuma linha, pergunte-se: "um agente que chegar amanhã,
lendo só a documentação, entenderia o código como ele está agora?". Se a resposta for não, atualize.

### Ao crescer a codebase

- Pasta nova com regras próprias → crie `AGENTS.md` nela (curto, só o que é local) e um
  `CLAUDE.md` contendo apenas `@AGENTS.md`. Registre a pasta em **Estrutura**.
- Documento novo em `docs/` → comece com o cabeçalho de dono (veja os existentes) e adicione
  uma linha na tabela acima.
- Informação que deixou de ser verdade → remova ou corrija. Documentação desatualizada é pior
  do que documentação ausente.
- Mantenha os `AGENTS.md` enxutos: regras e ponteiros, não tutoriais. Detalhes vão para `docs/`.

### Declare o impacto na documentação

Toda tarefa termina com uma declaração explícita do impacto na documentação:

- **No commit**, como trailer na última linha da mensagem:

  ```
  Docs-Impact: docs/game-rules.md, CHANGELOG.md
  ```

  ou, quando de fato não há impacto, com o motivo:

  ```
  Docs-Impact: none (internal refactor, no behavior change)
  ```
- **Na resposta final ao usuário e na descrição do PR**, a mesma informação em uma linha.

"none" é uma decisão consciente, não um padrão: use só depois de conferir a tabela acima.

## Changelog e versões

O `CHANGELOG.md` é exibido **dentro do app** (Configurações → Novidades) e lido por
`src/core/changelog.ts`. Por isso, ele é escrito para quem joga e segue um formato estrito.

- **Cada PR que vai para a `main` com mudança visível para quem joga cria uma versão nova**:
  - correção → incrementa o patch (`0.2.0` → `0.2.1`);
  - funcionalidade ou melhoria → incrementa o minor (`0.2.1` → `0.3.0`);
  - mudança incompatível (ex.: dados salvos que deixam de ser lidos) → incrementa o major.
- No mesmo PR, atualize o campo `version` do `package.json` para o mesmo número.
- Formato (a versão mais nova fica no topo; a data é a do merge, em `AAAA-MM-DD`):

  ```
  ## [0.3.0] - 2026-12-01

  ### Novidades
  - ...

  ### Melhorias
  - ...

  ### Correções
  - ...
  ```

  Use só essas três seções, nessa ordem, e omita as vazias. Não use seção "Não lançado".
- Escreva frases curtas, em pt-BR, do ponto de vista de quem joga. Detalhes técnicos (refatorações,
  CI, dependências, documentação) **não** entram, porque o histórico técnico fica no git.
- PRs sem mudança visível (só código interno, testes, docs, CI) não criam versão.
- Se dois PRs abertos criarem a mesma versão, quem fizer o merge por último renumera a sua.

## Projeto

Jogo de quebra-cabeça lógico de encaixe de peças (poliominós em um tabuleiro),
distribuído como site estático no GitHub Pages e instalável como PWA (iOS e Android).

- Stack: Vite + TypeScript (strict) + Preact, renderização em SVG.
- PWA: `vite-plugin-pwa` (Workbox, `generateSW`, `autoUpdate`).
- Testes: Vitest (com jsdom e Testing Library para componentes).
- Lint/format: Biome.
- Gerenciador de pacotes: **pnpm**, com versão fixada em `packageManager`. Não use npm nem yarn.
- Node: versão em `.nvmrc`.

## Comandos

| Comando                         | O que faz                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------ |
| `pnpm install`                  | Instala dependências                                                                 |
| `pnpm dev`                      | Servidor de desenvolvimento (http://localhost:5173/digital-iq-puzzle/)               |
| `pnpm check`                    | **Lint + typecheck + testes + build.** Deve passar antes de concluir qualquer tarefa |
| `pnpm test` / `pnpm test:watch` | Testes                                                                               |
| `pnpm test:e2e:web`             | Build e testes Playwright de navegação, persistência e PWA no Chromium               |
| `pnpm test:e2e:android:smoke`   | Build e testes de gestos no emulador Android com cinco vídeos                        |
| `pnpm test:e2e:android:full`    | Build e bateria Android em retrato e paisagem, com um vídeo por cenário              |
| `pnpm lint:fix`                 | Corrige lint e formatação automaticamente                                            |
| `pnpm build` / `pnpm preview`   | Build de produção em `dist/` e preview local                                         |
| `pnpm icons`                    | Regenera os ícones PNG do PWA a partir de `public/favicon.svg`                       |

## Estrutura

```
src/
  core/     Lógica do jogo em TypeScript puro (sem DOM, sem Preact). Testes ao lado (*.test.ts).
            Regras locais em src/core/AGENTS.md.
  ui/       Componentes Preact de apresentação. Regras locais em src/ui/AGENTS.md.
  app/      Composição da aplicação, estado global, persistência. Regras locais em src/app/AGENTS.md.
  main.tsx  Bootstrap, registro do service worker e bloqueio de gestos do navegador.
  test-setup.ts  Configuração comum dos testes (limpeza do DOM entre testes).
public/     Arquivos estáticos copiados sem alteração (ícones, favicon).
e2e/        Testes de navegador (Playwright) e gestos no Chrome do emulador Android.
docs/       Arquitetura, regras do jogo e ADRs. Regras locais em docs/AGENTS.md.
```

## Regras de arquitetura

- `src/core/` **não pode** importar de `ui/`, `app/` ou `preact`, nem acessar `window`/`document`.
  Use funções puras e dados imutáveis sempre que possível.
- Toda mudança em `src/core/` vem acompanhada de testes.
- `ui/` recebe dados por props e não contém regras de jogo.
- O app roda sob o caminho base `/digital-iq-puzzle/` (ver `vite.config.ts`). Use caminhos
  relativos ou `import.meta.env.BASE_URL`, nunca URLs absolutas começando em `/`
  (exceção: `index.html`, que o Vite reescreve no build).
- Tudo deve funcionar offline após o primeiro carregamento. Não adicione chamadas a APIs
  externas nem CDNs em runtime.
- O iOS pode apagar a persistência local (progresso etc.), então trate a ausência de dados.
- Mobile primeiro: toque, `safe-area-inset-*`, telas pequenas, modo retrato.

## Convenções

- Código, identificadores e **mensagens de commit em inglês**.
- Documentação (README, `docs/`, arquivos `AGENTS.md`), comentários e textos da UI em **pt-BR**.
- Commits seguem [Conventional Commits](https://www.conventionalcommits.org/):
  `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`, `ci:`. Terminam com o trailer `Docs-Impact:`.
- Branches: `feat/...`, `fix/...`, `chore/...`, `docs/...`. Nunca commite direto na `main`.
- Quem decide a formatação é o Biome (2 espaços, aspas simples, ponto e vírgula), inclusive nos
  arquivos Markdown. Rode `pnpm lint:fix`.

## Não faça

- Não edite à mão `dist/`, `dev-dist/`, `pnpm-lock.yaml` nem nada em `node_modules/`.
- Não adicione dependências sem necessidade clara. Prefira código simples e justifique no PR.
- Não desative regras do Biome ou do TypeScript só para o check passar.
- Não use nomes, marcas, arte ou desafios de jogos comerciais existentes. Os níveis devem ser originais.
- Não commite segredos nem arquivos `.env`.

## Definição de pronto

1. `pnpm check` passa.
2. Há testes cobrindo a mudança, principalmente em `src/core/`.
3. Os documentos indicados na tabela **Se você alterar... atualize...** foram atualizados no
   mesmo commit/PR.
4. Decisões arquiteturais relevantes estão registradas em `docs/adr/`.
5. O commit tem o trailer `Docs-Impact:`, e a resposta final e o PR declaram o mesmo impacto.
6. Se a mudança é visível para quem joga, o PR cria uma versão nova no `CHANGELOG.md` e no `package.json`.
