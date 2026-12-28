import { describe, expect, it } from "vitest";
import {
  andarBaharPayout, baccaratSettle, baccaratValue, blackjackSettle, buildDeck, coinFlipPayout, colorWheelPayout, crashMultiplierAt, crashPoint,
  dealerPlay, diceExactPayout, dicePayout, diceRollPayout, dragonTigerPayout, drawKeno, drawKeno80, flipCoin, handTotal, hiLoDicePayout, keno80Multiplier, kenoMultiplier, limboPayout, limboPoint, minesMultiplier,
  numberRushPayout, numberRushResult, placeMines, playAndarBahar, playBaccarat, playCardMatch, playDragonTiger, playHiLo, playLucky7, playTeenPatti, playWar, plinkoDrop, plinkoMultiplier,
  reactionMultiplier, rollDice, rollSicBo, rollSingleDie, roulettePayout, sevenUpDownPayout, sicBoPayout, spinColorWheel, spinFruitSlots, spinRoulette, spinSlots, spinWheel,
  targetShot, teenPattiPayout, teenPattiScore, towerMultiplier, towerSafeTiles, treasureOutcome, warPayout, type Card,
} from "./engine";

const C = (rank: string, value: number): Card => ({ rank, suit: "♠", value });

describe("crash", () => {
  it("never goes below 1.00x", () => {
    for (let i = 0; i < 200; i++) expect(crashPoint()).toBeGreaterThanOrEqual(1.0);
  });
  it("derives the displayed multiplier from elapsed server time", () => {
    expect(crashMultiplierAt(-10)).toBe(1);
    expect(crashMultiplierAt(0)).toBe(1);
    expect(crashMultiplierAt(2000)).toBeGreaterThan(crashMultiplierAt(1000));
  });
});

describe("slots", () => {
  it("returns 3 reels and a valid multiplier", () => {
    const s = spinSlots();
    expect(s.reels).toHaveLength(3);
    expect(s.multiplier).toBeGreaterThanOrEqual(0);
  });
});

describe("wheel", () => {
  it("lands on a known segment", () => {
    const w = spinWheel();
    expect(w.index).toBeGreaterThanOrEqual(0);
    expect(w.index).toBeLessThan(12);
  });
});

describe("reaction", () => {
  it("rewards faster reactions", () => {
    expect(reactionMultiplier(150)).toBeGreaterThan(reactionMultiplier(400));
    expect(reactionMultiplier(900)).toBe(1.0);
  });
});

describe("roulette", () => {
  it("spins 0-36", () => {
    for (let i = 0; i < 100; i++) {
      const n = spinRoulette();
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThanOrEqual(36);
    }
  });
  it("pays red/black/straight correctly, zero loses even-money bets", () => {
    expect(roulettePayout({ kind: "red" }, 1)).toBe(2);
    expect(roulettePayout({ kind: "red" }, 2)).toBe(0);
    expect(roulettePayout({ kind: "black" }, 2)).toBe(2);
    expect(roulettePayout({ kind: "red" }, 0)).toBe(0);
    expect(roulettePayout({ kind: "number", number: 7 }, 7)).toBe(36);
    expect(roulettePayout({ kind: "dozen", dozen: 2 }, 13)).toBe(3);
    expect(roulettePayout({ kind: "dozen", dozen: 2 }, 12)).toBe(0);
  });
});

describe("blackjack", () => {
  it("counts soft aces", () => {
    expect(handTotal([C("A", 11), C("6", 6)]).total).toBe(17);
    expect(handTotal([C("A", 11), C("6", 6), C("9", 9)]).total).toBe(16);
  });
  it("dealer stands on 17", () => {
    const deck = buildDeck(1);
    const out = dealerPlay([C("10", 10), C("7", 7)], deck);
    expect(out).toHaveLength(2);
  });
  it("pays 3:2 on blackjack and pushes both-blackjack", () => {
    const bj = blackjackSettle([C("A", 11), C("K", 10)], [C("10", 10), C("9", 9)]);
    expect(bj.multiplier).toBe(2.5);
    const push = blackjackSettle([C("A", 11), C("K", 10)], [C("A", 11), C("Q", 10)]);
    expect(push.multiplier).toBe(1);
  });
});

describe("baccarat", () => {
  it("mod-10 values", () => {
    expect(baccaratValue([C("9", 9), C("8", 8)])).toBe(7);
    expect(baccaratValue([C("K", 10), C("9", 9)])).toBe(9);
  });
  it("plays a full hand and settles", () => {
    const r = playBaccarat(buildDeck(8));
    expect(r.player.length).toBeGreaterThanOrEqual(2);
    expect(r.banker.length).toBeGreaterThanOrEqual(2);
    const s = baccaratSettle("tie", [C("9", 9), C("8", 8)], [C("9", 9), C("8", 8)]);
    expect(s.winner).toBe("tie");
    expect(s.multiplier).toBe(9);
  });
});

describe("dice", () => {
  it("rolls 2-12 and 7 pushes under/over", () => {
    for (let i = 0; i < 100; i++) {
      const r = rollDice();
      expect(r.total).toBeGreaterThanOrEqual(2);
      expect(r.total).toBeLessThanOrEqual(12);
    }
    expect(dicePayout("under", 7)).toBe(1);
    expect(dicePayout("over", 7)).toBe(1);
    expect(dicePayout("seven", 7)).toBe(5);
    expect(dicePayout("under", 5)).toBe(2);
  });
});

describe("keno", () => {
  it("draws 10 unique numbers from 1-40", () => {
    const d = drawKeno();
    expect(d).toHaveLength(10);
    expect(new Set(d).size).toBe(10);
    expect(Math.min(...d)).toBeGreaterThanOrEqual(1);
    expect(Math.max(...d)).toBeLessThanOrEqual(40);
  });
  it("pays the paytable", () => {
    expect(kenoMultiplier([1, 2, 3], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).multiplier).toBe(45);
    expect(kenoMultiplier([1], [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]).multiplier).toBe(0);
  });
});

describe("mines", () => {
  it("places unique mines and grows multiplier with safe reveals", () => {
    const mines = placeMines(25, 3);
    expect(mines).toHaveLength(3);
    expect(new Set(mines).size).toBe(3);
    expect(minesMultiplier(25, 3, 0)).toBe(1);
    expect(minesMultiplier(25, 3, 5)).toBeGreaterThan(minesMultiplier(25, 3, 1));
    expect(minesMultiplier(25, 3, 1)).toBeGreaterThan(1);
  });
});

describe("plinko", () => {
  it("drops through 12 rows into a valid bin with edge payouts", () => {
    for (let i = 0; i < 50; i++) {
      const d = plinkoDrop(12);
      expect(d.path).toHaveLength(12);
      expect(d.bin).toBeGreaterThanOrEqual(0);
      expect(d.bin).toBeLessThanOrEqual(12);
    }
    expect(plinkoMultiplier(0, 12)).toBe(16);
    expect(plinkoMultiplier(6, 12)).toBe(0.5);
  });
});

describe("dragon tiger", () => {
  it("plays one card each and pays tie 8:1", () => {
    const r = playDragonTiger(buildDeck(2));
    expect(r.dragonValue).toBeGreaterThanOrEqual(1);
    expect(dragonTigerPayout("tie", "tie")).toBe(9);
    expect(dragonTigerPayout("dragon", "tiger")).toBe(0);
    expect(r.winner).toBe(r.dragonValue === r.tigerValue ? "tie" : r.dragonValue > r.tigerValue ? "dragon" : "tiger");
  });
});

describe("andar bahar", () => {
  it("ends on the first card matching the joker rank", () => {
    const r = playAndarBahar(buildDeck(2));
    const last = r.sequence[r.sequence.length - 1];
    expect(last.card.rank).toBe(r.jokerRank);
    expect(last.side).toBe(r.winner);
    expect(andarBaharPayout("andar", "andar")).toBe(1.9);
    expect(andarBaharPayout("andar", "bahar")).toBe(0);
  });
});

describe("teen patti", () => {
  it("ranks trio above sequence above pair above high card", () => {
    const trio = teenPattiScore([C("A", 11), C("A", 11), C("A", 11)]);
    const pureSeq = teenPattiScore([C("A", 11), C("K", 10), C("Q", 10)]);
    const pair = teenPattiScore([
      { rank: "K", suit: "♠", value: 10 }, { rank: "K", suit: "♥", value: 10 }, { rank: "5", suit: "♦", value: 5 },
    ]);
    const high = teenPattiScore([
      { rank: "A", suit: "♠", value: 11 }, { rank: "9", suit: "♥", value: 9 }, { rank: "5", suit: "♦", value: 5 },
    ]);
    expect(trio.category).toBeGreaterThan(pureSeq.category);
    expect(pair.category).toBeGreaterThan(high.category);
    expect(teenPattiPayout("tie", "tie")).toBe(1);
    expect(teenPattiPayout("player", "dealer")).toBe(0);
    const r = playTeenPatti(buildDeck(2));
    expect(r.player).toHaveLength(3);
    expect(r.dealer).toHaveLength(3);
  });
});

// ---------------- Expansion pack (17 games) ----------------
describe("coin flip", () => {
  it("lands heads/tails and pays 1.95x on correct call", () => {
    for (let i = 0; i < 100; i++) expect(["heads", "tails"]).toContain(flipCoin());
    expect(coinFlipPayout("heads", "heads")).toBe(1.95);
    expect(coinFlipPayout("heads", "tails")).toBe(0);
  });
});

describe("hi-lo cards", () => {
  it("compares next card rank and pays same at 9x", () => {
    const deck = [C("5", 5), C("9", 9)];
    const r = playHiLo(deck, "higher");
    expect(r.outcome).toBe("higher");
    expect(r.multiplier).toBe(1.95);
    expect(playHiLo([C("5", 5), C("5", 5)], "same").multiplier).toBe(9);
    expect(playHiLo([C("5", 5), C("9", 9)], "lower").multiplier).toBe(0);
  });
});

describe("sic bo", () => {
  it("rolls 3 dice 1-6 and settles big/small/triple/total", () => {
    for (let i = 0; i < 100; i++) {
      const r = rollSicBo();
      expect(r.dice).toHaveLength(3);
      r.dice.forEach((d) => { expect(d).toBeGreaterThanOrEqual(1); expect(d).toBeLessThanOrEqual(6); });
      expect(r.total).toBe(r.dice.reduce((a, b) => a + b, 0));
    }
    expect(sicBoPayout("big", [4, 5, 6], 15)).toBe(2);
    expect(sicBoPayout("big", [3, 3, 3], 9)).toBe(0);
    expect(sicBoPayout("small", [1, 2, 3], 6)).toBe(2);
    expect(sicBoPayout("triple", [4, 4, 4], 12)).toBe(180);
    expect(sicBoPayout("total:12", [4, 4, 4], 12)).toBe(8);
    expect(sicBoPayout("triple:4", [4, 4, 4], 12)).toBe(180);
    expect(sicBoPayout("triple:5", [4, 4, 4], 12)).toBe(0);
  });
});

describe("limbo", () => {
  it("pays target*0.99 when point clears target", () => {
    for (let i = 0; i < 100; i++) expect(limboPoint()).toBeGreaterThanOrEqual(1);
    expect(limboPayout(2, 3)).toBeCloseTo(1.98);
    expect(limboPayout(2, 1.5)).toBe(0);
    expect(limboPayout(2, 2)).toBeCloseTo(1.98);
  });
});

describe("towers", () => {
  it("has exactly one safe tile per floor and growing multiplier", () => {
    for (let f = 1; f <= 8; f++) {
      const safe = towerSafeTiles(f);
      expect(safe).toHaveLength(1);
      expect(safe[0]).toBeGreaterThanOrEqual(0);
      expect(safe[0]).toBeLessThanOrEqual(2);
    }
    expect(towerMultiplier(0)).toBe(1);
    expect(towerMultiplier(1)).toBeGreaterThan(1);
    expect(towerMultiplier(3)).toBeGreaterThan(towerMultiplier(2));
    expect(towerMultiplier(8)).toBeGreaterThan(1000);
  });
});

describe("keno 80", () => {
  it("draws 20 unique numbers from 1-80 and counts matches", () => {
    const d = drawKeno80();
    expect(d).toHaveLength(20);
    expect(new Set(d).size).toBe(20);
    expect(Math.min(...d)).toBeGreaterThanOrEqual(1);
    expect(Math.max(...d)).toBeLessThanOrEqual(80);
    expect(keno80Multiplier([1, 2, 3], [1, 2, 3, 4, 5]).matches).toBe(3);
    expect(keno80Multiplier([1, 2, 3], [1, 2, 3, 4, 5]).multiplier).toBe(46);
    expect(keno80Multiplier([7], [1, 2, 3]).multiplier).toBe(0);
  });
});

describe("war", () => {
  it("higher card wins, tie pays 11x", () => {
    const r = playWar([C("K", 10), C("5", 5)]);
    expect(r.winner).toBe("player");
    expect(warPayout("player", "player")).toBe(2);
    expect(warPayout("tie", "tie")).toBe(11);
    expect(warPayout("dealer", "player")).toBe(0);
    expect(playWar([C("5", 5), C("5", 5)]).winner).toBe("tie");
  });
});

describe("seven up down", () => {
  it("pays up/down 2x and exactly seven 5x", () => {
    expect(sevenUpDownPayout("up", 9)).toBe(2);
    expect(sevenUpDownPayout("down", 4)).toBe(2);
    expect(sevenUpDownPayout("seven", 7)).toBe(5);
    expect(sevenUpDownPayout("up", 7)).toBe(0);
    expect(sevenUpDownPayout("seven", 8)).toBe(0);
  });
});

describe("color wheel", () => {
  it("lands on a known color; green pays 14x", () => {
    for (let i = 0; i < 100; i++) expect(["red", "black", "green"]).toContain(spinColorWheel().color);
    expect(colorWheelPayout("green", "green")).toBe(14);
    expect(colorWheelPayout("red", "red")).toBe(2.7);
    expect(colorWheelPayout("red", "black")).toBe(0);
  });
});

describe("number rush", () => {
  it("rolls 1-10 and exact hit pays 9.5x", () => {
    for (let i = 0; i < 100; i++) { const n = numberRushResult(); expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(10); }
    expect(numberRushPayout(7, 7)).toBe(9.5);
    expect(numberRushPayout(7, 3)).toBe(0);
  });
});

describe("dice roll", () => {
  it("single die 1-6; exact pays 5.7x, over/under pays 1.9x", () => {
    for (let i = 0; i < 100; i++) { const r = rollSingleDie(); expect(r).toBeGreaterThanOrEqual(1); expect(r).toBeLessThanOrEqual(6); }
    expect(diceExactPayout(6, 6)).toBe(5.7);
    expect(diceExactPayout(6, 5)).toBe(0);
    expect(diceRollPayout("over35", 5)).toBe(1.9);
    expect(diceRollPayout("under35", 2)).toBe(1.9);
    expect(diceRollPayout("over35", 2)).toBe(0);
  });
});

describe("fruit slots", () => {
  it("returns 3 known fruit reels and non-negative multiplier", () => {
    for (let i = 0; i < 100; i++) {
      const s = spinFruitSlots();
      expect(s.reels).toHaveLength(3);
      expect(s.multiplier).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("hi-lo dice", () => {
  it("pays 2.85x for the correct range", () => {
    expect(hiLoDicePayout("low", 1)).toBe(2.85);
    expect(hiLoDicePayout("mid", 4)).toBe(2.85);
    expect(hiLoDicePayout("high", 6)).toBe(2.85);
    expect(hiLoDicePayout("low", 5)).toBe(0);
  });
});

describe("card match", () => {
  it("matches red/black guess at 1.95x", () => {
    const red = playCardMatch([{ rank: "A", suit: "♥", value: 11 }], "red");
    expect(red.color).toBe("red");
    expect(red.multiplier).toBe(1.95);
    expect(playCardMatch([{ rank: "K", suit: "♠", value: 10 }], "red").multiplier).toBe(0);
  });
});

describe("treasure hunt", () => {
  it("prize is one of the known tiers", () => {
    for (let i = 0; i < 200; i++) expect([0, 1.5, 3, 8, 25]).toContain(treasureOutcome().prize);
  });
});

describe("target shot", () => {
  it("ring 0-10 with matching multiplier table", () => {
    for (let i = 0; i < 200; i++) {
      const s = targetShot();
      expect(s.ring).toBeGreaterThanOrEqual(0);
      expect(s.ring).toBeLessThanOrEqual(10);
      expect(s.multiplier).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("lucky 7", () => {
  it("returns 3 digits 0-9 with consistent sevens/sum", () => {
    for (let i = 0; i < 200; i++) {
      const r = playLucky7();
      expect(r.digits).toHaveLength(3);
      r.digits.forEach((d) => { expect(d).toBeGreaterThanOrEqual(0); expect(d).toBeLessThanOrEqual(9); });
      expect(r.sevens).toBe(r.digits.filter((d) => d === 7).length);
      expect(r.sum).toBe(r.digits.reduce((a, b) => a + b, 0));
      expect(r.multiplier).toBeGreaterThanOrEqual(0);
    }
  });
});
