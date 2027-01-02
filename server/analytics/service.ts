import { count, eq, gte, sql } from "drizzle-orm";
import { gameRounds, paymentRequests, users, visitorSessions } from "../../drizzle/schema";
import { getDb } from "../db";

export async function recordVisitor(visitorKey: string, userId?: number | null) {
  const db = await getDb();
  if (!db) return { recorded: false as const };

  await db.insert(visitorSessions).values({
    visitorKey,
    userId: userId ?? null,
  }).onDuplicateKeyUpdate({
    set: {
      lastSeenAt: new Date(),
      ...(userId ? { userId } : {}),
    },
  });

  return { recorded: true as const };
}

export async function getAdminMetrics() {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");

  const activeSince = new Date(Date.now() - 15 * 60 * 1000);
  const [visitors, activeVisitors, players, playedPlayers, activePlayers, rounds, recentRounds, pending] = await Promise.all([
    db.select({ value: count() }).from(visitorSessions),
    db.select({ value: count() }).from(visitorSessions).where(gte(visitorSessions.lastSeenAt, activeSince)),
    db.select({ value: count() }).from(users),
    db.select({ value: sql<number>`count(distinct ${gameRounds.userId})` }).from(gameRounds),
    db.select({ value: sql<number>`count(distinct ${gameRounds.userId})` }).from(gameRounds).where(gte(gameRounds.createdAt, activeSince)),
    db.select({ value: count() }).from(gameRounds),
    db.select({ value: count() }).from(gameRounds).where(gte(gameRounds.createdAt, activeSince)),
    db.select({ value: count() }).from(paymentRequests).where(eq(paymentRequests.status, "PENDING")),
  ]);

  return {
    totalVisitors: Number(visitors[0]?.value ?? 0),
    activeVisitors15m: Number(activeVisitors[0]?.value ?? 0),
    registeredPlayers: Number(players[0]?.value ?? 0),
    playersWhoPlayed: Number(playedPlayers[0]?.value ?? 0),
    activePlayers15m: Number(activePlayers[0]?.value ?? 0),
    totalRounds: Number(rounds[0]?.value ?? 0),
    roundsLast15m: Number(recentRounds[0]?.value ?? 0),
    pendingRequests: Number(pending[0]?.value ?? 0),
    activeWindowMinutes: 15,
    generatedAt: new Date(),
  };
}
