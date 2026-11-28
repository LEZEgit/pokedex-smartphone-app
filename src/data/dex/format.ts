/** 25 → "#0025" (spec FR-002). */
export function formatDexNumber(dexNumber: number): string {
  return `#${String(dexNumber).padStart(4, '0')}`;
}
