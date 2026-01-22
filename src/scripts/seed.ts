import 'dotenv/config';
import { db } from '../infra/database/index';
import { CASINO_USERS, CASINO_WALLETS } from '../modules/casino/schemas/index';

async function seed() {
  console.log('Seeding database...');

  const [user] = await db.insert(CASINO_USERS).values({
    username: 'testuser',
    email: 'test@example.com',
  }).returning();

  await db.insert(CASINO_WALLETS).values({
    userId: user.id,
    balance: 10000n, // 100.00
  });

  console.log('Seed complete!');
  console.log('User ID:', user.id);
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
