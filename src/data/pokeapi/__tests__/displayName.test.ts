import { displayName } from '../displayName';

describe('displayName: default rule', () => {
  it.each([
    ['bulbasaur', 'Bulbasaur'],
    ['tapu-koko', 'Tapu Koko'],
    ['iron-treads', 'Iron Treads'],
    ['great-tusk', 'Great Tusk'],
    ['walking-wake', 'Walking Wake'],
  ])('%s → %s', (slug, name) => {
    expect(displayName(slug)).toBe(name);
  });
});

describe('displayName: overrides (research R3)', () => {
  it.each([
    ['nidoran-f', 'Nidoran♀'],
    ['nidoran-m', 'Nidoran♂'],
    ['mr-mime', 'Mr. Mime'],
    ['mime-jr', 'Mime Jr.'],
    ['mr-rime', 'Mr. Rime'],
    ['ho-oh', 'Ho-Oh'],
    ['porygon-z', 'Porygon-Z'],
    ['type-null', 'Type: Null'],
    ['jangmo-o', 'Jangmo-o'],
    ['hakamo-o', 'Hakamo-o'],
    ['kommo-o', 'Kommo-o'],
    ['wo-chien', 'Wo-Chien'],
    ['chien-pao', 'Chien-Pao'],
    ['ting-lu', 'Ting-Lu'],
    ['chi-yu', 'Chi-Yu'],
    ['farfetchd', "Farfetch'd"],
    ['sirfetchd', "Sirfetch'd"],
    ['flabebe', 'Flabébé'],
  ])('%s → %s', (slug, name) => {
    expect(displayName(slug)).toBe(name);
  });
});
