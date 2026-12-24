# Ayan Play — Architecture & Design

## Stack and authoritative game state
The app uses React 19 and Vite on the client, Express and tRPC on the server, and MySQL through Drizzle. Manus OAuth identifies players. Protected tRPC procedures own wallet, round, refill, and blackjack-hand operations; the client displays server responses and does not determine payouts.

## Game routes
The lobby is `/`. Each of the ten game experiences has a stable, independently openable route under `/games/<game-id>` (Crash, Slots, Fishing, Wheel, Reaction, Roulette, Blackjack, Baccarat, Dice, Keno). The same shared game components render from the lobby and a direct URL. `client/public/manus-routes.json` documents all primary routes.

## Client structure
`client/src/pages/Home.tsx` hosts the lobby, wallet summary, history, and game route selection. `client/src/games/` contains the ten game screens and shared stake/card/result UI. `client/src/lib/sound.ts` provides optional Web Audio effects and mobile haptics. All player-facing strings and metadata are English-only.

## Visual design
Midnight neon arcade: deep indigo surfaces with emerald felt on table games, amber-gold accents for virtual points and wins, and rose accents for losses. The mobile layout uses a compact sticky balance header, a two-column game lobby, large touch targets, clear contrast, and focused game screens. Motion is crisp but restrained and honors reduced-motion preferences. The brand is confident, clear, and transparent: “Ayan Play — play for virtual points, just for fun.”

## Boundaries
This is a game-like virtual-points simulation, not a real-money gambling product. It has no deposits, withdrawals, cash conversion, or redeemable prizes. Audio and vibration are optional browser capabilities and may be unavailable on some devices.
