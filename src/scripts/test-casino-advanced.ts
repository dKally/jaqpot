import 'dotenv/config';
import { signBody } from '../core/security/hmac';

const URL_BASE = 'http://localhost:3000/casino';
const SECRET = process.env.CASINO_SECRET!;

async function callApi(endpoint: string, bodyObj: any) {
  const body = JSON.stringify(bodyObj);
  const signature = signBody(body, SECRET);

  const response = await fetch(`${URL_BASE}/${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-casino-signature': signature,
    },
    body,
  });

  const data = await response.json();
  console.log(`\n--- [${endpoint}] ---`);
  console.log('Request Body:', body);
  console.log('Status:', response.status);
  console.log('Response:', data);
  return { status: response.status, data };
}

async function runTests() {
  const userId = process.argv[2];
  if (!userId) {
    console.error('Please provide a User ID: npx tsx src/scripts/test-casino-advanced.ts <user-id>');
    process.exit(1);
  }

  const tid = `tx_${Date.now()}`;

  // 1. Check Initial Balance
  await callApi('getBalance', { userId });

  // 2. Debit 50.00 (5000 cents)
  await callApi('debit', { userId, amount: 5000, transactionId: tid });

  // 3. Test Idempotency (Debit again with same ID)
  console.log('\n>>> Testing Idempotency (Should not change balance)');
  await callApi('debit', { userId, amount: 5000, transactionId: tid });

  // 4. Test Insufficient Balance
  console.log('\n>>> Testing Insufficient Balance');
  await callApi('debit', { userId, amount: 9999999, transactionId: `fail_${tid}` });

  // 5. Credit 25.00
  const winId = `win_${tid}`;
  await callApi('credit', { userId, amount: 2500, transactionId: winId });

  // 6. Rollback the debit
  console.log('\n>>> Testing Rollback');
  await callApi('rollback', { userId, transactionId: tid });

  // 7. Test Tombstone
  console.log('\n>>> Testing Tombstone Rule');
  const tombId = `tomb_${Date.now()}`;
  await callApi('rollback', { userId, transactionId: tombId }); // Rollback non-existent
  console.log('Now trying to debit with the same ID used in rollback (should be blocked by idempotency)');
  await callApi('debit', { userId, amount: 1000, transactionId: tombId });

  // Final Balance
  await callApi('getBalance', { userId });
}

runTests().catch(console.error);
