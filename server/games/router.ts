import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  baccaratSettle, blackjackSettle, buildDeck, cardLabel, catchFish, crashPoint,
  dealerPlay, dicePayout, drawKeno, handTotal, kenoMultiplier, playBaccarat,
  reactionMultiplier, rollDice, rouletteLabel, roulettePayout, spinRoulette,
  spinSlots, spinWheel, WHEEL_SEGMENTS, type Card, type RouletteBet,
} from "./engine";
import {
  claimRefill, clearBlackjackHand, creditPayout, debitStake, ensureWallet,
  getHistory, loadBlackjackHand, recordRound, saveBlackjackHand, settleRound,
  todayKey, REFILL_THRESHOLD,
} from "./service";

const stakeInput = z.object({ stake: z.number().int().min(10).max(10000) });

function fail(message: string): never {
  throw new TRPCError({ code: "BAD_REQUEST", message });
}

async function settle(userId: number, game: string, stake: number, multiplier: number, detail: string) {
  try {
    return await settleRound(userId, game, stake, multiplier, detail);
  } catch (e) {
    fail(e instanceof Error ? e.message : "Settlement failed");
  }
}

// In-memory live sessions for Crash and Fishing (single-instance demo server).
type CrashSession = { userId: number; stake: number; point: number; expires: number };
const crashSessions = new Map<string, CrashSession>();
type FishSession = { userId: number; stake: number; totalPayout: number; expires: number; shots: number; hits: number };
const fishSessions = new Map<number, FishSession>();

const rouletteBetSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("red") }), z.object({ kind: z.literal("black") }),
  z.object({ kind: z.literal("even") }), z.object({ kind: z.literal("odd") }),
  z.object({ kind: z.literal("low") }), z.object({ kind: z.literal("high") }),
  z.object({ kind: z.literal("dozen"), dozen: z.union([z.literal(1), z.literal(2), z.literal(3)]) }),
  z.object({ kind: z.literal("number"), number: z.number().int().min(0).max(36) }),
]);

export const gamesRouter = router({
  wallet: protectedProcedure.query(async ({ ctx }) => {
    const w = await ensureWallet(ctx.user.id);
    return {
      balance: w.balance,
      canRefill: w.balance < REFILL_THRESHOLD && w.lastRefillDate !== todayKey(),
      lastRefillDate: w.lastRefillDate ?? null,
    };
  }),

  refill: protectedProcedure.mutation(async ({ ctx }) => {
    try {
      const r = await claimRefill(ctx.user.id);
      return { balance: r.balance, amount: r.amount };
    } catch (e) { fail(e instanceof Error ? e.message : "Refill failed"); }
  }),

  history: protectedProcedure
    .input(z.object({ limit: z.number().int().min(1).max(100).default(30) }))
    .query(async ({ ctx, input }) => getHistory(ctx.user.id, input.limit)),

  // ----- Slots -----
  slots: protectedProcedure.input(stakeInput).mutation(async ({ ctx, input }) => {
    const spin = spinSlots();
    const detail = `Reels ${spin.reels.join(" ")} — ${spin.label}`;
    const r = await settle(ctx.user.id, "slots", input.stake, spin.multiplier, detail);
    return { ...spin, payout: r.payout, balance: r.balance };
  }),

  // ----- Spin Wheel -----
  wheel: protectedProcedure.input(stakeInput).mutation(async ({ ctx, input }) => {
    const spin = spinWheel();
    const detail = `Wheel landed on ${spin.segment.label}`;
    const r = await settle(ctx.user.id, "wheel", input.stake, spin.segment.mult, detail);
    return { index: spin.index, label: spin.segment.label, multiplier: spin.segment.mult, payout: r.payout, balance: r.balance };
  }),

  // ----- Reaction Arcade -----
  reaction: protectedProcedure
    .input(z.object({ stake: z.number().int().min(10).max(10000), ms: z.number().int().min(50).max(10000) }))
    .mutation(async ({ ctx, input }) => {
      const mult = reactionMultiplier(input.ms);
      const detail = `Reaction ${input.ms}ms — ${mult}x`;
      const r = await settle(ctx.user.id, "reaction", input.stake, mult, detail);
      return { ms: input.ms, multiplier: mult, payout: r.payout, balance: r.balance };
    }),

  // ----- Roulette -----
  roulette: protectedProcedure
    .input(z.object({ stake: z.number().int().min(10).max(10000), bet: rouletteBetSchema }))
    .mutation(async ({ ctx, input }) => {
      const winning = spinRoulette();
      const mult = roulettePayout(input.bet as RouletteBet, winning);
      const label = rouletteLabel(winning);
      const r = await settle(ctx.user.id, "roulette", input.stake, mult, `Winning ${label}`);
      return { winning, label, multiplier: mult, payout: r.payout, balance: r.balance };
    }),

  // ----- Dice Under/Over 7 -----
  dice: protectedProcedure
    .input(z.object({ stake: z.number().int().min(10).max(10000), bet: z.enum(["under", "over", "seven"]) }))
    .mutation(async ({ ctx, input }) => {
      const roll = rollDice();
      const mult = dicePayout(input.bet, roll.total);
      const detail = `Rolled ${roll.d1}+${roll.d2}=${roll.total} — bet ${input.bet}`;
      const r = await settle(ctx.user.id, "dice", input.stake, mult, detail);
      return { ...roll, multiplier: mult, payout: r.payout, balance: r.balance };
    }),

  // ----- Keno 40 -----
  keno: protectedProcedure
    .input(z.object({ stake: z.number().int().min(10).max(10000), picks: z.array(z.number().int().min(1).max(40)).min(1).max(5) }))
    .mutation(async ({ ctx, input }) => {
      if (new Set(input.picks).size !== input.picks.length) fail("Picks must be unique");
      const drawn = drawKeno();
      const { matches, multiplier } = kenoMultiplier(input.picks, drawn);
      const detail = `Picks ${input.picks.join(",")} — ${matches} matched`;
      const r = await settle(ctx.user.id, "keno", input.stake, multiplier, detail);
      return { picks: input.picks, drawn, matches, multiplier, payout: r.payout, balance: r.balance };
    }),

  // ----- Baccarat Punto Banco -----
  baccarat: protectedProcedure
    .input(z.object({ stake: z.number().int().min(10).max(10000), bet: z.enum(["player", "banker", "tie"]) }))
    .mutation(async ({ ctx, input }) => {
      const result = playBaccarat(buildDeck(8));
      const s = baccaratSettle(input.bet, result.player, result.banker);
      const detail = `Player ${s.playerValue} vs Banker ${s.bankerValue} — winner ${s.winner}`;
      const r = await settle(ctx.user.id, "baccarat", input.stake, s.multiplier, detail);
      return {
        playerCards: result.player, bankerCards: result.banker,
        playerValue: s.playerValue, bankerValue: s.bankerValue, winner: s.winner,
        multiplier: s.multiplier, payout: r.payout, balance: r.balance,
      };
    }),

  // ----- Crash (interactive) -----
  crashStart: protectedProcedure.input(stakeInput).mutation(async ({ ctx, input }) => {
    try { await debitStake(ctx.user.id, input.stake); }
    catch (e) { fail(e instanceof Error ? e.message : "Could not place stake"); }
    const id = `${ctx.user.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    crashSessions.set(id, { userId: ctx.user.id, stake: input.stake, point: crashPoint(), expires: Date.now() + 120_000 });
    return { roundId: id, stake: input.stake };
  }),

  crashCashout: protectedProcedure
    .input(z.object({ roundId: z.string(), at: z.number().min(1).max(100000) }))
    .mutation(async ({ ctx, input }) => {
      const s = crashSessions.get(input.roundId);
      if (!s || s.userId !== ctx.user.id || s.expires < Date.now()) fail("Round expired — place a new bet");
      crashSessions.delete(input.roundId);
      const at = Math.floor(input.at * 100) / 100;
      if (at >= s.point) {
        await recordRound(ctx.user.id, "crash", s.stake, 0, `Crashed at ${s.point.toFixed(2)}x — too late at ${at.toFixed(2)}x`);
        const w = await ensureWallet(ctx.user.id);
        return { cashedOut: false, crashPoint: s.point, payout: 0, balance: w.balance };
      }
      const payout = Math.floor(s.stake * at);
      const balance = await creditPayout(ctx.user.id, payout);
      await recordRound(ctx.user.id, "crash", s.stake, payout, `Cashed out at ${at.toFixed(2)}x (crash was ${s.point.toFixed(2)}x)`);
      return { cashedOut: true, crashPoint: s.point, multiplier: at, payout, balance };
    }),

  crashLost: protectedProcedure
    .input(z.object({ roundId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const s = crashSessions.get(input.roundId);
      if (!s || s.userId !== ctx.user.id) fail("Round not found");
      crashSessions.delete(input.roundId);
      await recordRound(ctx.user.id, "crash", s.stake, 0, `Crashed at ${s.point.toFixed(2)}x`);
      const w = await ensureWallet(ctx.user.id);
      return { crashPoint: s.point, payout: 0, balance: w.balance };
    }),

  // ----- Fishing (session) -----
  fishingStart: protectedProcedure.input(stakeInput).mutation(async ({ ctx, input }) => {
    try { await debitStake(ctx.user.id, input.stake); }
    catch (e) { fail(e instanceof Error ? e.message : "Could not place stake"); }
    fishSessions.set(ctx.user.id, { userId: ctx.user.id, stake: input.stake, totalPayout: 0, expires: Date.now() + 30_000, shots: 0, hits: 0 });
    return { stake: input.stake, seconds: 30 };
  }),

  fishingCatch: protectedProcedure.mutation(async ({ ctx }) => {
    const s = fishSessions.get(ctx.user.id);
    if (!s || s.expires < Date.now()) fail("Fishing session ended — start a new round");
    s.shots++;
    const c = catchFish();
    // Fish value scaled by stake/100 so a 100-point session pays face value.
    const payout = c.hit ? Math.max(1, Math.round((c.fish.value * s.stake) / 100)) : 0;
    if (c.hit) { s.hits++; s.totalPayout += payout; await creditPayout(ctx.user.id, payout); }
    const w = await ensureWallet(ctx.user.id);
    return { hit: c.hit, fish: c.fish, payout, balance: w.balance, totalPayout: s.totalPayout, shotsLeftMs: s.expires - Date.now() };
  }),

  fishingEnd: protectedProcedure.mutation(async ({ ctx }) => {
    const s = fishSessions.get(ctx.user.id);
    if (!s) fail("No active fishing session");
    fishSessions.delete(ctx.user.id);
    await recordRound(ctx.user.id, "fishing", s.stake, s.totalPayout, `Fishing session: ${s.hits}/${s.shots} hits`);
    const w = await ensureWallet(ctx.user.id);
    return { totalPayout: s.totalPayout, stake: s.stake, hits: s.hits, shots: s.shots, balance: w.balance };
  }),

  // ----- Blackjack (persisted hand, resume after interruption) -----
  blackjackDeal: protectedProcedure.input(stakeInput).mutation(async ({ ctx, input }) => {
    const existing = await loadBlackjackHand(ctx.user.id);
    if (existing) fail("You have an open hand — resume or finish it first");
    try { await debitStake(ctx.user.id, input.stake); }
    catch (e) { fail(e instanceof Error ? e.message : "Could not place stake"); }
    const deck = buildDeck(4);
    const player = [deck.shift()!, deck.shift()!];
    const dealer = [deck.shift()!, deck.shift()!];
    const pTotal = handTotal(player).total;
    const dTotal = handTotal(dealer).total;
    const isNatural = pTotal === 21 || dTotal === 21;
    if (isNatural) {
      const settled = blackjackSettle(player, dealer);
      const payout = Math.floor(input.stake * settled.multiplier);
      const balance = await creditPayout(ctx.user.id, payout);
      await recordRound(ctx.user.id, "blackjack", input.stake, payout, settled.result);
      return { playerCards: player, dealerCards: dealer, playerTotal: pTotal, dealerTotal: dTotal, done: true, result: settled.result, multiplier: settled.multiplier, payout, balance };
    }
    await saveBlackjackHand(ctx.user.id, { stake: input.stake, playerCards: player, dealerCards: dealer, deck });
    const w = await ensureWallet(ctx.user.id);
    return { playerCards: player, dealerCards: dealer, playerTotal: pTotal, dealerTotal: handTotal([dealer[0]]).total, done: false, result: "", multiplier: 0, payout: 0, balance: w.balance };
  }),

  blackjackResume: protectedProcedure.query(async ({ ctx }) => {
    const hand = await loadBlackjackHand(ctx.user.id);
    if (!hand) return null;
    const player = hand.playerCards as Card[];
    const dealer = hand.dealerCards as Card[];
    return {
      stake: hand.stake, playerCards: player, dealerCards: dealer,
      playerTotal: handTotal(player).total,
      dealerShown: handTotal([dealer[0]]).total,
    };
  }),

  blackjackHit: protectedProcedure.mutation(async ({ ctx }) => {
    const hand = await loadBlackjackHand(ctx.user.id);
    if (!hand) fail("No open hand — deal a new game");
    const player = [...(hand.playerCards as Card[])];
    const dealer = hand.dealerCards as Card[];
    const deck = [...(hand.deck as Card[])];
    const next = deck.shift();
    if (!next) fail("Deck exhausted — start a new hand");
    player.push(next);
    const total = handTotal(player).total;
    if (total > 21) {
      await clearBlackjackHand(ctx.user.id);
      await recordRound(ctx.user.id, "blackjack", hand.stake, 0, `Bust at ${total}`);
      const w = await ensureWallet(ctx.user.id);
      return { playerCards: player, dealerCards: dealer, playerTotal: total, done: true, result: `Bust (${total}) — dealer wins`, multiplier: 0, payout: 0, balance: w.balance };
    }
    if (total === 21) {
      const finalDealer = dealerPlay(dealer, deck);
      const settled = blackjackSettle(player, finalDealer);
      await clearBlackjackHand(ctx.user.id);
      const payout = Math.floor(hand.stake * settled.multiplier);
      const balance = await creditPayout(ctx.user.id, payout);
      await recordRound(ctx.user.id, "blackjack", hand.stake, payout, settled.result);
      return { playerCards: player, dealerCards: finalDealer, playerTotal: total, dealerTotal: handTotal(finalDealer).total, done: true, result: settled.result, multiplier: settled.multiplier, payout, balance };
    }
    await saveBlackjackHand(ctx.user.id, { stake: hand.stake, playerCards: player, dealerCards: dealer, deck });
    const w = await ensureWallet(ctx.user.id);
    return { playerCards: player, dealerCards: dealer, playerTotal: total, done: false, result: "", multiplier: 0, payout: 0, balance: w.balance };
  }),

  blackjackStand: protectedProcedure.mutation(async ({ ctx }) => {
    const hand = await loadBlackjackHand(ctx.user.id);
    if (!hand) fail("No open hand — deal a new game");
    const player = hand.playerCards as Card[];
    const dealer = hand.dealerCards as Card[];
    const deck = hand.deck as Card[];
    const finalDealer = dealerPlay(dealer, deck);
    const settled = blackjackSettle(player, finalDealer);
    await clearBlackjackHand(ctx.user.id);
    const payout = Math.floor(hand.stake * settled.multiplier);
    const balance = await creditPayout(ctx.user.id, payout);
    await recordRound(ctx.user.id, "blackjack", hand.stake, payout, settled.result);
    return {
      playerCards: player, dealerCards: finalDealer,
      playerTotal: handTotal(player).total, dealerTotal: handTotal(finalDealer).total,
      done: true, result: settled.result, multiplier: settled.multiplier, payout, balance,
    };
  }),

  blackjackForfeit: protectedProcedure.mutation(async ({ ctx }) => {
    const hand = await loadBlackjackHand(ctx.user.id);
    if (!hand) return { balance: (await ensureWallet(ctx.user.id)).balance };
    await clearBlackjackHand(ctx.user.id);
    await recordRound(ctx.user.id, "blackjack", hand.stake, 0, "Hand abandoned");
    const w = await ensureWallet(ctx.user.id);
    return { balance: w.balance };
  }),
});

export { cardLabel };
