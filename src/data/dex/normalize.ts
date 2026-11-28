/**
 * Search-key normalization (data-model.md `DexEntry.searchKey`, research R4):
 * NFD → strip diacritics → lowercase → keep only [a-z0-9].
 * Drops spaces, punctuation and gender symbols, so "mr mime" matches "Mr. Mime".
 */
export function normalize(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}
