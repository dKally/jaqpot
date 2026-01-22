import 'dotenv/config';
import { db } from '../infra/database/index';
import { PROVIDER_GAMES } from '../modules/provider/schemas/index';

async function seedGame() {
  console.log('Seeding game...');

  const [game] = await db.insert(PROVIDER_GAMES).values({
    name: 'Jaqpot Slots',
    slug: 'jaqpot-slots',
  }).returning();

  console.log('Game created!');
  console.log('Game ID:', game.id);
  process.exit(0);
}

seedGame().catch(console.error);
