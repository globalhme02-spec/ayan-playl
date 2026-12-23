import { desc, eq } from "drizzle-orm";
import { getDb } from "../db";
import { blackjackHands, gameRounds, wallets } from "../../drizzle/schema";

export const STARTING_BALANCE = 1000;
export const MIN_STAKE = 10;
export const MAX_STAKE = 10000;
export const REFILL_AMOUNT = 500;
export const REFILL_THRESHOLD = 500;

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function ensureWallet(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const rows = await db.select().from(wallets).where(eq(wallets.userId, userId)).limit(1);
  if (rows.length > 0) return rows[0];
  await db.insert(wallets).values({ userId, balance: STARTING_BALANCE });
  const created = await db.select().from(wallets).where(eq(wallets.userId, userId)).limit(1);
  return created[0];
}

export async function getBalance(userId: number): Promise<number> {
  return (await ensureWallet(userId)).balance;
}

/** Debit stake and return new balance. Throws with a readable message on failure. */
export async function debitStake(userId: number, stake: number): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const wallet = await ensureWallet(userId);
  if (!Number.isInteger(stake) || stake < MIN_STAKE || stake > MAX_STAKE) {
    throw new Error(`Stake must be between ${MIN_STAKE} and ${MAX_STAKE} points`);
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
) {
  await debitStake(userId, stake);
  const payout = Math.floor(stake * payoutMultiplier);
  const balance = await creditPayout(userId, payout);
  await recordRound(userId, game, stake, payout, detail);
  return { payout, balance };
}

export async function claimRefill(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const wallet = await ensureWallet(userId);
  const today = todayKey();
  if (wallet.lastRefillDate === today) throw new Error("Daily refill already claimed today");
  if (wallet.balance >= REFILL_THRESHOLD) throw new Error("Refill is available when your balance drops below 500");
  const balance = wallet.balance + REFILL_AMOUNT;
  await db.update(wallets).set({ balance, lastRefillDate: today }).where(eq(wallets.id, wallet.id));
  return { balance, amount: REFILL_AMOUNT };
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
