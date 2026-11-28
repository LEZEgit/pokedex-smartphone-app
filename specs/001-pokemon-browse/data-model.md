# Data Model: Browse Pokémon (001)

**Spec**: [spec.md](./spec.md) · **Research**: [research.md](./research.md)

Domain types live in `src/data/dex/types.ts`. Raw PokéAPI shapes are described in
[contracts/pokeapi-consumed.md](./contracts/pokeapi-consumed.md) and never leak past `src/data/`.

## TypeName

Union of the 18 canonical type slugs:

`normal | fire | water | electric | grass | ice | fighting | poison | ground | flying | psychic |
bug | rock | ghost | dragon | dark | steel | fairy`

- Excludes API-only types `stellar`, `unknown` and `shadow`.
- `TYPE_NAMES: readonly TypeName[]` is the single ordered list used by the filter sheet (alphabetical).

## GenerationId

`1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9`

`GENERATIONS: readonly Generation[]`, a static table:

| Field | Type | Notes |
|-------|------|-------|
| `id` | `GenerationId` | 1–9 |
| `label` | `string` | Roman numeral shown in the UI, e.g. `"III"` |
| `region` | `string` | e.g. `"Hoenn"` |
| `first` | `number` | First dex number (inclusive) |
| `last` | `number` | Last dex number (inclusive) |

Ranges: I 1–151 Kanto · II 152–251 Johto · III 252–386 Hoenn · IV 387–493 Sinnoh ·
V 494–649 Unova · VI 650–721 Kalos · VII 722–809 Alola · VIII 810–905 Galar · IX 906–1025 Paldea.

**Validation**: ranges are contiguous and cover exactly 1–1025 (unit-tested).

## DexEntry (spec: "Pokémon (summary)")

One card in the grid.

| Field | Type | Rules |
|-------|------|-------|
| `number` | `number` | Integer 1–1025, unique. Identity key. |
| `slug` | `string` | API species name, e.g. `"mr-mime"`. Unique. |
| `name` | `string` | Display name from slug + override map (research R3), e.g. `"Mr. Mime"`. |
| `types` | `readonly [TypeName] \| readonly [TypeName, TypeName]` | Ordered by API `slot`; `types[0]` is the primary type. 1 or 2 entries, no duplicates. |
| `generation` | `GenerationId` | Derived from `number` via `GENERATIONS`. |
| `searchKey` | `string` | `normalize(name)`: NFD → strip diacritics → lowercase → keep `[a-z0-9]` only. |

Derived (not stored): `artworkUrl(number)` and `formatDexNumber(number)` → `"#0025"`.

## DexIndex

The full, persisted index.

| Field | Type | Rules |
|-------|------|-------|
| `schemaVersion` | `number` | Equals `INDEX_SCHEMA_VERSION`; mismatch discards the cache. |
| `fetchedAt` | `string` | ISO timestamp, for diagnostics only. |
| `entries` | `readonly DexEntry[]` | Exactly 1,025 entries, sorted by `number`, numbers 1..1025 with no gaps. |

**Validation on build** (failure ⇒ query error, nothing persisted):
- Species list returned ≥ 1,025 results (only #1–#1025 are used).
- All 18 type requests succeeded.
- Every entry has 1–2 types; no type slot is duplicated.

## BrowseQuery (spec: "Browse query")

Session-only UI state held in `BrowseQueryProvider`.

| Field | Type | Rules |
|-------|------|-------|
| `text` | `string` | Raw user input. Whitespace-only counts as empty. |
| `types` | `readonly TypeName[]` | 0–2 entries, unique. Adding a third is rejected (FR-011). |
| `generation` | `GenerationId \| null` | `null` = all generations. |

**Actions** (reducer): `setText(text)`, `toggleType(type)`, `removeType(type)`,
`setGeneration(id | null)`, `clearFilters()` (types + generation), `clearAll()` (text + filters).

**Derived**: `activeFilterCount = types.length + (generation ? 1 : 0)`;
`canAddType = types.length < 2`.

## applyBrowseQuery(entries, query) → DexEntry[]

Pure function; result keeps dex order. An entry is included when **all** of these hold:

1. **Text**: empty, OR (the query is numeric after stripping a leading `#` AND `number ===
   parseInt(query)`), OR `searchKey.includes(normalize(text))`.
2. **Types**: every selected type is in `entry.types` (AND, in either slot).
3. **Generation**: `generation === null` OR `entry.generation === generation`.

## State transitions: Dex index lifecycle

```text
           ┌──────────── persisted index found (schema matches) ────────────┐
 launch ──►│                                                                ▼
           └─► loading ──(all 19 requests ok)──► ready ◄──(retry ok)── error
                   │                                                    ▲
                   └──────────────(any request fails)───────────────────┘
```

- `loading`: grid shows skeleton cards (FR-015).
- `error`: full-screen error + Retry (FR-017). Only reachable when no persisted index exists.
- `ready`: grid, search and filters are available; persisted index served instantly on later launches.

## Card artwork states (per card)

`loading` → `loaded` | `failed`; `failed` → `loading` on tap or when the card is recycled back
into view (FR-016, FR-018).
