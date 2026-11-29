import type { TextStyle } from 'react-native';

/**
 * A typography token at `factor` × its size (font size and line height), for components rendered
 * larger than usual, such as the evolution stack's cards (FR-032). Rendering at the real size keeps
 * text sharp; scaling a view up with a transform would blur it on iOS.
 */
export function scaledText<T extends Pick<TextStyle, 'fontSize' | 'lineHeight'>>(style: T, factor: number): T {
  if (factor === 1) return style;
  return {
    ...style,
    fontSize: (style.fontSize ?? 0) * factor,
    lineHeight: style.lineHeight === undefined ? undefined : style.lineHeight * factor,
  };
}
