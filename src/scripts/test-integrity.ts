import 'dotenv/config';
import { signBody } from '../core/security/hmac';
import { db } from '../infra/database/index';

const CASINO_URL = 'http://localhost:3000/casino';
const CASINO_SECRET = process.env.CASINO_SECRET!;

async function callCasino(endpoint: string, body: any) {
  const jsonBody = JSON.stringify(body);
  const signature = signBody(jsonBody, CASINO_SECRET);
  
  const res = await fetch(`${CASINO_URL}/${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-casino-signature': signature
    },
    body: jsonBody
  });
  
  return { status: res.status, data: await res.json() };
}

async function testIntegrity() {
  // 0. Get first user from DB
  const users = await db.query.CASINO_USERS.findMany({ limit: 1 });
  if (users.length === 0) {
    console.error('No users found. Please run npm run db:seed first.');
    process.exit(1);
  }
  const userId = users[0].id;
  console.log(`Using User ID: ${userId}`);

  const rid = `test_int_${Date.now()}`;

  console.log('--- 1. Testing Idempotency (Response Cache) ---');
  const res1 = await callCasino('debit', { userId, amount: 100, transactionId: rid });
  console.log('First Call:', res1.status, res1.data);
  
  const res2 = await callCasino('debit', { userId, amount: 100, transactionId: rid });
  console.log('Second Call (Repeat):', res2.status, res2.data);
  
  if (JSON.stringify(res1.data) === JSON.stringify(res2.data)) {
    console.log('SUCCESS: Response is identical (cached)');
  } else {
    console.error('FAILURE: Response mismatch');
  }

  console.log('\n--- 2. Testing Tombstone Rule ---');
  const tombRid = `tomb_${Date.now()}`;
  console.log('Rolling back non-existent ID:', tombRid);
  await callCasino('rollback', { userId, transactionId: tombRid });
  
  console.log('Attempting debit with tombstones ID...');
  const resTomb = await callCasino('debit', { userId, amount: 100, transactionId: tombRid });
  console.log('Debit Status:', resTomb.status, resTomb.data);
  if (resTomb.status === 200) {
      console.log('SUCCESS: Debit handled (returned tombstone cache)');
  }

  console.log('\n--- 3. Testing Rollback Blockade (if WIN exists) ---');
  const roundRid = `round_${Date.now()}`;
  await callCasino('debit', { userId, amount: 100, transactionId: `bet_${roundRid}` });
  await callCasino('credit', { userId, amount: 200, transactionId: `win_${roundRid}` });
  
  console.log('Attempting rollback of bet when win already exists...');
  const resRB = await callCasino('rollback', { userId, transactionId: `bet_${roundRid}` });
  console.log('Rollback Status:', resRB.status, resRB.data);
  if (resRB.status === 403) {
    console.log('SUCCESS: Rollback blocked as expected');
  } else {
    console.error('FAILURE: Rollback should have been blocked');
  }

  console.log('\n--- 4. Testing Concurrency (Race Condition) ---');
  console.log('Launching 10 simultaneous debits of 100 cents...');
  const tasks = [];
  for (let i = 0; i < 10; i++) {
    tasks.push(callCasino('debit', { userId, amount: 100, transactionId: `conc_${rid}_${i}` }));
  }
  const results = await Promise.all(tasks);
  
  const finalBalances = results
    .filter(r => r.status === 200)
    .map(r => BigInt(r.data.balance));

  const errors = results.filter(r => r.status !== 200);

  console.log('Successful debits:', finalBalances.length);
  console.log('Balances:', finalBalances.map(b => b.toString()));
  
  if (errors.length > 0) {
    console.log('Errors encountered:', errors.length);
    console.log('Sample error:', errors[0].data);
  }
  
  process.exit(0);
}

testIntegrity().catch(console.error);
