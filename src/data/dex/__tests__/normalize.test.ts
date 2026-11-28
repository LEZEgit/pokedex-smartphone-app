import { normalize } from '../normalize';

describe('normalize (data-model.md DexEntry.searchKey)', () => {
  it.each([
    ['Mr. Mime', 'mrmime'],
    ["Farfetch'd", 'farfetchd'],
    ['Nidoran♀', 'nidoran'],
    ['Nidoran♂', 'nidoran'],
    ['Flabébé', 'flabebe'],
    ['Type: Null', 'typenull'],
    ['Porygon-Z', 'porygonz'],
    ['  Pika chu ', 'pikachu'],
    ['#025', '025'],
    ['', ''],
  ])('%p → %p', (input, expected) => {
    expect(normalize(input)).toBe(expected);
  });
});
