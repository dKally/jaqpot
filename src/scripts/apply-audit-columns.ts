import 'dotenv/config';
import { db } from '@/infra/database/index';
import { sql } from 'drizzle-orm';

async function applyChanges() {
  console.log('Applying manual schema changes...');
  
  try {
    // 1. Casino Wallets
    await db.execute(sql`ALTER TABLE "casino_wallets" ADD COLUMN IF NOT EXISTS "currency" text DEFAULT 'BRL' NOT NULL`);
    console.log('[OK] casino_wallets.currency added');

    // 2. Provider Game Rounds
    await db.execute(sql`ALTER TABLE "provider_game_rounds" ADD COLUMN IF NOT EXISTS "total_bet_amount" bigint DEFAULT 0 NOT NULL`);
    await db.execute(sql`ALTER TABLE "provider_game_rounds" ADD COLUMN IF NOT EXISTS "total_payout_amount" bigint DEFAULT 0 NOT NULL`);
    await db.execute(sql`ALTER TABLE "provider_game_rounds" ADD COLUMN IF NOT EXISTS "currency" text DEFAULT 'BRL' NOT NULL`);
    console.log('[OK] provider_game_rounds audit columns added');

    // 3. Provider Bets
    await db.execute(sql`ALTER TABLE "provider_bets" ADD COLUMN IF NOT EXISTS "casino_balance_after" bigint`);
    console.log('[OK] provider_bets.casino_balance_after added');

    console.log('All changes applied successfully!');
  } catch (error) {
    console.error('Failed to apply schema changes:', error);
  } finally {
    process.exit(0);
  }
}

applyChanges();
