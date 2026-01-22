import 'dotenv/config';
import { signBody } from '../core/security/hmac';

const URL_BASE = 'http://localhost:3000/provider';
const SECRET = process.env.PROVIDER_SECRET!;

async function callProvider(endpoint: string, bodyObj: any) {
  const body = JSON.stringify(bodyObj);
  const signature = signBody(body, SECRET);

  const response = await fetch(`${URL_BASE}/${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-provider-signature': signature,
    },
    body,
  });

  const data = await response.json();
  console.log(`\n--- [${endpoint}] ---`);
  console.log('Status:', response.status);
  console.log('Response:', data);
  return data;
}

async function runE2E() {
  const externalUserId = process.argv[2]; // User ID from Casino (from seed.ts)
  const gameId = process.argv[3];        // Game ID from Provider (from seed-game.ts)

  if (!externalUserId || !gameId) {
    console.error('Usage: npx tsx src/scripts/test-provider-e2e.ts <external-user-id> <game-id>');
    process.exit(1);
  }

  // 1. Init Session
  console.log('🚀 Initializing session...');
  const session = await callProvider('session/init', {
    externalId: externalUserId,
    username: 'testplayer',
  });

  const customerId = session.customerId;

  // 2. Play 3 times
  console.log('\n🚀 Playing 3 rounds...');
  for (let i = 1; i <= 3; i++) {
    console.log(`\n>>> Round ${i}`);
    await callProvider('play', {
      customerId,
      gameId,
      betAmount: 1000, // 10.00
    });
  }
}

runE2E().catch(console.error);
