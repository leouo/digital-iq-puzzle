import { describe, expect, it } from 'vitest';
import { parseChangelog } from './changelog';

const SAMPLE = `# Changelog

Texto introdutório.

## [0.2.0] - 2026-11-29

### Novidades

- Item com \`código\` e **negrito**.
- Item quebrado
  em duas linhas.

### Correções

## [0.1.0] - 2026-11-28

### Melhorias

- Primeiro item.
`;

describe('parseChangelog', () => {
  it('extrai versões, datas e seções, ignorando seções vazias', () => {
    expect(parseChangelog(SAMPLE)).toEqual([
      {
        version: '0.2.0',
        date: '2026-11-29',
        sections: [
          {
            title: 'Novidades',
            items: ['Item com código e negrito.', 'Item quebrado em duas linhas.'],
          },
        ],
      },
      {
        version: '0.1.0',
        date: '2026-11-28',
        sections: [{ title: 'Melhorias', items: ['Primeiro item.'] }],
      },
    ]);
  });

  it('retorna lista vazia sem versões no formato esperado', () => {
    expect(parseChangelog('# Changelog\n\n## Não lançado\n\n- algo')).toEqual([]);
  });
});
