# WARDBOUND

A turn-based creature RPG for phone and desktop. You choose who does what, and your timing decides how well it works. Between fights you lay out a sanctuary that makes your team stronger.

**Play:** https://totalchi.github.io/Game/

**Beatstiary**, a separate small game about warding off creatures in time with the music: ten nights, a gatehouse to build, eleven songs, sixty creatures to win over, and a night of today for everybody: https://totalchi.github.io/Game/night.html. Rules, numbers and what it is for: [docs/NIGHT.md](docs/NIGHT.md).

## How to play

- **Attack:** pick a creature and a move. Tap the button again when the ring lands on it for more damage.
- **Defend:** above each Wraith you see what it will do. When it strikes, tap the ward of that element when the ring lands. A Perfect takes no damage and hits back.
- **Combine:** every hit leaves a mark. Hit it with another element for a reaction.
- **Break:** hits a Wraith fears remove its guard. Without guard it loses its turn and takes double damage.
- **Vary:** light moves build up strength, heavy moves spend it, and each creature has a trick for the right moment. Some Wraiths have a trait, such as Plated or Nimble, that needs another answer.
- **Build:** tap a plot in the sanctuary. Neighbours and workers change what a building gives.
- **Hold the gate:** every few hours somebody stands before the sanctuary. Ward them off in time with the music, or fight them turn by turn. When the gate gets easy, swear a vow: harder, and worth more.
- **Catch:** some Wraiths still have their colour. They look out of the grass beside the road: tap there to see at which stage they wait. Bring one low, then time three rings to bind it.
- **Meet people:** the campfire in the sanctuary is where they talk, trade and hand out work. Creatures you fight beside remember who they were.
- **Learn:** behind the question mark is a full tutorial in twelve short chapters that teaches everything in a practice game. It also explains every screen, has ten exercises, and lets you look things up.
- **Listen:** the whole story is spoken. The story book can read a chapter to you.
- **Write to a friend:** send three of your creatures and a rule as a link. They fight them with three of their own, on equal terms, and answer.
- **Come back for:** splits in the road, bounties, a second night after stage 60, and a new Long Watch every week.
- **Keyboard:** `A S D F` or `1` to `4` for moves and wards, the arrows or `Tab` for the target, `E` to end the turn, `1` to `5` for the pages. The keys are printed on the buttons.

On iPhone, choose Share, then Add to Home Screen to play full screen. After one visit the game opens without a connection; under Settings you can take voices and music along as well.

## Development

```bash
npm ci
npm run dev      # local server
npm test         # rules, saves and simulated players
npm run build    # type check and production build in dist/
```

Every push deploys to GitHub Pages. A small server for counting and notifications is optional and runs on Cloudflare, see [server/README.md](server/README.md). See [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) for rules and structure. `docs/archive` describes earlier versions.

Letters: Jersey 10 and Jersey 20 (OFL). Licences are in `public/licenses.txt`. The voices were made with Kokoro (Apache 2.0) and the instruments come from FluidR3 GM (MIT). All other art, music and writing is original.
