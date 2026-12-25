# The server of Wardbound

A small Cloudflare Worker with one book (a Durable Object with SQLite, kept in the EU). It does two things, and only for players who said yes to them:

1. **Counting.** It keeps the newest diary of each player, so that the makers can see where people stop.
2. **The bell.** It sends one message when the bowl at the gate is empty, and one more two days later. Never between 22:00 and 9:00 on the clock of the player, and at most twice in 24 hours.

It runs on the free plan. When a limit of that plan is reached Cloudflare answers with an error instead of a bill, and the game goes on without the server.

## Switching it on (once)

Cloudflare is connected to this repository (Workers & Pages, the worker `wardbound`). After every push it reads `wrangler.jsonc` in the main folder and puts the server online by itself. No key of Cloudflare is kept on GitHub.

1. A free account at https://dash.cloudflare.com/sign-up. Stay on the free plan.
2. **Workers & Pages**, **Create application**, choose this repository, project name `wardbound`, and leave the commands as they are: `npm run build` and `npx wrangler deploy`. Leave *Protect with Cloudflare Access* off, or the game cannot reach the server.
3. **Workers & Pages**, **Your subdomain**: choose a name that may be public, such as `totalchi`. Players can see it, and Cloudflare may fill in something that is made from your own name.
4. Open the worker `wardbound`, **Settings**, **Variables and Secrets**, **Add**. Type **Secret**, name `OWNER_KEY`, and as value a password you make up yourself, at least 12 characters. It opens the page for the makers.
5. Put the address of the worker, `https://wardbound.<name>.workers.dev`, in `server/address.txt` and push. The address is not a secret. The password is: never put it in the repository or in a chat.

After that the game asks players by itself, and the overview is at https://totalchi.github.io/Game/owner.html. The last step of the build job on GitHub says whether the server answers.

**Switching it off:** empty `server/address.txt` and push. The game then sends nothing any more. To wipe everything that was kept, delete the worker `wardbound` in Cloudflare.

## The doors

All of them take a `POST` with a letter in JSON, only from the game's own address, and at most 12 KB.

| Door | Letter | What it does |
|---|---|---|
| `/count` | `id`, `code` | Replaces the diary of this player |
| `/tell` | `code` | Keeps a letter to the makers, not tied to a player |
| `/key` | | Gives the public key for the bell |
| `/bell` | `sub`, `tz`, `left` | Sets the bell, or takes it back when `left` is missing |
| `/forget` | `id`, `endpoint` | Wipes the diary, the bell, or both |
| `/see` | `key` | The book, for whoever has the password |

## What keeps it safe

- Everything that comes in is read by the same code that reads a pasted diary (`src/core/journey.ts`), so an unknown field never reaches the book.
- The random number of a player and the address of a browser are only kept as a hash or, for the bell, as the address itself, because it cannot ring without it. Internet addresses are only in memory, for ten minutes, to stop machines that keep knocking.
- The bell only writes to the services of Apple, Google, Mozilla and Microsoft.
- There are limits on new players, letters and tries for each address, and on the size of the book.
- What nobody touched for 180 days is thrown away, every day.
- The keys that sign the messages are made by the server itself and never leave it.

What it cannot do: stop somebody who makes up diaries by hand. The numbers are for learning, not for prizes.

## Working on it

```bash
cd server
npm ci --ignore-scripts
npm run check    # types
npm run try      # starts the server here and tries every door, with a made-up phone that opens the messages
npm run dev      # the server at http://localhost:8799
SERVER_URL=http://localhost:8799 npm run dev   # in the main folder: the game, talking to it
```
