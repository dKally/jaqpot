import 'dotenv/config';
import { db } from '@/infra/database/index';
import { PROVIDER_GAME_ROUNDS, PROVIDER_BETS } from '@/modules/provider/schemas/index';
import { desc } from 'drizzle-orm';

async function inspectAudit() {
  console.log('--- Inspecting Round Audit Data ---');
  const rounds = await db.query.PROVIDER_GAME_ROUNDS.findMany({
    orderBy: [desc(PROVIDER_GAME_ROUNDS.createdAt)],
    limit: 1,
  });
  console.log('Latest Round:', rounds[0]);

  console.log('\n--- Inspecting Bet Audit Data ---');
  const bets = await db.query.PROVIDER_BETS.findMany({
    orderBy: [desc(PROVIDER_BETS.createdAt)],
    limit: 1,
  });
  console.log('Latest Bet:', bets[0]);

  process.exit(0);
}

inspectAudit().catch(console.error);
