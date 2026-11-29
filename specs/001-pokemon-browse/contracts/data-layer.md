# Contract: Data layer → UI (feature 001)

The **only** surface UI code may import for Pokémon data (constitution Principle IV). Screens and
components never call `fetch`, never import from `src/data/pokeapi/*`, and never touch storage.

## Hooks

### `useDexIndex(): DexIndexResult`

From `src/data/dex/useDexIndex.ts`.

```ts
type DexIndexResult =
  | { status: 'loading' }
  | { status: 'error'; error: Error; retry: () => void }
  | { status: 'ready'; entries: readonly DexEntry[] };
```

- Served instantly from the persisted cache when available. Never refetches automatically while a
  valid persisted index exists (`staleTime: Infinity`).
- `retry()` re-runs the full index build.

### `useBrowseQuery(): BrowseQueryApi`

From `src/features/browse/state/BrowseQueryContext.tsx`. Throws if used outside
`BrowseQueryProvider`.

```ts
interface BrowseQueryApi {
  query: BrowseQuery;                 // see data-model.md
  activeFilterCount: number;
  canAddType: boolean;
  setText(text: string): void;
  toggleType(type: TypeName): void;   // no-op when adding a 3rd type
  removeType(type: TypeName): void;
  setGeneration(id: GenerationId | null): void;
  setBaseOnly(on: boolean): void;     // FR-028
  clearFilters(): void;
  clearAll(): void;
}
```

### `useVisiblePokemon(): VisiblePokemonResult`

Combines the two hooks above. Applies `applyBrowseQuery` to a `useDeferredValue` of the query.

```ts
type VisiblePokemonResult =
  | { status: 'loading' }
  | { status: 'error'; error: Error; retry: () => void }
  | { status: 'ready'; items: readonly DexEntry[]; total: number; isFiltered: boolean };
```

## Pure helpers (importable anywhere)

| Function | Module | Contract |
|----------|--------|----------|
| `artworkUrl(n)` | `src/data/dex/artwork.ts` | Official-artwork URL for dex number `n`. |
| `formatDexNumber(n)` | `src/data/dex/format.ts` | `25 → "#0025"`. |
| `normalize(s)` | `src/data/dex/normalize.ts` | See data-model.md `searchKey`. |
| `applyBrowseQuery(entries, q)` | `src/features/browse/logic/applyBrowseQuery.ts` | See data-model.md. |
| `baseOf(n)`, `lineOf(n)`, `isBase(n)`, `evolutionCount(n)` | `src/data/dex/evolutions.ts` | See data-model.md `EvolutionLine`. Pure, synchronous, no network (FR-034). |
| `planGridTransition(input)` | `src/features/browse/logic/gridTransition.ts` | Per visible card: role (`base` / `tucked` / `fade`), from/to rect, opacity and scale, and the anchor scroll offset (research R16). |
| `gridGeometry(width, topInset, baseOnly)`, `cardRect(i, g, scrollY)` | `src/features/browse/logic/gridTransition.ts` | The grid's fixed cell geometry, shared by `PokemonGrid` and the planner; a card's viewport rect. |
| `columnsForWidth(w)` | `src/features/browse/logic/columns.ts` | `clamp(floor(w / tokens.layout.minCardWidth), 2, 6)` with `minCardWidth = 180`. |

## Test seam

`src/data/pokeapi/client.ts` exports `interface PokeApiClient { getSpeciesList(): Promise<unknown>;
getType(name: TypeName): Promise<unknown> }`. The real client is provided through
`DataLayerProvider`. Tests render with a fake client backed by fixtures in
`src/data/pokeapi/__fixtures__/`.
