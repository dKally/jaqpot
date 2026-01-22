import { db } from '@/infra/database/index';
import { sql } from 'drizzle-orm';

async function checkMigrations() {
  try {
    const result = await db.execute(sql`SELECT * FROM "__drizzle_migrations"`);
    console.log('Applied Migrations:', result);
  } catch (e) {
    console.error('Error checking migrations:', e);
  }
  process.exit(0);
}

checkMigrations();
