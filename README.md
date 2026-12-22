# WARDBOUND

An idle creature RPG for phone and desktop. Your team fights by itself; you block on the beat to make it far stronger, and your sanctuary keeps earning while you are away.

**Play:** https://totalchi.github.io/Game/

## How to play

- A ring closes in on a ward button. Tap that button when the ring lands.
- Spend essence on the big button below the wards, or in the Creatures and Sanctuary tabs.
- The bar in the scene shows your current goal. Tap it to go there or to claim it.
- Keyboard: `1` to `4` or `A S D F` for wards, `Space` for Surge.

On iPhone, choose Share, then Add to Home Screen to play full screen.

## Development

```bash
npm ci
npm run dev      # local server
npm test         # unit tests and balance check
npm run build    # type check and production build in dist/
```

Every push deploys to GitHub Pages. See [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) for rules and structure. `docs/archive` describes the earlier version of the game.

Font: Baloo 2 (OFL). Icons: Lucide (ISC). Licences are in `public/licenses.txt`. All other art, sound and writing is original.
