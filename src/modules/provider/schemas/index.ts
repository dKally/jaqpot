import { pgTable, text, timestamp, uuid, bigint, pgEnum } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const roundStatusEnum = pgEnum('round_status', ['OPEN', 'CLOSED', 'CANCELED']);

export const PROVIDER_GAMES = pgTable('provider_games', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const PROVIDER_CUSTOMERS = pgTable('provider_customers', {
  id: uuid('id').primaryKey().defaultRandom(),
  externalId: text('external_id').notNull().unique(), // User ID on Casino side
  username: text('username').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const PROVIDER_GAME_ROUNDS = pgTable('provider_game_rounds', {
  id: uuid('id').primaryKey().defaultRandom(),
  gameId: uuid('game_id').references(() => PROVIDER_GAMES.id).notNull(),
  customerId: uuid('customer_id').references(() => PROVIDER_CUSTOMERS.id).notNull(),
  status: roundStatusEnum('status').default('OPEN').notNull(),
  totalBetAmount: bigint('total_bet_amount', { mode: 'bigint' }).default(sql`0`).notNull(),
  totalPayoutAmount: bigint('total_payout_amount', { mode: 'bigint' }).default(sql`0`).notNull(),
  currency: text('currency').default('BRL').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const PROVIDER_BETS = pgTable('provider_bets', {
  id: uuid('id').primaryKey().defaultRandom(),
  roundId: uuid('round_id').references(() => PROVIDER_GAME_ROUNDS.id).notNull(),
  transactionId: text('transaction_id').notNull().unique(),
  amount: bigint('amount', { mode: 'bigint' }).notNull(), // in cents
  payout: bigint('payout', { mode: 'bigint' }).default(sql`0`).notNull(), // in cents
  casinoBalanceAfter: bigint('casino_balance_after', { mode: 'bigint' }), // authoritative balance from casino
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
