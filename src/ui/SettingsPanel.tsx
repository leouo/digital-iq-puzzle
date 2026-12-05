import type { ChangelogRelease } from '../core/changelog';
import { PIECE_IDS } from '../core/pieces';
import type { RandomPieceChoice } from '../core/random';
import { HelpIcon } from './icons';
import { mix, PIECE_COLORS, PIECE_NAMES } from './palette';

export type ThemeOption = 'system' | 'light' | 'dark';

type SettingsPanelProps = {
  theme: ThemeOption;
  randomPiece: RandomPieceChoice;
  onThemeChange: (theme: ThemeOption) => void;
  onRandomPieceChange: (piece: RandomPieceChoice) => void;
  /** Resposta tátil (vibração) ligada. */
  haptics: boolean;
  onHapticsChange: (enabled: boolean) => void;
  releases: readonly ChangelogRelease[];
  /** Abre o "Como jogar" (o mesmo tutorial da primeira abertura). */
  onShowHelp: () => void;
};

const THEMES: { value: ThemeOption; label: string }[] = [
  { value: 'system', label: 'Automático' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
];

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'UTC' });

export function SettingsPanel({
  theme,
  randomPiece,
  onThemeChange,
  onRandomPieceChange,
  haptics,
  onHapticsChange,
  releases,
  onShowHelp,
}: SettingsPanelProps) {
  const current = releases[0];
  return (
    <>
      <button type="button" class="settings-help" onClick={onShowHelp}>
        <HelpIcon />
        <span>
          <strong>Como jogar</strong>
          <span class="muted">Rever os gestos e os botões das peças</span>
        </span>
      </button>

      <fieldset class="setting">
        <legend>Peça do botão aleatório</legend>
        <div class="swatches">
          <label class="swatch swatch--any" title="Qualquer peça">
            <input
              type="radio"
              name="random-piece"
              class="visually-hidden"
              aria-label="Qualquer peça"
              checked={randomPiece === 'random'}
              onChange={() => onRandomPieceChange('random')}
            />
            <span class="swatch__dot" aria-hidden="true">
              ?
            </span>
          </label>
          {PIECE_IDS.map((id) => (
            <label key={id} class="swatch" title={`Peça ${PIECE_NAMES[id]}`}>
              <input
                type="radio"
                name="random-piece"
                class="visually-hidden"
                aria-label={`Peça ${PIECE_NAMES[id]}`}
                checked={randomPiece === id}
                onChange={() => onRandomPieceChange(id)}
              />
              <span
                class="swatch__dot"
                aria-hidden="true"
                style={{
                  background: `radial-gradient(circle at 35% 30%, ${mix(PIECE_COLORS[id], '#ffffff', 0.45)}, ${PIECE_COLORS[id]} 55%, ${mix(PIECE_COLORS[id], '#000000', 0.35)})`,
                }}
              />
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset class="setting">
        <legend>Tema</legend>
        <div class="segmented">
          {THEMES.map(({ value, label }) => (
            <label key={value} class="segmented__option">
              <input
                type="radio"
                name="theme"
                class="visually-hidden"
                checked={theme === value}
                onChange={() => onThemeChange(value)}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset class="setting">
        <legend>Resposta tátil</legend>
        <div class="segmented">
          {[
            { value: true, label: 'Ligada' },
            { value: false, label: 'Desligada' },
          ].map(({ value, label }) => (
            <label key={label} class="segmented__option">
              <input
                type="radio"
                name="haptics"
                class="visually-hidden"
                checked={haptics === value}
                onChange={() => onHapticsChange(value)}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
        <p class="setting__hint muted">
          Vibra ao tocar nos botões, ao encaixar uma peça e quando ela cabe onde você está
          arrastando.
        </p>
      </fieldset>

      <section class="setting" aria-labelledby="changelog-title">
        <h3 id="changelog-title" class="setting__title">
          Novidades
          {current && <span class="setting__badge">{`Versão ${current.version}`}</span>}
        </h3>
        {releases.length === 0 && <p class="muted">Nenhuma versão publicada ainda.</p>}
        {releases.map((release) => (
          <article key={release.version} class="release">
            <h4>
              {`Versão ${release.version}`}
              <time dateTime={release.date}>{dateFormat.format(new Date(release.date))}</time>
            </h4>
            {release.sections.map((section) => (
              <div key={section.title} class="release__section">
                <h5>{section.title}</h5>
                <ul>
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </article>
        ))}
      </section>
    </>
  );
}
