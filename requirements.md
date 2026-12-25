# Ayan Play — Requirements

## Product
A polished, mobile-first virtual-points arcade for an international audience. The complete player-facing interface is English-only. It offers 10 distinct, independently playable game modes with real-world-inspired rules and more tactile, staged gameplay feedback. This is a virtual-points simulation only: no real money, deposits, withdrawals, cash conversion, payments, or redeemable prizes. All balances and payouts are virtual points with no monetary value.

## Games and direct routes
- `/games/crash` — Crash: rising multiplier, visible live trajectory, and timed cash-out.
- `/games/slots` — three-reel weighted slots with a defined, disclosed paytable and staged reel stops.
- `/games/fishing` — timed fish-catching arcade round with clear session timer and hit feedback.
- `/games/wheel` — 12-segment multiplier wheel with spin and locked result reveal.
- `/games/reaction` — reaction-time challenge with ready signal, false-start feedback, and server-calculated tiers.
- `/games/roulette` — European single-zero roulette, 0–36, with clear bet selection and spin reveal.
- `/games/blackjack` — Blackjack 21, Hit/Stand, dealer stands on 17, 3:2 natural payout, recoverable interrupted hand, and clear dealer reveal.
- `/games/baccarat` — Punto Banco with third-card rules, banker commission, and staged card reveal.
- `/games/dice` — two-dice Under/Over/Exactly 7; 7 pushes Under/Over bets, with a clear roll reveal.
- `/games/keno` — choose 1–5 numbers from 1–40; draw 10 numbers with a defined paytable and staged draw reveal.

## Wallet and game rules
New players receive a configurable starting balance of virtual points. Stake validation, game outcomes, payouts, and balance changes are server-authoritative. Stakes are integer virtual points within the configured min/max limits, capped by balance; balances cannot be negative. Each settled round is saved to player history. A configurable daily refill is available once per calendar day when balance is below the configured threshold. Blackjack hands persist so an interrupted hand can be resumed.

## Owner-only Admin Panel
- A stable `/admin` route is available only to the site's owner/admin account; server procedures enforce authorization independently of the UI.
- The panel can configure starting points for new accounts, minimum/maximum stake, daily refill amount/threshold, Fishing session duration, client-side animation speed, and a published profit factor applied to winning profit portions.
- Settings are persisted server-side, strictly bounded, validated again by game procedures, and visible to players before they play. Existing balances are not retroactively changed; open rounds use their captured settings.
- The public profit factor scales virtual-point profit only; it does not alter random outcomes, target players, change odds, or affect push/refund amounts. All player-facing paytable/rule disclosures must make the factor clear.
- Settings changes show their update time and administrator attribution. Only the owner may change them; there is no hidden outcome or player-targeting control.
- The number “16” from the prior request was a transcription mistake, not a requested value or setting.

## UX and accessibility
English-only interface, clear virtual-points disclosure, mobile-first layout, independent game routes, accessible labels and touch controls, optional sound/vibration feedback, and 18+ entertainment notice. Sound starts only after user interaction. Motion should respect reduced-motion preferences; animation-speed controls affect presentation only, never game outcomes.

## Auth and hosting
Manus OAuth is used for player accounts. Protected server procedures gate wallet and gameplay. The public website remains a virtual-points demo; it does not provide real-money gambling or cash redemption. The owner account receives the site admin role from the configured owner identity; no client-provided role can grant access.
