import { pgTable, text, timestamp, uuid, bigint, pgEnum } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const transactionTypeEnum = pgEnum('transaction_type', ['DEPOSIT', 'WITHDRAW', 'BET', 'WIN', 'ROLLBACK', 'TOMBSTONE']);

export const CASINO_USERS = pgTable('casino_users', {
  id: uuid('id').primaryKey().defaultRandom(),
  username: text('username').notNull().unique(),
  email: text('email').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const CASINO_WALLETS = pgTable('casino_wallets', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => CASINO_USERS.id).notNull().unique(),
  balance: bigint('balance', { mode: 'bigint' }).default(sql`0`).notNull(), // in cents
  currency: text('currency').default('BRL').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const CASINO_GAME_PROVIDERS = pgTable('casino_game_providers', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull().unique(),
  apiKey: text('api_key').notNull(),
  apiSecret: text('api_secret').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const CASINO_GAMES = pgTable('casino_games', {
  id: uuid('id').primaryKey().defaultRandom(),
  providerId: uuid('provider_id').references(() => CASINO_GAME_PROVIDERS.id).notNull(),
  externalId: text('external_id').notNull(),
  name: text('name').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const CASINO_GAME_SESSIONS = pgTable('casino_game_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => CASINO_USERS.id).notNull(),
  gameId: uuid('game_id').references(() => CASINO_GAMES.id).notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  expiresAt: timestamp('expires_at').notNull(),
});

export const CASINO_TRANSACTIONS = pgTable('casino_transactions', {
  id: uuid('id').primaryKey().defaultRandom(),
  walletId: uuid('wallet_id').references(() => CASINO_WALLETS.id).notNull(),
  type: transactionTypeEnum('type').notNull(),
  amount: bigint('amount', { mode: 'bigint' }).notNull(), // in cents
  referenceId: text('reference_id').unique(), // External ID from provider
  responseCache: text('response_cache'), // JSON stringified response for idempotency
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
