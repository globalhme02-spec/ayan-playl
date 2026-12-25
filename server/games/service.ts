import { desc, eq } from "drizzle-orm";
import { getDb } from "../db";
import { blackjackHands, gameRounds, wallets } from "../../drizzle/schema";
import { DEFAULT_ARCADE_SETTINGS, getArcadeSettings, scaleGrossPayout, type ArcadeSettings } from "./settings";

export const STARTING_BALANCE = DEFAULT_ARCADE_SETTINGS.startingBalance;
export const MIN_STAKE = DEFAULT_ARCADE_SETTINGS.minStake;
export const MAX_STAKE = DEFAULT_ARCADE_SETTINGS.maxStake;
export const REFILL_AMOUNT = DEFAULT_ARCADE_SETTINGS.refillAmount;
export const REFILL_THRESHOLD = DEFAULT_ARCADE_SETTINGS.refillThreshold;

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function ensureWallet(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const rows = await db.select().from(wallets).where(eq(wallets.userId, userId)).limit(1);
  if (rows.length > 0) return rows[0];
  const settings = await getArcadeSettings();
  await db.insert(wallets).values({ userId, balance: settings.startingBalance });
  const created = await db.select().from(wallets).where(eq(wallets.userId, userId)).limit(1);
  return created[0];
}

export async function getBalance(userId: number): Promise<number> {
  return (await ensureWallet(userId)).balance;
}

/** Debit stake and return new balance. Throws with a readable message on failure. */
export async function debitStake(userId: number, stake: number, suppliedSettings?: ArcadeSettings): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const settings = suppliedSettings ?? await getArcadeSettings();
  const wallet = await ensureWallet(userId);
  if (!Number.isInteger(stake) || stake < settings.minStake || stake > settings.maxStake) {
    throw new Error(`Stake must be between ${settings.minStake} and ${settings.maxStake} points`);
  }
  if (wallet.balance < stake) throw new Error("Not enough points — claim a daily refill");
  const newBalance = wallet.balance - stake;
  await db.update(wallets).set({ balance: newBalance }).where(eq(wallets.id, wallet.id));
  return newBalance;
}

/** Credit payout (may be 0) and return new balance. */
export async function creditPayout(userId: number, payout: number): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const wallet = await ensureWallet(userId);
  const amount = Math.max(0, Math.floor(payout));
  const newBalance = wallet.balance + amount;
  await db.update(wallets).set({ balance: newBalance }).where(eq(wallets.id, wallet.id));
  return newBalance;
}

export async function recordRound(
  userId: number,
  game: string,
  stake: number,
  payout: number,
  detail: string,
) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.insert(gameRounds).values({
    userId,
    game,
    stake,
    payout: Math.floor(payout),
    detail: detail.slice(0, 500),
  });
}

/** Settle a full round: debit stake, credit payout, record history. Returns balance. */
export async function settleRound(
  userId: number,
  game: string,
  stake: number,
  payoutMultiplier: number,
  detail: string,
  suppliedSettings?: ArcadeSettings,
) {
  const settings = suppliedSettings ?? await getArcadeSettings();
  await debitStake(userId, stake, settings);
  const basePayout = Math.floor(stake * payoutMultiplier);
  const payout = scaleGrossPayout(stake, basePayout, settings.profitFactor);
  const balance = await creditPayout(userId, payout);
  await recordRound(userId, game, stake, payout, detail);
  return { payout, balance };
}

export async function claimRefill(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const settings = await getArcadeSettings();
  const wallet = await ensureWallet(userId);
  const today = todayKey();
  if (wallet.lastRefillDate === today) throw new Error("Daily refill already claimed today");
  if (wallet.balance >= settings.refillThreshold) throw new Error(`Refill is available when your balance drops below ${settings.refillThreshold.toLocaleString()}`);
  const balance = wallet.balance + settings.refillAmount;
  await db.update(wallets).set({ balance, lastRefillDate: today }).where(eq(wallets.id, wallet.id));
  return { balance, amount: settings.refillAmount };
}

export async function getHistory(userId: number, limit = 30) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  return db
    .select()
    .from(gameRounds)
    .where(eq(gameRounds.userId, userId))
    .orderBy(desc(gameRounds.id))
    .limit(limit);
}

// ----- Blackjack open-hand persistence (interrupted hand recovery) -----
export type StoredHand = {
  stake: number;
  profitFactor: number;
  playerCards: unknown[];
  dealerCards: unknown[];
  deck: unknown[];
};

export async function saveBlackjackHand(userId: number, hand: StoredHand) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const values = {
    userId,
    stake: hand.stake,
    profitFactor: hand.profitFactor,
    playerCards: JSON.stringify(hand.playerCards),
    dealerCards: JSON.stringify(hand.dealerCards),
    deck: JSON.stringify(hand.deck),
  };
  await db
    .insert(blackjackHands)
    .values(values)
    .onDuplicateKeyUpdate({
      set: {
        stake: values.stake,
        profitFactor: values.profitFactor,
        playerCards: values.playerCards,
        dealerCards: values.dealerCards,
        deck: values.deck,
      },
    });
}

export async function loadBlackjackHand(userId: number): Promise<StoredHand | null> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const rows = await db.select().from(blackjackHands).where(eq(blackjackHands.userId, userId)).limit(1);
  if (!rows.length) return null;
  const r = rows[0];
  return {
    stake: r.stake,
    profitFactor: r.profitFactor,
    playerCards: JSON.parse(r.playerCards) as unknown[],
    dealerCards: JSON.parse(r.dealerCards) as unknown[],
    deck: JSON.parse(r.deck) as unknown[],
  };
}

export async function clearBlackjackHand(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.delete(blackjackHands).where(eq(blackjackHands.userId, userId));
}
