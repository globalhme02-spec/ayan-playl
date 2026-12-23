# Ayan Play — সম্পূর্ণ সেটআপ স্ক্রিপ্ট (v0 + Manus)

এই ফাইলটা দুই ভাগে কাজ করে:

- **ভাগ ১ — v0-তে বসানোর প্রম্পট:** v0.app-এ নতুন চ্যাট খুলে নিচের প্রম্পটটা হুবহু কপি করে পাঠান। v0 দিয়ে সুন্দর সামনের পেজ (লবি + গেম UI) তৈরি হবে।
- **ভাগ ২ — আসল খেলার সেটআপ (Manus):** আসল লগইন, পয়েন্ট ওয়ালেট, গেমের হিসাব — এগুলো v0 দিতে পারে না, তাই সেগুলো Manus-এই তৈরি আছে। নিচে ধাপে ধাপে লেখা আছে কীভাবে লাইভ করবেন।

> ⚠️ সত্যি কথাটা আগে জেনে নিন: v0 শুধু ফ্রন্টএন্ড (দেখার পেজ) বানায়। ডাটাবেস, লগইন, পয়েন্ট সেভ — এগুলোর জন্য সার্ভার লাগে। v0-তে শুধু UI হবে; আসল খেলা চলবে Manus সেটআপ থেকে। দুটো মিলিয়েই সম্পূর্ণ গেমিং অভিজ্ঞতা পাবেন।

---

## ভাগ ১: v0 প্রম্পট (হুবহু কপি করুন)

### 🔥 প্রফেশনাল সংস্করণ (Real-game feel) — এটা ব্যবহার করুন

```
Build "Ayan Play" — a professional, international-standard virtual-points casino arcade that feels EXACTLY like a real mobile casino game (Stake / 1xBet style UI), but 100% virtual points. NO real money, NO deposit, NO withdrawal, NO cash-out anywhere.

Language: Bengali (বাংলা) UI with English game names. Mobile-first, dark neon theme.
Colors: deep indigo bg #0b1026, emerald felt tables, gold #f59e0b for balance/wins, rose for losses.

REAL-GAME FEEL (must have):
- Animated balance counter that counts up/down smoothly.
- Win celebration: coin rain animation (coins falling) + "BIG WIN" banner + confetti on big wins.
- Sound effects via WebAudio: click, coin, win jingle, lose tone. Vibration on mobile wins.
- Slot reels spin with blur then stop one-by-one with a bounce.
- Wheel spins with easing and a pointer.
- Crash: rocket rises while multiplier grows, green cashout button pulses.
- Cards flip/deal animation for Blackjack/Baccarat.
- Buttons have press scale animation, disabled states, loading spinners.
- Toast notifications for wins/losses in Bengali.
- Recent big wins ticker under header.
- Smooth page transitions, skeleton loading.

Header (sticky, blurred): gold "A" logo, "Ayan Play", subtitle in Bengali "virtual points arcade, no real money",
gold coin pill with animated balance, history icon, gold Login button (Bengali label).

Welcome hero: gradient card, gamepad emoji, Bengali welcome title, big gold button "Login and get 1000 points" (Bengali).

Lobby: 2-col grid, 10 rich cards (icon, EN name, BN name, description, gold tag, Play pill):
Crash (HOT), Slots 200x, Fishing 30s, Spin Wheel 25x, Reaction 5x,
European Roulette 35:1, Blackjack 21 3:2, Baccarat 8:1, Under/Over 7 4:1, Keno 40 600x.

Every game page:
- Shared StakeBar: Bengali stake label, minus/plus buttons, big amount input, chips 10/25/50/100/250/500 + red MAX.
- Big primary button h-14 rounded-2xl with gradient.
- Result banner (green win / red loss) + coin rain on wins over stake.

Screens:
- Crash: huge growing multiplier, rocket, live payout preview, pulsing cashout.
- Slots: 3 white reel boxes, fruit/gem/7 symbols, one-by-one stop.
- Fishing: animated sea with swimming fish, tap to catch, +points floaters, 30s timer bar.
- Wheel: conic-gradient 12-segment wheel (0x, 0.5x, 1.5x, 2x, 3x, 5x, 10x, 25x), gold rim, center logo.
- Reaction: full tap zone red to green, ms display, multiplier tiers.
- Roulette: emerald felt, pocket circle 0-36 (green/red/black), number grid, dozen/even-money bets.
- Blackjack: green felt, face-down dealer card, Hit/Stand, total badges.
- Baccarat: Player/Banker/Tie bets, mod-10 badges, third-card auto.
- Dice: big dice faces with rolling shake, Under/Exactly/Over 7.
- Keno: 1-40 pick grid (max 5), sequential ball draw reveal, match glow.

Footer in Bengali: virtual points only, no real-money betting, 18+ entertainment.
Bottom nav (mobile): Home | Games | History | Profile (Bengali labels).
Make it pixel-polished, professional, international quality. Bengali copy everywhere.
```

### আগের সাধারণ প্রম্পট (ব্যাকআপ)


```
Build "Ayan Play" — a mobile-first virtual-points casino arcade lobby (Bengali UI, dark neon theme).
100% virtual points only. NO real money, NO deposit, NO withdrawal, NO cash conversion anywhere in the UI.

Design: deep indigo background (#0b1026), gold (#f59e0b) accents, rounded-3xl cards, big tappable buttons.
Language: Bengali (বাংলা) labels with English game names. Font: rounded bold sans.

Header (sticky): "A" logo, title "Ayan Play", subtitle "ভার্চুয়াল পয়েন্ট আর্কেড · কোনো আসল টাকা নয়",
gold coin pill showing balance (e.g. 1,000 পয়েন্ট), history icon button, Login button ("লগইন").

Welcome card: "Ayan Play-এ স্বাগতম!" with a big gold button "লগইন করে ১,০০০ পয়েন্ট নিন".

Lobby grid: 2 columns on mobile, 10 game cards. Each card: emoji icon, game name, Bengali name,
short Bengali description, gold tag (e.g. HOT, 200x, 35:1), and a "খেলুন →" pill button.
Games:
1. Crash 🚀 (HOT) — বেড়ে ওঠা মাল্টিপ্লায়ার, সময়মতো ক্যাশ আউট
2. Slots 🎰 (200x) — ৩টি সিম্বল মিলিয়ে বড় জয়
3. Fishing 🎣 (30s) — চলমান মাছে ট্যাপ করে পয়েন্ট
4. Spin Wheel 🎡 (25x) — ১২ সেগমেন্টের চাকা
5. Reaction Arcade ⚡ (5x) — কত দ্রুত ট্যাপ করতে পারেন
6. European Roulette 🎡 (35:1) — single-zero 0–36
7. Blackjack 21 🃏 (3:2) — Hit / Stand
8. Baccarat 🎴 (8:1) — Punto Banco
9. Under / Over 7 🎲 (4:1) — দুই ডাইস
10. Keno 40 🔢 (600x) — ১–৪০ থেকে নম্বর বাছুন

Each game page needs:
- A shared "StakeBar": label "বেট পয়েন্ট (STAKE)", minus/plus buttons, amount input,
  preset chips 10/25/50/100/250/500 and a red MAX button.
- A big primary action button (h-14, rounded-2xl).
- A result banner area (green for win, red for loss).

Game-specific screens:
- Crash: big multiplier counter (1.00x growing), rocket emoji, green "ক্যাশ আউট" button while running.
- Slots: 3 reel boxes with fruit/gem/7 emojis, big "স্পিন করুন" button.
- Fishing: blue sea area with moving fish emojis (🐠🐟🐡🦈🐳), 30s timer, earnings counter.
- Spin Wheel: circular conic-gradient wheel with 12 labeled segments (0x, 0.5x, 1.5x, 2x, 3x, 5x, 10x, 25x), pointer on top.
- Reaction: full-width tap zone — red "অপেক্ষা করুন", turns green "এখন ট্যাপ করুন!", shows ms result.
- Roulette: felt-green table, winning pocket circle (0 green / red / black), number grid 0–36, bet buttons (লাল/কালো/জোড়/বেজোড়/ডজন).
- Blackjack: green felt table, dealer hand (one card face-down) vs player hand, white playing cards, Hit/Stand buttons, total badges.
- Baccarat: Player/Banker hands with mod-10 value badges, bet buttons প্লেয়ার/ব্যাংকার/টাই.
- Dice: two big dice faces (⚀–⚅), total display, Under 7 / Exactly 7 / Over 7 buttons.
- Keno: number grid 1–40 (tap to pick up to 5), drawn balls row, match counter.

Footer note: "Ayan Play সম্পূর্ণ ভার্চুয়াল পয়েন্টের গেম — আসল টাকার বাজি নেই। 18+ বিনোদনের জন্য।"

Make it fully responsive (mobile-first), smooth animations (spin, bounce, pulse), and polished.
Do NOT add any payment, deposit, wallet-withdraw, or prize-redemption UI.
```

v0-তে এই প্রম্পট পাঠালে লবি + ১০ গেমের সম্পূর্ণ UI তৈরি হয়ে যাবে। ডিজাইন পছন্দ না হলে v0-তে লিখুন: *"Make the cards more neon, gold accents stronger"* — এভাবেই ঘষামাজা করে নিন।

---

## ভাগ ২: আসল খেলার সেটআপ (Manus-এই তৈরি আছে)

আসল গেমিং সিস্টেমটা এই প্রজেক্টেই তৈরি করা আছে:

| অংশ | কী আছে |
|---|---|
| লগইন | Manus OAuth — লগইন করলেই ১,০০০ ফ্রি পয়েন্ট |
| ওয়ালেট | সার্ভার-সাইড ব্যালান্স (MySQL) — পেজ রিলোড/ফোন বদলালেও পয়েন্ট থেকে যায় |
| গেম ইঞ্জিন | ১০টি গেমের আসল নিয়ম সার্ভারে — Crash, Slots, Fishing, Wheel, Reaction, Roulette (0–36), Blackjack (Hit/Stand + হাত রিজিউম), Baccarat (তৃতীয় কার্ড নিয়ম), Dice (7 push), Keno 40 |
| হিসাব | প্রতিটি রাউন্ডের ইতিহাস (হেডারের History আইকন) |
| ফ্রি রিফিল | ব্যালান্স ৫০০-এর নিচে নামলে প্রতিদিন +500 পয়েন্ট |

### লাইভ করার ধাপ (আপনার কাজ শুধু ২টা ক্লিক)

1. উপরের **Preview**-এ গেমটা খুলে দেখুন — লবি, ১০টি গেম কার্ড দেখা যাবে।
2. **Publish** বাটনে ক্লিক করুন → পাবলিক লাইভ লিংক তৈরি হবে।
3. সেই লিংকটা বন্ধু/গ্রুপে শেয়ার করুন — সবাই লগইন করে নিজের পয়েন্ট নিয়ে খেলতে পারবে।
4. লগইনে সমস্যা হলে: লিংকটা ব্রাউজারে **নতুন ট্যাবে** খুলে লগইন করুন (প্রিভিউ ফ্রেমের ভেতরে লগইন ব্লক হতে পারে)।

### নিরাপত্তা নিয়ম (অবশ্যই মানুন)

- কোনো পাসওয়ার্ড, API key বা secret চ্যাটে/পাবলিক পোস্টে লিখবেন না।
- DATABASE_URL, MANUS_JWT_SECRET ইত্যাদি শুধু সার্ভার এনভায়রনমেন্টে থাকে — কোডে কখনো হার্ডকোড করবেন না।
- এটা virtual-points-only গেম: আসল টাকার বাজি/ডিপোজিট/উইথড্র যোগ করবেন না।

### টেকনিক্যাল বিবরণ (ডেভেলপারের জন্য)

- স্ট্যাক: React + Vite (ফ্রন্ট), Express + tRPC (সার্ভার), MySQL + Drizzle (ডাটাবেস)
- চালানো: `pnpm install` → `pnpm db:push` → `pnpm dev`
- যাচাই: `pnpm test` (137টি টেস্ট) → `pnpm check`
- এনভায়রনমেন্ট ভেরিয়েবল: `DATABASE_URL`, `MANUS_PROJECT_ID`, `MANUS_JWT_SECRET`, `MANUS_OAUTH_API_URL`, `MANUS_OAUTH_PORTAL_URL`, `OWNER_OPEN_ID`
- Android APK/AAB চাইলে আলাদা Expo বিল্ড + সাইনিং লাগবে (JavaScript export দিয়ে APK হয় না)।
