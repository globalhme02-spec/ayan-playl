/**
 * Ayan Play — server-side game engine.
 * Every stake result and payout is decided here, server-side.
 * All amounts are virtual points only.
 */

// ---------- RNG helpers ----------
export const randInt = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function weightedPick<T>(items: { value: T; weight: number }[]): T {
  const total = items.reduce((s, i) => s + i.weight, 0);
  let r = Math.random() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item.value;
  }
  return items[items.length - 1].value;
}

// ---------- 1. Crash ----------
// Classic bustabit-style formula with 3% house edge, floor 1.00x.
export function crashPoint(): number {
  const r = Math.random();
  if (r < 0.03) return 1.0;
  const x = 0.99 / (1 - r);
  return Math.max(1.0, Math.floor(x * 100) / 100);
}

/** Multiplier at a server-measured elapsed duration, rounded to displayed cents. */
export function crashMultiplierAt(elapsedMs: number): number {
  const seconds = Math.max(0, elapsedMs) / 1000;
  return Math.max(1, Math.floor(Math.pow(1.06, seconds * 2.2) * 100) / 100);
}

// ---------- 2. Slots ----------
export const SLOT_SYMBOLS = ["🍒", "🍋", "🔔", "⭐", "💎", "7️⃣"] as const;
const SLOT_WEIGHTS = [30, 28, 20, 12, 7, 3];
const SLOT_PAY3: Record<string, number> = {
  "🍒": 5, "🍋": 8, "🔔": 15, "⭐": 30, "💎": 75, "7️⃣": 200,
};
const SLOT_PAY2 = 1.5; // any pair pays 1.5x total return (0.5x profit) — keep generous for fun

export function spinSlots() {
  const pool = SLOT_SYMBOLS.flatMap((s, i) => Array(SLOT_WEIGHTS[i]).fill(s));
  const reels = [0, 1, 2].map(() => pool[Math.floor(Math.random() * pool.length)]);
  let multiplier = 0;
  let label = "No win";
  if (reels[0] === reels[1] && reels[1] === reels[2]) {
    multiplier = SLOT_PAY3[reels[0]];
    label = `Three ${reels[0]} — ${multiplier}x!`;
  } else if (reels[0] === reels[1] || reels[1] === reels[2] || reels[0] === reels[2]) {
    multiplier = SLOT_PAY2;
    label = "Pair — 1.5x";
  }
  return { reels: [...reels], multiplier, label };
}

// ---------- 3. Fishing ----------
// Fish values are points per hit. Client animates fish; server validates a catch.
export const FISH_TYPES = [
  { id: "clown", name: "Clownfish", emoji: "🐠", value: 5, weight: 40 },
  { id: "blue", name: "Blue Tang", emoji: "🐟", value: 10, weight: 30 },
  { id: "gold", name: "Golden Koi", emoji: "🐡", value: 25, weight: 18 },
  { id: "shark", name: "Shark", emoji: "🦈", value: 60, weight: 9 },
  { id: "whale", name: "Golden Whale", emoji: "🐳", value: 150, weight: 3 },
] as const;

export function catchFish() {
  const pick = weightedPick(FISH_TYPES.map((f) => ({ value: f, weight: f.weight })));
  // Small miss chance keeps tension; most shots connect.
  const hit = Math.random() > 0.18;
  return { hit, fish: pick, payout: hit ? pick.value : 0 };
}

// ---------- 4. Spin Wheel ----------
export const WHEEL_SEGMENTS = [
  { label: "0.5x", mult: 0.5, color: "#64748b" },
  { label: "2x", mult: 2, color: "#0ea5e9" },
  { label: "0x", mult: 0, color: "#334155" },
  { label: "5x", mult: 5, color: "#a855f7" },
  { label: "1.5x", mult: 1.5, color: "#22c55e" },
  { label: "0x", mult: 0, color: "#334155" },
  { label: "3x", mult: 3, color: "#f97316" },
  { label: "10x", mult: 10, color: "#eab308" },
  { label: "0.5x", mult: 0.5, color: "#64748b" },
  { label: "0x", mult: 0, color: "#334155" },
  { label: "2x", mult: 2, color: "#0ea5e9" },
  { label: "25x", mult: 25, color: "#ec4899" },
] as const;

export function spinWheel() {
  const index = randInt(0, WHEEL_SEGMENTS.length - 1);
  return { index, segment: WHEEL_SEGMENTS[index] };
}

// ---------- 5. Reaction Arcade ----------
// Faster server-measured tap = bigger multiplier; callers must not accept client-reported time.
export function reactionMultiplier(ms: number): number {
  if (ms <= 180) return 5;
  if (ms <= 250) return 3;
  if (ms <= 350) return 2;
  if (ms <= 500) return 1.5;
  if (ms <= 800) return 1.2;
  return 1.0;
}

// ---------- 6. European Roulette (single zero, 0–36) ----------
export const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export type RouletteBet =
  | { kind: "red" | "black" | "even" | "odd" | "low" | "high" }
  | { kind: "dozen"; dozen: 1 | 2 | 3 }
  | { kind: "number"; number: number };

export function spinRoulette() {
  return randInt(0, 36);
}

export function roulettePayout(bet: RouletteBet, winning: number): number {
  const isRed = RED_NUMBERS.has(winning);
  const isBlack = winning !== 0 && !isRed;
  switch (bet.kind) {
    case "red": return isRed ? 2 : 0;
    case "black": return isBlack ? 2 : 0;
    case "even": return winning !== 0 && winning % 2 === 0 ? 2 : 0;
    case "odd": return winning % 2 === 1 ? 2 : 0;
    case "low": return winning >= 1 && winning <= 18 ? 2 : 0;
    case "high": return winning >= 19 && winning <= 36 ? 2 : 0;
    case "dozen": {
      const d = winning === 0 ? 0 : Math.ceil(winning / 12);
      return d === bet.dozen ? 3 : 0;
    }
    case "number": return winning === bet.number ? 36 : 0;
  }
}

export function rouletteLabel(n: number): string {
  if (n === 0) return "0 Green";
  return `${n} ${RED_NUMBERS.has(n) ? "Red" : "Black"}`;
}

// ---------- Cards (Blackjack + Baccarat) ----------
export type Card = { rank: string; suit: string; value: number };
const SUITS = ["♠", "♥", "♦", "♣"];
const RANKS: { rank: string; value: number }[] = [
  { rank: "A", value: 11 }, { rank: "2", value: 2 }, { rank: "3", value: 3 },
  { rank: "4", value: 4 }, { rank: "5", value: 5 }, { rank: "6", value: 6 },
  { rank: "7", value: 7 }, { rank: "8", value: 8 }, { rank: "9", value: 9 },
  { rank: "10", value: 10 }, { rank: "J", value: 10 }, { rank: "Q", value: 10 },
  { rank: "K", value: 10 },
];

export function buildDeck(decks = 4): Card[] {
  const deck: Card[] = [];
  for (let d = 0; d < decks; d++)
    for (const suit of SUITS)
      for (const { rank, value } of RANKS) deck.push({ rank, suit, value });
  return shuffle(deck);
}

export function handTotal(cards: Card[]): { total: number; soft: boolean } {
  let total = cards.reduce((s, c) => s + c.value, 0);
  let aces = cards.filter((c) => c.rank === "A").length;
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return { total, soft: aces > 0 };
}

export const cardLabel = (c: Card) => `${c.rank}${c.suit}`;

// ---------- 7. Blackjack ----------
// Dealer stands on all 17s (including soft 17). Blackjack pays 3:2.
export function dealerPlay(dealer: Card[], deck: Card[]): Card[] {
  const hand = [...dealer];
  const rest = [...deck];
  while (handTotal(hand).total < 17) {
    const next = rest.shift();
    if (!next) break;
    hand.push(next);
  }
  return hand;
}

export function blackjackSettle(player: Card[], dealer: Card[]): { result: string; multiplier: number } {
  const p = handTotal(player).total;
  const d = handTotal(dealer).total;
  const pBJ = player.length === 2 && p === 21;
  const dBJ = dealer.length === 2 && d === 21;
  if (p > 21) return { result: "Bust — dealer wins", multiplier: 0 };
  if (pBJ && dBJ) return { result: "Push — both blackjack", multiplier: 1 };
  if (pBJ) return { result: "Blackjack! Pays 3:2", multiplier: 2.5 };
  if (dBJ) return { result: "Dealer blackjack", multiplier: 0 };
  if (d > 21) return { result: "Dealer busts — you win!", multiplier: 2 };
  if (p > d) return { result: "You win!", multiplier: 2 };
  if (p < d) return { result: "Dealer wins", multiplier: 0 };
  return { result: "Push — stake back", multiplier: 1 };
}

// ---------- 8. Baccarat Punto Banco ----------
export function baccaratValue(cards: Card[]): number {
  const sum = cards.reduce((s, c) => {
    if (["10", "J", "Q", "K"].includes(c.rank)) return s;
    if (c.rank === "A") return s + 1;
    return s + c.value;
  }, 0);
  return sum % 10;
}

export function playBaccarat(deck: Card[]) {
  const rest = [...deck];
  const draw = () => rest.shift()!;
  const player = [draw(), draw()];
  const banker = [draw(), draw()];
  const pVal = () => baccaratValue(player);
  const bVal = () => baccaratValue(banker);

  const natural = pVal() >= 8 || bVal() >= 8;
  let playerThird: Card | null = null;
  let bankerThird: Card | null = null;

  if (!natural) {
    // Player third-card rule
    if (pVal() <= 5) {
      playerThird = draw();
      player.push(playerThird);
    }
    // Banker third-card rule depends on player's third card
    if (playerThird) {
      const t = playerThird.value === 11 ? 1 : playerThird.value % 10; // Ace counts 1
      const bv = bVal();
      const bankerDraws =
        bv <= 2 ||
        (bv === 3 && t !== 8) ||
        (bv === 4 && t >= 2 && t <= 7) ||
        (bv === 5 && t >= 4 && t <= 7) ||
        (bv === 6 && (t === 6 || t === 7));
      if (bankerDraws) { bankerThird = draw(); banker.push(bankerThird); }
    } else if (bVal() <= 5) {
      bankerThird = draw();
      banker.push(bankerThird);
    }
  }
  return { player, banker, playerThird, bankerThird };
}

export function baccaratSettle(bet: "player" | "banker" | "tie", player: Card[], banker: Card[]) {
  const p = baccaratValue(player);
  const b = baccaratValue(banker);
  const winner = p === b ? "tie" : p > b ? "player" : "banker";
  let multiplier = 0;
  if (bet === winner) {
    if (bet === "tie") multiplier = 9; // 8:1 profit + stake
    else if (bet === "banker") multiplier = 1.95; // 5% commission on winnings
    else multiplier = 2;
  }
  return { playerValue: p, bankerValue: b, winner, multiplier };
}

// ---------- 9. Dice Under/Over 7 ----------
export function rollDice() {
  const d1 = randInt(1, 6);
  const d2 = randInt(1, 6);
  return { d1, d2, total: d1 + d2 };
}

export function dicePayout(bet: "under" | "over" | "seven", total: number): number {
  if (bet === "seven") return total === 7 ? 5 : 0; // 4:1 profit + stake
  if (total === 7) return 1; // push — stake back
  if (bet === "under") return total < 7 ? 2 : 0;
  return total > 7 ? 2 : 0;
}

// ---------- 10. Keno 40 ----------
// Pick 1–5 numbers from 1–40. Draw 10. Paytable: total-return multipliers.
const KENO_PAY: Record<number, Record<number, number>> = {
  1: { 1: 3 },
  2: { 2: 12, 1: 1.5 },
  3: { 3: 45, 2: 4, 1: 1 },
  4: { 4: 150, 3: 12, 2: 2.5, 1: 1 },
  5: { 5: 600, 4: 40, 3: 6, 2: 1.5, 1: 1 },
};

export function drawKeno(): number[] {
  return shuffle(Array.from({ length: 40 }, (_, i) => i + 1)).slice(0, 10).sort((a, b) => a - b);
}

export function kenoMultiplier(picks: number[], drawn: number[]): { matches: number; multiplier: number } {
  const matches = picks.filter((p) => drawn.includes(p)).length;
  const multiplier = KENO_PAY[picks.length]?.[matches] ?? 0;
  return { matches, multiplier };
}
