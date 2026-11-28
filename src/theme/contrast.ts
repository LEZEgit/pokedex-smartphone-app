/**
 * Color math for contrast checks (WCAG 2.x relative luminance) and token derivation.
 */
export interface Rgb {
  r: number;
  g: number;
  b: number;
}

const HEX6 = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;

export function parseHex(hex: string): Rgb {
  const m = HEX6.exec(hex);
  if (!m || m[1] === undefined || m[2] === undefined || m[3] === undefined) {
    throw new Error(`Expected a 6-digit hex color like #A1B2C3, got "${hex}"`);
  }
  return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) };
}

function toHex({ r, g, b }: Rgb): string {
  const h = (n: number) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`.toUpperCase();
}

/** Linear blend from `from` (amount 0) to `to` (amount 1). */
export function mix(from: string, to: string, amount: number): string {
  const a = parseHex(from);
  const b = parseHex(to);
  const t = Math.min(1, Math.max(0, amount));
  return toHex({ r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t });
}

/** The opaque color seen when `fill` at `alpha` sits over `backdrop` (frosted-glass contrast checks). */
export function composite(fill: string, alpha: number, backdrop: string): string {
  return mix(backdrop, fill, alpha);
}

/** `#RRGGBB` + alpha → `rgba(r, g, b, a)` for React Native styles. */
export function withAlpha(hex: string, alpha: number): string {
  const { r, g, b } = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = parseHex(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Starting from `mix(base, toward, start)`, step toward `toward` until `fg` on the result reaches
 * `minRatio`. Deterministic, so derived tokens are stable across runs.
 */
export function shiftUntilContrast(
  base: string,
  toward: string,
  fg: string,
  minRatio: number,
  start = 0,
  step = 0.02,
): string {
  for (let amount = start; amount <= 1 + 1e-9; amount += step) {
    const candidate = mix(base, toward, amount);
    if (contrastRatio(fg, candidate) >= minRatio) return candidate;
  }
  return toward;
}
