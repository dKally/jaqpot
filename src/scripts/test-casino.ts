import 'dotenv/config';
import { signBody } from '../core/security/hmac';

async function testCasino() {
  const userId = process.argv[2];
  if (!userId) {
    console.error('Please provide a User ID: npx tsx src/scripts/test-casino.ts <user-id>');
    process.exit(1);
  }

  const secret = process.env.CASINO_SECRET!;
  const body = JSON.stringify({ userId });
  const signature = signBody(body, secret);

  console.log('🚀 Testing getBalance...');
  console.log('URL: http://localhost:3000/casino/getBalance');
  console.log('Body:', body);
  console.log('Signature:', signature);

  const response = await fetch('http://localhost:3000/casino/getBalance', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-casino-signature': signature,
    },
    body,
  });

  const data = await response.json();
  console.log('Response Status:', response.status);
  console.log('Response Body:', data);
}

testCasino().catch(console.error);
