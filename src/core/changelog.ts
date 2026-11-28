/**
 * Leitura do CHANGELOG.md, que é exibido dentro do app (Configurações → Novidades).
 * Formato esperado (ver AGENTS.md, seção "Changelog e versões"):
 *
 *   ## [0.2.0] - 2026-11-28
 *   ### Novidades
 *   - item
 *   ### Melhorias
 *   ### Correções
 */

export type ChangelogSection = { title: string; items: string[] };
export type ChangelogRelease = { version: string; date: string; sections: ChangelogSection[] };

const RELEASE = /^## \[(\d+\.\d+\.\d+)\] - (\d{4}-\d{2}-\d{2})\s*$/;
const SECTION = /^### (.+?)\s*$/;
const ITEM = /^- (.+)$/;

/** Remove marcações simples de Markdown (`código`, **negrito**, _itálico_) para exibir como texto. */
function plain(text: string): string {
  return text
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/_([^_]+)_/g, '$1');
}

/** Extrai as versões do changelog, na ordem do arquivo (mais recente primeiro). */
export function parseChangelog(markdown: string): ChangelogRelease[] {
  const releases: ChangelogRelease[] = [];
  let release: ChangelogRelease | undefined;
  let section: ChangelogSection | undefined;
  let lastItem: { list: string[]; index: number } | undefined;

  for (const raw of markdown.split(/\r?\n/)) {
    const line = raw.trimEnd();
    const r = RELEASE.exec(line);
    if (r) {
      release = { version: r[1] ?? '', date: r[2] ?? '', sections: [] };
      releases.push(release);
      section = undefined;
      lastItem = undefined;
      continue;
    }
    if (line.startsWith('## ')) {
      // Outro título de nível 2 (ex.: cabeçalho fora do formato): encerra a versão atual.
      release = undefined;
      section = undefined;
      continue;
    }
    if (!release) continue;
    const s = SECTION.exec(line);
    if (s) {
      section = { title: s[1] ?? '', items: [] };
      release.sections.push(section);
      lastItem = undefined;
      continue;
    }
    const item = ITEM.exec(line);
    if (item && section) {
      section.items.push(plain(item[1] ?? ''));
      lastItem = { list: section.items, index: section.items.length - 1 };
      continue;
    }
    // Continuação de um item quebrado em várias linhas.
    if (lastItem && /^\s{2,}\S/.test(raw)) {
      lastItem.list[lastItem.index] += ` ${plain(line.trim())}`;
    }
  }
  return releases.map((r) => ({ ...r, sections: r.sections.filter((s) => s.items.length > 0) }));
}
