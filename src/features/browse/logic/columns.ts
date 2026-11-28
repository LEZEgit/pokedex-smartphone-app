import { tokens } from '@/theme/tokens';

/** contracts/data-layer.md `columnsForWidth`: clamp(floor(w / minCardWidth), 2, 6) (FR-004). */
export function columnsForWidth(width: number): number {
  const { minCardWidth, minColumns, maxColumns } = tokens.layout;
  return Math.min(maxColumns, Math.max(minColumns, Math.floor(width / minCardWidth)));
}
