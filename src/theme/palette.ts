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
  accent: string;
  onAccent: string;
  error: string;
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
    accent: '#C62828',
    onAccent: '#FFFFFF',
    error: '#B3261E',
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
    accent: '#C62828',
    onAccent: '#FFFFFF',
    error: '#FF8A80',
  },
};
