# Contract: PokéAPI endpoints consumed by feature 001

External, read-only. Base URL: `https://pokeapi.co/api/v2`. No authentication. Fair-use policy:
cache aggressively, no bursty or redundant requests (constitution Principle IV).

Only the fields listed here may be read. Each is narrowed by a type guard in
`src/data/pokeapi/guards.ts`. Any other field is ignored.

## 1. Species list

`GET /pokemon-species?limit=1025`

```jsonc
{
  "count": 1025,                       // number
  "results": [                         // array, dex order
    { "name": "bulbasaur",             // string: species slug
      "url": "https://pokeapi.co/api/v2/pokemon-species/1/" }  // string: trailing id = dex number
  ]
}
```

- Dex number is parsed from the trailing path segment of `url`.
- Only results with number 1–1025 are used.

## 2. Type membership (× 18)

`GET /type/{name}` for each canonical `TypeName` (never `stellar`, `unknown`, `shadow`).

```jsonc
{
  "name": "fire",                      // string: must equal the requested type
  "pokemon": [
    { "slot": 1,                       // 1 | 2: position of this type on the Pokémon
      "pokemon": { "name": "charmander",
                   "url": "https://pokeapi.co/api/v2/pokemon/4/" } }  // trailing id
  ]
}
```

- Entries whose trailing id is > 1025 are alternate forms and are dropped.
- For default forms, the `/pokemon/{id}` id equals the species dex number.

## 3. Official artwork (static images)

`GET https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/{number}.png`

- PNG, ~475×475, ~120 KB. Loaded lazily by `expo-image` with disk caching.

## Failure modes and handling

| Failure | Handling |
|---------|----------|
| Network error or timeout on any index request | Index query fails as a whole; TanStack Query retries (2 attempts, exponential backoff), then the full-screen error with Retry appears (FR-017). Nothing partial is persisted. |
| HTTP 4xx/5xx | Same as network error. |
| Response fails a type guard | Treated as an error (logged in dev), same handling. |
| Artwork 404 or network error | Per-card placeholder; retry on tap or when recycled into view (FR-018). |
| Species `count` grows past 1,025 (future games) | Ignored: only #1–#1025 are used, per spec FR-001. |
