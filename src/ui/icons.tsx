/** Ícones de traço (24 × 24), herdam a cor do texto via `currentColor`. */

type IconProps = { size?: number };

function Svg({ size = 24, children }: IconProps & { children: preact.ComponentChildren }) {
  return (
    <svg
      class="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width={1.3}
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function TrashIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 7h16M9 7V4.5h6V7M6.5 7l.9 12.5h9.2L17.5 7M10 11v5M14 11v5" />
    </Svg>
  );
}

export function DiceIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="4" y="4" width="16" height="16" rx="3.5" />
      <circle cx="8.75" cy="8.75" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="15.25" cy="15.25" r="1.1" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function HistoryIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.5-6" />
      <path d="M3.5 4.5V8H7" />
      <path d="M12 8v4.25l3 1.75" />
    </Svg>
  );
}

export function SettingsIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </Svg>
  );
}

/** Peça em L com uma seta de 90° no sentido horário (o mesmo sentido do giro). */
export function RotateIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 9h3.5v7H12v3.5H5z" />
      <path d="M9 4.5a10.5 10.5 0 0 1 10.5 10.5" />
      <path d="M17 12.5l2.5 2.5 2.5-2.5" />
    </Svg>
  );
}

/** Peça em L e seu reflexo dos dois lados de um eixo, com seta dupla por cima. */
export function FlipIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 9v12" stroke-dasharray="1.8 2.4" />
      <path d="M3 11h3v6h3v3H3z" />
      <path d="M21 11h-3v6h-3v3h6z" />
      <path d="M7 4.5h10M8.8 2.7 7 4.5l1.8 1.8M15.2 2.7 17 4.5l-1.8 1.8" />
    </Svg>
  );
}

/** Ponto de interrogação num círculo: abre o "Como jogar". */
export function HelpIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.6 9.6a2.4 2.4 0 1 1 3.4 2.2c-.6.3-1 .8-1 1.5v.7" />
      <circle cx="12" cy="16.6" r=".9" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Svg>
  );
}

export function BackIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M15 5l-7 7 7 7" />
    </Svg>
  );
}
