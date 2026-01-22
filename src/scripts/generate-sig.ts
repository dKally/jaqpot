import { createHmac } from 'node:crypto';

const secret = process.argv[2];
const body = process.argv[3];

if (!secret || !body) {
  console.log('Uso: npx tsx src/scripts/generate-sig.ts <SECRET> <JSON_BODY>');
  console.log('Exemplo: npx tsx src/scripts/generate-sig.ts casino_very_safe_secret \'{"userId":"uuid-aqui"}\'');
  process.exit(1);
}

const signature = createHmac('sha256', secret)
  .update(body)
  .digest('hex');

console.log('\n--- Resultado ---');
console.log('Assinatura:', signature);
console.log('-----------------\n');
