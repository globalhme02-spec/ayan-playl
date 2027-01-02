import { float, int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  /** Standalone account login (works on any host, e.g. Render). Unique when set. */
  username: varchar("username", { length: 32 }).unique(),
  /** scrypt password hash "salt:hash" — never the plain password. */
  passwordHash: varchar("passwordHash", { length: 255 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  /** Current Manus team role, separate from this site's role. */
  teamRole: varchar("teamRole", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/** Virtual-points wallet — one row per user. Points only, never real money. */
export const wallets = mysqlTable("wallets", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  balance: int("balance").notNull().default(1000),
  lastRefillDate: varchar("lastRefillDate", { length: 10 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Wallet = typeof wallets.$inferSelect;

/** Every settled game round. */
export const gameRounds = mysqlTable("game_rounds", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  game: varchar("game", { length: 32 }).notNull(),
  stake: int("stake").notNull(),
  payout: int("payout").notNull().default(0),
  detail: text("detail"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type GameRound = typeof gameRounds.$inferSelect;

/** Open blackjack hand, persisted so an interrupted hand can be resumed. */
export const blackjackHands = mysqlTable("blackjack_hands", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  stake: int("stake").notNull(),
  profitFactor: float("profitFactor").notNull().default(1),
  playerCards: text("playerCards").notNull(),
  dealerCards: text("dealerCards").notNull(),
  deck: text("deck").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type BlackjackHand = typeof blackjackHands.$inferSelect;

/** Single global public settings row; ID 1 is managed by the settings service. */
export const arcadeSettings = mysqlTable("arcade_settings", {
  id: int("id").primaryKey(),
  settingsJson: text("settingsJson").notNull(),
  updatedBy: int("updatedBy").notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ArcadeSettingsRecord = typeof arcadeSettings.$inferSelect;

/**
 * Manual TrxID deposit/withdraw REVIEW requests (virtual points only).
 * No payment provider, personal number, PIN/OTP or document data is stored.
 * `trxId` is globally unique (normalized) so a reference can never be reused.
 * Balance changes happen only when an admin approves (see server/payments).
 */
export const paymentRequests = mysqlTable("payment_requests", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  type: mysqlEnum("type", ["DEPOSIT", "WITHDRAW"]).notNull(),
  channel: mysqlEnum("channel", ["BKASH", "NAGAD", "ROCKET", "BANK", "CARD", "OTHER"]).notNull(),
  amountPoints: int("amountPoints").notNull(),
  trxId: varchar("trxId", { length: 32 }).notNull().unique(),
  note: varchar("note", { length: 200 }),
  status: mysqlEnum("status", ["PENDING", "APPROVED", "REJECTED"]).default("PENDING").notNull(),
  reviewedBy: int("reviewedBy"),
  reviewedAt: timestamp("reviewedAt"),
  reviewNote: varchar("reviewNote", { length: 200 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PaymentRequest = typeof paymentRequests.$inferSelect;
export type InsertPaymentRequest = typeof paymentRequests.$inferInsert;

/** Append-only ledger: one row per APPROVED request, written in the same transaction as the wallet delta. */
export const paymentLedger = mysqlTable("payment_ledger", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  paymentRequestId: int("paymentRequestId").notNull().unique(),
  entryType: mysqlEnum("entryType", ["CREDIT", "DEBIT"]).notNull(),
  amountPoints: int("amountPoints").notNull(),
  balanceAfter: int("balanceAfter").notNull(),
  trxId: varchar("trxId", { length: 32 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PaymentLedgerEntry = typeof paymentLedger.$inferSelect;

/** Immutable audit trail of every admin review decision. */
export const paymentAuditLog = mysqlTable("payment_audit_log", {
  id: int("id").autoincrement().primaryKey(),
  paymentRequestId: int("paymentRequestId").notNull(),
  actorUserId: int("actorUserId").notNull(),
  action: mysqlEnum("action", ["PAYMENT_APPROVED", "PAYMENT_REJECTED"]).notNull(),
  trxId: varchar("trxId", { length: 32 }).notNull(),
  amountPoints: int("amountPoints").notNull(),
  note: varchar("note", { length: 200 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PaymentAuditEntry = typeof paymentAuditLog.$inferSelect;

/** Anonymous/session visitor heartbeat used for first-party admin metrics. */
export const visitorSessions = mysqlTable("visitor_sessions", {
  id: int("id").autoincrement().primaryKey(),
  visitorKey: varchar("visitorKey", { length: 64 }).notNull().unique(),
  userId: int("userId"),
  firstSeenAt: timestamp("firstSeenAt").defaultNow().notNull(),
  lastSeenAt: timestamp("lastSeenAt").defaultNow().onUpdateNow().notNull(),
});

export type VisitorSession = typeof visitorSessions.$inferSelect;
