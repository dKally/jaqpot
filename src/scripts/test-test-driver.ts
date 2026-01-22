import 'dotenv/config';

const URL_BASE = 'http://localhost:3000/casino';

async function runTestDriver() {
  const externalUserId = process.argv[2]; 
  const gameId = process.argv[3];

  if (!externalUserId || !gameId) {
    console.error('Usage: npx tsx src/scripts/test-test-driver.ts <external-user-id> <game-id>');
    process.exit(1);
  }

  console.log('--- Triggering Test Driver Simulation ---');
  
  const response = await fetch(`${URL_BASE}/simulateRound`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ externalUserId, gameId }),
  });

  const data = await response.json();
  console.log('Status:', response.status);
  console.log('Response:', data);
}

runTestDriver().catch(console.error);
