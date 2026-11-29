/**
 * Semantic color palettes for light and dark themes (constitution Principle I).
 * Every text/icon role is contrast-tested against background and surface (Principle II).
 */
export interface Palette {
  background: string;
  surface: string;
  textPrimary: string;
  textSecondary: string;
  icon: string;
  border: string;
  skeleton: string;
  skeletonHighlight: string;
  /** Soft disc behind official artwork; doubles as its loading placeholder (decorative). */
  artworkDisc: string;
  /** Frosted-glass fallback fill (no blur), drawn at `glassAlpha` (constitution Principle I, R14). */
  glassFill: string;
  glassAlpha: number;
  /** Higher opacity for large glass panels (sheets), so busy content behind stays out of the way. */
  glassPanelAlpha: number;
  /** Hairline highlight around glass surfaces. */
  glassBorder: string;
  accent: string;
  onAccent: string;
  error: string;
  /** Dark shade laid over content that sits underneath (e.g. cards behind the evolution stack's front card). */
  shade: string;
}

export type ColorScheme = 'light' | 'dark';

export const palettes: Record<ColorScheme, Palette> = {
  light: {
    background: '#F5F6FA',
    surface: '#FFFFFF',
    textPrimary: '#14161C',
    textSecondary: '#4A5060',
    icon: '#3D4352',
    border: '#D9DDE6',
    skeleton: '#E4E7EE',
    skeletonHighlight: '#F1F3F7',
    artworkDisc: 'rgba(255, 255, 255, 0.55)',
    glassFill: '#F7F8FB',
    glassAlpha: 0.82,
    glassPanelAlpha: 0.95,
    glassBorder: 'rgba(255, 255, 255, 0.7)',
    accent: '#C62828',
    onAccent: '#FFFFFF',
    error: '#B3261E',
    shade: '#000000',
  },
  dark: {
    background: '#0E1014',
    surface: '#181B22',
    textPrimary: '#F2F4F8',
    textSecondary: '#A9B0BE',
    icon: '#C4CAD6',
    border: '#2A2F3A',
    skeleton: '#1F232C',
    skeletonHighlight: '#2A2F3A',
    artworkDisc: 'rgba(255, 255, 255, 0.08)',
    glassFill: '#1A1D24',
    glassAlpha: 0.86,
    glassPanelAlpha: 0.95,
    glassBorder: 'rgba(255, 255, 255, 0.12)',
    accent: '#C62828',
    onAccent: '#FFFFFF',
    error: '#FF8A80',
    shade: '#000000',
  },
};
