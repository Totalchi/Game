# The server of Wardbound

A small Cloudflare Worker with one book (a Durable Object with SQLite, kept in the EU). It does two things, and only for players who said yes to them:

1. **Counting.** It keeps the newest diary of each player, so that the makers can see where people stop.
2. **The bell.** It sends one message when the bowl at the gate is empty, and one more two days later. Never between 22:00 and 9:00 on the clock of the player, and at most twice in 24 hours.

It runs on the free plan. When a limit of that plan is reached Cloudflare answers with an error instead of a bill, and the game goes on without the server.

## Switching it on (once, about ten minutes)

1. Make a free account at https://dash.cloudflare.com/sign-up. Stay on the free plan.
2. Open **Workers & Pages** once. Next to **Your subdomain**, choose a name that may be public, such as `totalchi`. Players can see this name, and Cloudflare may fill in something that is made from your own name.
3. Make a key: **My Profile**, **API Tokens**, **Create Token**, the template **Edit Cloudflare Workers**. Under *Account Resources* choose your account, under *Zone Resources* choose *All zones* of that account. Copy the token.
4. In this repository on GitHub: **Settings**, **Secrets and variables**, **Actions**, **New repository secret**. Make two:
   - `CLOUDFLARE_API_TOKEN`: the token from step 3.
   - `OWNER_KEY`: a password you make up yourself, at least 12 characters. It opens the page for the makers.
   - Only if you have more than one Cloudflare account: `CLOUDFLARE_ACCOUNT_ID`.
5. **Actions**, **Deploy WARDBOUND to GitHub Pages**, **Run workflow**.

After that the game asks players by itself, and the overview is at https://totalchi.github.io/Game/owner.html. Never put the token or the password in the repository or in a chat.

**Switching it off:** delete the secret `CLOUDFLARE_API_TOKEN` and run the workflow. The game then sends nothing any more. To wipe everything that was kept, delete the worker `wardbound` in Cloudflare.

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
