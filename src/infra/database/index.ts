import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as casinoSchema from '@/modules/casino/schemas/index';
import * as providerSchema from '@/modules/provider/schemas/index';

const connectionString = process.env.DATABASE_URL!;

export const client = postgres(connectionString);
export const db = drizzle(client, {
  schema: {
    ...casinoSchema,
    ...providerSchema,
  },
});
