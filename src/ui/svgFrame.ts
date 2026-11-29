/**
 * Conversão entre coordenadas da tela (px, como `clientX/clientY`) e as coordenadas internas de um
 * SVG (unidades do viewBox), considerando transformações CSS dos ancestrais — por exemplo, a área
 * do jogo girada 90° com o celular em pé.
 *
 * Usa `getScreenCTM()`, que inclui essas transformações. Se o navegador (ou o jsdom, nos testes)
 * não fornecer a matriz, usa o retângulo do elemento, assumindo que não há giro.
 */

export type SvgFrame = {
  /** Px na tela por unidade do viewBox. */
  scale: number;
  /** Giro do SVG na tela, em graus (sentido horário). */
  angle: number;
  /** Ponto da tela → coordenadas do viewBox. */
  toLocal: (x: number, y: number) => { x: number; y: number };
};

type Matrix = { a: number; b: number; c: number; d: number; e: number; f: number };

function fromMatrix(m: Matrix): SvgFrame {
  const det = m.a * m.d - m.b * m.c;
  return {
    scale: Math.hypot(m.a, m.b),
    angle: (Math.atan2(m.b, m.a) * 180) / Math.PI,
    toLocal: (x, y) => {
      const dx = x - m.e;
      const dy = y - m.f;
      return { x: (m.d * dx - m.c * dy) / det, y: (-m.b * dx + m.a * dy) / det };
    },
  };
}

/** Largura do viewBox (unidades), lida do atributo. */
function viewBoxWidth(svg: SVGSVGElement): number {
  const parts = (svg.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number);
  return parts[2] && parts[2] > 0 ? parts[2] : svg.getBoundingClientRect().width || 1;
}

export function svgFrame(svg: SVGSVGElement): SvgFrame {
  const m = typeof svg.getScreenCTM === 'function' ? svg.getScreenCTM() : null;
  if (m && (m.a !== 0 || m.b !== 0) && m.a * m.d - m.b * m.c !== 0) return fromMatrix(m);
  const rect = svg.getBoundingClientRect();
  const scale = rect.width / viewBoxWidth(svg);
  return fromMatrix({ a: scale, b: 0, c: 0, d: scale, e: rect.left, f: rect.top });
}

/** Gira um vetor (px na tela) no sentido horário, em graus. */
export function rotateVector(x: number, y: number, angle: number): { x: number; y: number } {
  const r = (angle * Math.PI) / 180;
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}
