# Online campaigns

Choose **Multiplayer** on the opening main menu, or **Menu → Multiplayer**
inside a solo campaign, on the public game or a compatible Android build.
Create a room, choose your name and nation, and share its ten-character code.
The host starts when 2–6 players have joined. Unclaimed nations remain computer
controlled. Each player needs their own browser profile or device.

All players plan simultaneously. End turn saves and locks your orders; **Change
my orders** unlocks them while another player is still planning. Once everybody
is ready, the server resolves these stages in order:

1. Each recipient answers their diplomatic offers.
2. Independent battles run concurrently. Human opponents share one battlefield
   with simultaneous deployment and alternating combat turns. Auto battle only
   takes over the army whose player enabled it. **Instant result** commands both
   armies, so it needs every human in that battle to ask for it; the requester
   can cancel until the other agrees, and a human facing a computer army decides
   alone. The **Battles: automatic** setting asks automatically once per battle.
   The client offers this only when the room server reports support, so it stays
   hidden until a compatible Sites backend is deployed.
   Both participants acknowledge the result. Battles sharing a nation retain
   their initiative order.
3. Players handle their own trade offers. Competing buyers retain the existing
   priority and stock limits; independent offers can be answered concurrently.
4. Production, deliveries, consumption and research resolve once, then everybody
   enters the next turn together.

A waiting screen appears when you have finished your decisions. Campaigns wait
for disconnected players; there is no automatic takeover, timer or forced turn.
Naval battles still use the existing automatic naval resolver. Convoy
interceptions settle after trade without moving the fleets a second time.

## Saves, access and limitations

Online rooms are saved on the server after every accepted action. After reloading
the same browser or app, choose **Multiplayer → Rejoin saved room** to resume
your seat, including during battles. A command whose
response is lost is retried with the same identifier and cannot be charged twice.
The room code permits joining an unstarted lobby, not taking an existing seat.

The browser/app stores a private random seat key. Keep that browser's data:
clearing it loses access to the seat. Cross-device seat recovery,
passwords/accounts, matchmaking and importing solo campaigns are not implemented.

A player who has to leave can open **Room → Resign · the computer plays my nation**.
The host can do the same for an absent player (**Hand … to the computer**), so the
room never waits for someone who has gone. Both ask for confirmation and cannot be
undone. The nation's waiting peace and alliance offers are answered as the computer
would answer them; from then on the computer plans, fights, trades and answers calls
to war for it, with the historical ministers every computer power starts with. Its
handicap stays. When every seat has resigned the room ends. Leaving the screen keeps your seat and
returns to the main menu, where you can continue your separate local solo game.
Online room data is not a solo export.

Online play sends your chosen name, nation and commands to the hosted service.
Room records contain campaign state and hashed seat keys. Other players receive
their own decisions and a filtered game view; another player's orders, cash,
research queue and undiscovered deposits are not sent. The service retains room
records; automated room expiry/deletion is not implemented. A hashed connection
address and daily count limit room creation. No ads or analytics SDK is added.
Single-player campaigns remain local and playable offline.

## Development and deployment

Use Node 24 for the SQLite preview, and install the locked development dependencies:

```sh
npm ci
npm run build:web
npm run multiplayer:dev
```

Open `http://127.0.0.1:8786` in separate browser profiles. SQLite state is kept
under ignored `work/multiplayer/`; only `dist/` is served. `npm run test:multiplayer`
runs room, authorization, trade, diplomacy and shared-battle rules checks.
`npm run test:multiplayer:browser` requires that preview and Chrome/Playwright;
set `CHROME_BIN` if needed. `scripts/test-multiplayer-battle.mjs` additionally
loads an isolated test battle into that local SQLite database. It is never a
production API or a campaign-file editor.

The public service uses `deploy/multiplayer-worker.mjs`, bundled with the same
canonical rules as the client. `server/schema.ts` and the generated Drizzle
migrations define its D1 storage. Writes use compare-and-swap revisions, seat
authentication, command sequencing and ordinary rules validation. Clients cannot
submit replacement game states. API responses bypass the offline service worker.

GitHub main still automatically publishes the browser runtime. **Server/rules
changes also require a Sites deployment** of the bundled backend; GitHub Pages
cannot run the room server. Use the existing Site's supported source workflow,
then `node scripts/prepare-site.mjs <opened-site-checkout>` and package/deploy it.
Deploy a compatible backend before publishing a client that needs it. Preserve
the existing Site ID, public URL, migration history and database. Backend source
is authored here, never directly in the generated deployment checkout.

## Hosting a game on your own computer

Free alternative to the Sites backend, with no per-request time limit. Needs Node 24
and cloudflared (`winget install Cloudflare.cloudflared`). Run:

```
npm run multiplayer:host
```

It starts the room server (rooms are kept in `work/multiplayer-host`) and a free
Cloudflare quick tunnel, waits until the tunnel's address really answers (looked up through
Cloudflare's 1.1.1.1, replacing a tunnel that does not answer within two minutes) and prints
an invite link for the public play page, of the form
`…chatgpt.site/?server=https://<name>.trycloudflare.com/`. Everyone, host included,
opens that link; the room screen then shows an invite link with the room code filled in.
Keep the window open for the whole game. On Windows the command asks the computer not to
sleep while it runs (a closed laptop lid still sleeps): a sleeping computer loses the
tunnel, and Cloudflare forgets the address while cloudflared keeps running. The command
checks the address every minute; after three failed checks, or if the tunnel drops, it
starts a new one and prints a new link. Seats are kept, because the seat key
stays with the public page and only the server address changes. `?server=public`
returns a browser to the public server. Only `*.trycloudflare.com` and local addresses
are accepted as servers; the room server accepts the public page as an origin only when
`MULTIPLAYER_ORIGINS` lists it, which the host command does. The Android app still
uses the public server. Players rejoin after a new link with Multiplayer → Rejoin saved
room. Battles advance only while at least one player's page polls the room, and browsers
slow pages in background tabs, so keep the game tab in front during battles.

### Players on the same Wi-Fi (no tunnel)

Quick tunnels often fail to connect on this PC's connection (four in a row on
18 December 2026). For phones, tablets and laptops on the same Wi-Fi, run instead:

```
npm run multiplayer:lan
```

It serves the game and the room server from this computer on port 8787, using the same
room store as `multiplayer:host` (run one or the other), keeps Windows awake, and prints
the address to open, such as `http://10.10.45.135:8787/`. Everyone opens that address
itself, not the public page. Windows must allow incoming connections on that port once,
from an administrator PowerShell:

```
New-NetFirewallRule -DisplayName "Imperial Ambitions LAN (8787)" -Direction Inbound -Protocol TCP -LocalPort 8787 -Profile Private -Action Allow
```

The page is plain http, so the browser treats it as insecure: there is no offline
cache, and order ids fall back from `crypto.randomUUID` to random bytes. The room server
accepts a private (10.x, 172.16–31.x, 192.168.x) address as the page's own origin only
in this mode (`MULTIPLAYER_LAN=1`). Players on other networks still need the tunnel or
the public server.

## Verification limits

Automated checks cover six human seats, separate order ownership, locked orders,
human diplomatic responses, conflicting trade stock, independent battle queues,
shared alternating combat, result barriers, naval delivery interception,
serialization and concurrent API joins. Two isolated browser contexts exercise
lobby/start, research, menus, next-turn waiting and reconnect; a separate shared
battle exercises both human interfaces and auto-battle consent.

This is an online playtest feature. A physical Pixel session, sustained internet
disconnect testing, six real devices and a complete multiplayer campaign remain
to be checked. Passing these tests does not establish app-store readiness.
