# Ayan Play — Requirements

## Product
A polished, mobile-first virtual-points arcade for an international audience. The complete player-facing interface is English-only. It offers 32 distinct, independently playable game modes with real-world-inspired rules and more tactile, staged gameplay feedback. The lobby has quick game search, category filters, and a bet-slip/history drawer. All balances and payouts are virtual points with no monetary value. The app itself never collects, holds, or pays out real money automatically and there is no cash conversion or redeemable prize. A manual review-request form lets a player record a deposit/withdrawal reference (TrxID) for the owner to check in their own payment app; points move only after owner approval.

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
- `/games/mines` — 5×5 Mines with cash-out multiplier and mine reveal.
- `/games/plinko` — 12-row Plinko with bin multipliers.
- `/games/dragontiger` — Dragon Tiger single-card duel.
- `/games/andarbahar` — Andar Bahar joker-sequence duel.
- `/games/teenpatti` — Teen Patti three-card showdown.

## Wallet and game rules
New players receive a configurable starting balance of virtual points. Stake validation, game outcomes, payouts, and balance changes are server-authoritative and atomic: stakes are debited with a balance-guarded relative update, each settled round (debit + credit + history) commits in one transaction, and the daily refill is a compare-and-set on (not refilled today AND below threshold), so switching games, reloads, double-clicks, or retries cannot double-count, double-spend, or destroy a balance. Stakes are integer virtual points within the configured min/max limits, capped by balance; balances cannot be negative. Each settled round is saved to player history. A configurable daily refill is available once per calendar day when balance is below the configured threshold. Blackjack hands persist so an interrupted hand can be resumed.

## Manual deposit/withdraw review requests
- A signed-in player can submit a DEPOSIT or WITHDRAW request with channel (bKash, Nagad, Rocket, bank, card, other), a whole-point amount (10–1,000,000), and a TrxID/reference. The request is stored as PENDING and the balance does not change.
- References are normalized (spaces/hyphens removed, upper-case) and globally unique: a duplicate TrxID is blocked with a clear error. No personal number, PIN/OTP, password, card number, or document data is requested or stored; the form warns players never to enter those.
- Only the owner/admin can approve or reject, from `/admin`. Review is an atomic compare-and-set (PENDING → APPROVED/REJECTED) in one transaction with the wallet delta, an append-only ledger entry, and an immutable audit row. A second approve/reject of the same request is rejected. Approving a withdrawal the player can no longer cover fails and leaves the request PENDING for the owner to reject.
- Players can list their own requests and approved ledger entries. Points remain virtual demo points with no cash value, redemption, or automatic money movement.

## Owner-only Admin Panel
- A stable `/admin` route is available only to the site's owner/admin account; server procedures enforce authorization independently of the UI.
- The panel can configure starting points for new accounts, minimum/maximum stake, daily refill amount/threshold, Fishing session duration, client-side animation speed, and a published profit factor applied to winning profit portions.
- The panel also lists manual payment requests (filterable by PENDING/APPROVED/REJECTED) with approve/reject actions and shows the recent audit trail.
- Settings are persisted server-side, strictly bounded, validated again by game procedures, and visible to players before they play. Existing balances are not retroactively changed; open rounds use their captured settings.
- The public profit factor scales virtual-point profit only; it does not alter random outcomes, target players, change odds, or affect push/refund amounts. All player-facing paytable/rule disclosures must make the factor clear.
- Settings changes show their update time and administrator attribution. Only the owner may change them; there is no hidden outcome or player-targeting control.
- The number “16” from the prior request was a transcription mistake, not a requested value or setting.

## UX and accessibility
English-only interface, clear virtual-points disclosure, mobile-first layout, independent game routes, accessible labels and touch controls, optional sound/vibration feedback, and 18+ entertainment notice. Sound starts only after user interaction. Motion should respect reduced-motion preferences; animation-speed controls affect presentation only, never game outcomes.

## Auth and hosting
Manus OAuth is used for player accounts via the platform webdev.v1 contract: the browser starts at the platform portal `/app-auth` (or `/api/oauth/start` for Google/Microsoft/GitHub), the callback verifies a one-time `__Host-` state nonce cookie before exchanging the code server-side, and the app session uses the `webdev_app_session` cookie (`HttpOnly; SameSite=None; Secure`, one year) validated with HS256 against `MANUS_JWT_SECRET` and `MANUS_PROJECT_ID`. Required environment: `MANUS_PROJECT_ID`, `MANUS_JWT_SECRET`, `MANUS_OAUTH_API_URL`, `MANUS_OAUTH_PORTAL_URL`, `DATABASE_URL`, and `OWNER_OPEN_ID`. Protected server procedures gate wallet, gameplay, and payment requests; admin procedures additionally require the server-derived admin role. The owner account receives the site admin role from the configured owner identity; no client-provided role can grant access.

## Demo lobby (/demo) — virtual-points only

A responsive demo lobby at `/demo` showcases account/demo features with no real-money deposit, withdrawal, or betting logic: username/password sign-up and login with session management (existing `auth.register`/`auth.login`/`auth.me`/`auth.logout`, passwords hashed server-side, `passwordHash` never sent to the browser), a profile card with virtual play-money balance, Daily Check-In + promo-card UI states (demo points only), a searchable/filterable game-card grid for all 32 games with favorites persisted in `localStorage` plus loading/empty states, a filterable virtual-coin ledger table (All/Wins/Losses/Pushes from `games.history`), and a live `/api/health` status pill with recheck. Configuration remains environment-variable driven (`.env.example`: `DATABASE_URL`, `ADMIN_USERNAME`, `MANUS_JWT_SECRET`, optional Manus OAuth vars, `PORT`); no hardcoded secrets and no payment bypass exist in the client.
