# Ayan Play — Architecture & Design

## Stack and authoritative game state
The app uses React 19 and Vite on the client, Express and tRPC on the server, and MySQL through Drizzle. Manus OAuth identifies players. Protected tRPC procedures own wallet, round, refill, and blackjack-hand operations; the client displays server responses and does not determine payouts. An additive Drizzle migration adds one durable global arcade-settings record with audit metadata. Server-side validation and settings lookup are authoritative for all economy and payout configuration.

## Game routes
The lobby is `/`. Each of the ten game experiences has a stable, independently openable route under `/games/<game-id>` (Crash, Slots, Fishing, Wheel, Reaction, Roulette, Blackjack, Baccarat, Dice, Keno). The same shared game components render from the lobby and a direct URL. The owner-only control surface is `/admin`; its tRPC operations use the existing `adminProcedure`. `client/public/manus-routes.json` documents all primary routes.

## Settings and admin trust boundary
A server-persisted settings service owns starting virtual points, min/max stake, refill amount/threshold, Fishing session duration, presentation animation speed, and a public profit factor. A public read endpoint returns only values intended for player disclosure; update/reset endpoints require the server-derived admin role and strict bounds. Server game procedures validate stakes and apply the current profit factor to profits, not stake refunds. Crash/Fishing sessions and persisted Blackjack hands capture the relevant settings at start so later edits cannot silently change an active round. Settings show the latest update time and actor. Outcome generation remains server-authoritative and un-targeted; no admin control can force a player's result or secretly alter odds.

## Client structure
`client/src/pages/Home.tsx` hosts the lobby, wallet/history, and game-route selection. `client/src/games/` contains the ten game screens, shared stake controls, public settings context, card/result UI, and game pacing helpers. Each mode has distinct stateful reveal feedback; animation controls affect presentation only. `client/src/lib/sound.ts` provides optional Web Audio effects and mobile haptics. The owner-facing settings screen is separate from the player lobby. All player-facing strings and metadata are English-only.

## Visual design
Midnight neon arcade: deep indigo surfaces with emerald felt on table games, amber-gold accents for virtual points and wins, and rose accents for losses. The mobile layout uses a compact sticky balance header, a two-column game lobby, large touch targets, clear contrast, and focused game screens. Motion is crisp but restrained and honors reduced-motion preferences. Each game uses clearer round stages, anticipation/reveal states, and outcome feedback while retaining the existing palette. The brand is confident, clear, and transparent: “Ayan Play — play for virtual points, just for fun.”

## Boundaries
This is a game-like virtual-points simulation, not a real-money gambling product. It has no deposits, withdrawals, cash conversion, payment collection, or redeemable prizes. Audio and vibration are optional browser capabilities and may be unavailable on some devices. Published settings and payout rules remain visible to players; hidden odds manipulation and player-targeted outcomes are not supported.
