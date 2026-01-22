import 'dotenv/config';
import { db } from '@/infra/database/index';
import { PROVIDER_GAMES } from '@/modules/provider/schemas/index';

async function listGames() {
  const games = await db.select().from(PROVIDER_GAMES);
  console.log(games);
  process.exit(0);
}

listGames().catch(console.error);
