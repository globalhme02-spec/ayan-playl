# Ayan Play — Requirements

## Product
A polished, mobile-first virtual-points arcade for an international audience. The complete player-facing interface is English-only. It offers 10 distinct, independently playable game modes with real-world-inspired rules. No real money, deposits, withdrawals, cash conversion, payment collection, or redeemable prizes. All balances and payouts are virtual points with no monetary value.

## Games and direct routes
- `/games/crash` — Crash: rising multiplier and timed cash-out.
- `/games/slots` — three-reel weighted slots with a defined paytable.
- `/games/fishing` — timed fish-catching arcade round.
- `/games/wheel` — 12-segment multiplier wheel.
- `/games/reaction` — reaction-time challenge with server-calculated tiers.
- `/games/roulette` — European single-zero roulette, 0–36.
- `/games/blackjack` — Blackjack 21, Hit/Stand, dealer stands on 17, 3:2 natural payout, recoverable interrupted hand.
- `/games/baccarat` — Punto Banco with third-card rules and banker commission.
- `/games/dice` — two-dice Under/Over/Exactly 7; 7 pushes Under/Over bets.
- `/games/keno` — choose 1–5 numbers from 1–40; draw 10 numbers with a defined paytable.

## Wallet and game rules
New players receive 1,000 virtual points. Stake validation, game outcomes, payouts, and balance changes are server-authoritative. Stakes are integer virtual points from 10 to 10,000, capped by balance; balances cannot be negative. Each settled round is saved to player history. A daily +500-point refill is available when balance is below 500, once per calendar day. Blackjack hands persist so an interrupted hand can be resumed.

## UX and accessibility
English-only interface, clear virtual-points disclosure, mobile-first layout, independent game routes, accessible labels and touch controls, optional sound/vibration feedback, and 18+ entertainment notice. Sound starts only after user interaction. Motion should respect reduced-motion preferences.

## Auth and hosting
Manus OAuth is used for player accounts. Protected server procedures gate wallet and gameplay. The public website remains a virtual-points demo; it does not provide real-money gambling or cash redemption.
