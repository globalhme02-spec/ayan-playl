# Ayan Play — Architecture & Design

## Stack
- Web app (web-db-user template): React 19 + Vite client, Express + tRPC server, MySQL via Drizzle.
- Auth: Manus OAuth (platform), `protectedProcedure` for wallet/game mutations.
- State: `wallets` (balance, last refill), `game_rounds` (history), `blackjack_hands` (open-hand recovery). All in MySQL.

## Server logic (`server/games/engine.ts`)
Pure, testable game functions: RNG helpers, crash point, slots spin, wheel spin, roulette, blackjack hand math + dealer play, baccarat tableau, dice, keno paytable, reaction multiplier. Routers validate stake, debit/credit wallet in transactions, record rounds. Blackjack hit/stand endpoints operate on persisted hand state.

## Client (`client/src`)
- `pages/Home.tsx` — lobby + wallet header + history + daily refill.
- `games/` — one component per game, shared `StakeBar` and `GameShell`.
- Dark neon casino theme, mobile-first, Bengali/English labels.

## Design
- **Movement:** Midnight neon arcade — deep indigo felt, gold accents, glowing chips.
- **Principles:** Felt-dark surfaces, gold = points/money moments, big tappable controls, instant result feedback.
- **Color:** Indigo-950 background, emerald felt tables, amber-400 gold for balance/wins, rose for losses.
- **Layout:** Sticky balance header, 2-col game grid on mobile, bottom history sheet.
- **Signature:** Gold coin balance pill, glowing win banners, felt-green table cards.
- **Typography:** System rounded sans, bold tabular numbers for balance/multipliers.
- **Brand essence:** "Ayan Play — খেলো, জিতো পয়েন্ট, মজা করো" (play, win points, have fun — virtual only).
- **Signature color:** Amber gold `#f59e0b` on deep indigo.
