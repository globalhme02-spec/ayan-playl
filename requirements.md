# Ayan Play — Requirements

## Product
Virtual-points-only arcade lobby with 10 distinct playable games. No real money: no deposit, withdrawal, cash conversion, payment collection, or redeemable prizes. "Payout" = virtual points returned to wallet.

## Games (real rules, server-determined results)
1. **Crash** — multiplier rises; cash out before crash. Crash point from house-edge formula (min 1.00x).
2. **Slots** — 3 reels, weighted symbols, paytable, any-pair small win.
3. **Fishing** — tap moving fish; each hit pays points by fish value; timed round.
4. **Spin Wheel** — 12-segment wheel with multipliers, weighted spin.
5. **Reaction Arcade** — wait for green, tap fast; faster = bigger multiplier.
6. **European Roulette** — single zero 0–36; bet red/black/even/odd/1-18/19-36 (1:1), dozen (2:1), straight number (35:1).
7. **Blackjack 21** — Hit/Stand, dealer stands on all 17s, blackjack pays 3:2, interrupted-hand recovery (resume open hand from server state).
8. **Baccarat Punto Banco** — Player/Banker/Tie bets; proper third-card tableau; banker win pays 5% commission (0.95x net), tie 8:1.
9. **Dice Under/Over 7** — two dice; bet Under 7 / Over 7 / Exactly 7 (push = stake back on 7 for under/over).
10. **Keno 40** — pick 1–5 numbers from 1–40; 10-number draw; paytable by picks × matches.

## Wallet & rules
- Shared virtual-points wallet per logged-in user; new users start with 1,000 points.
- Stake, result, payout, balance all determined server-side (tRPC mutations). Client never computes payout.
- Stake validated: integer 10–10,000, ≤ balance. Balance never goes negative.
- Daily refill: +500 points once per calendar day when balance < 500 (server-enforced, stored lastRefillDate).
- Every settled round recorded in history (game, stake, payout, net, detail, time).
- Blackjack open hand persisted server-side so a refresh/interruption can resume it.

## UX
- Mobile-first dark casino lobby; Bengali + English mix matching source doc tone (UI primary Bengali labels with English game names).
- Lobby grid of 10 games, balance header, history tab, rules sheet per game.
- Age note: virtual points only, no real-money gambling. 18+ entertainment notice.

## Auth
Manus OAuth via platform (protectedProcedure). Guest preview shows lobby with "login to play" gate where API requires auth — protected procedures enforce server-side.
