import { FastifyInstance } from 'fastify';
import { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { WalletService } from '../services/wallet-service';
import { 
  getBalanceSchema, getBalanceResponseSchema, 
  launchGameSchema,
  debitSchema, debitResponseSchema, 
  creditSchema, creditResponseSchema, 
  rollbackSchema, rollbackResponseSchema,
  hmacHeaderSchema 
} from './schemas';
import { simulateRoundSchema } from './simulate-schema';
import { signBody } from '@/core/security/hmac';

export async function casinoRoutes(app: FastifyInstance) {
  const walletService = new WalletService();
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.post('/casino/getBalance', {
    schema: {
      summary: 'Get Authoritative Balance',
      description: 'Provider callback to retrieve the authoritative player balance. This endpoint must not mutate the state.',
      body: getBalanceSchema,
      headers: hmacHeaderSchema,
      tags: ['Casino'],
      response: {
        200: getBalanceResponseSchema,
      },
    },
  }, async (request, reply) => {
    const { userId } = request.body;
    const result = await walletService.getBalance(userId);
    return reply.send({
      userId,
      balance: result.balance.toString(),
    });
  });

  typedApp.post('/casino/launchGame', {
    schema: {
      summary: 'Initiate Game Launch',
      description: 'Initiated by a frontend or client application. Validates the player and wallet, creates a casino-side game session, and calls the Provider to initialize the corresponding provider-side session.',
      body: launchGameSchema,
      headers: hmacHeaderSchema,
      tags: ['Casino'],
      response: {
        200: z.object({
          roundId: z.string(),
          customerId: z.string(),
          username: z.string(),
        }),
      },
    },
  }, async (request, reply) => {
    const { userId, gameId } = request.body;
    
    // 1. Validate player and wallet
    const balance = await walletService.getBalance(userId);
    console.log(`[Casino] LaunchGame: User ${userId} validated. Balance: ${balance.balance}`);

    // 2. Call Provider to launch
    const providerSecret = process.env.PROVIDER_SECRET!;
    const PROVIDER_URL = `http://localhost:${process.env.PORT || 3000}/provider`;
    
    const launchBody = JSON.stringify({ 
      externalId: userId, 
      username: `player_${userId.slice(0, 4)}`,
      gameId 
    });

    const launchRes = await fetch(`${PROVIDER_URL}/launch`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json', 
        'x-provider-signature': signBody(launchBody, providerSecret) 
      },
      body: launchBody,
    });

    if (launchRes.status !== 200) {
      const error = await launchRes.json();
      return reply.status(launchRes.status as any).send(error);
    }

    const launchData = await launchRes.json();
    return reply.send(launchData);
  });

  typedApp.post('/casino/debit', {
    schema: {
      summary: 'Deduct Betting Funds',
      description: 'Provider callback to deduct funds for a bet. Must validate available balance, apply the debit atomically, and be strictly idempotent.',
      body: debitSchema,
      headers: hmacHeaderSchema,
      tags: ['Casino'],
      response: {
        200: debitResponseSchema,
      },
    },
  }, async (request, reply) => {
    const { userId, amount, transactionId } = request.body;
    const result = await walletService.debit(userId, amount, transactionId);
    return reply.send({
      userId,
      balance: result.balance.toString(),
      transactionId: result.transactionId,
    });
  });

  typedApp.post('/casino/credit', {
    schema: {
      summary: 'Credit Payout Funds',
      description: 'Provider callback to credit funds for a payout. Must be atomic, linked to the corresponding round/bet, and idempotent.',
      body: creditSchema,
      headers: hmacHeaderSchema,
      tags: ['Casino'],
      response: {
        200: creditResponseSchema,
      },
    },
  }, async (request, reply) => {
    const { userId, amount, transactionId } = request.body;
    const result = await walletService.credit(userId, amount, transactionId);
    return reply.send({
      userId,
      balance: result.balance.toString(),
      transactionId: result.transactionId,
    });
  });

  typedApp.post('/casino/rollback', {
    schema: {
      summary: 'Reverse Transaction',
      description: 'Provider callback to reverse a previously accepted bet. Must enforce rollback rules (bets only, no payouts, tombstones) and be idempotent.',
      body: rollbackSchema,
      headers: hmacHeaderSchema,
      tags: ['Casino'],
      response: {
        200: rollbackResponseSchema,
      },
    },
  }, async (request, reply) => {
    const { userId, transactionId } = request.body;
    const result = await walletService.rollback(userId, transactionId);
    return reply.send({
      userId,
      balance: result.balance.toString(),
    });
  });

  typedApp.post('/casino/simulateRound', {
    schema: {
      summary: 'Test-Driver Script',
      description: 'Executes a launch flow and then calls the Provider simulation endpoint. Used to demonstrate a complete end-to-end round.',
      body: simulateRoundSchema,
      tags: ['Test Driver'],
    },
  }, async (request, reply) => {
    const { externalUserId, gameId } = request.body;
    const casinoSecret = process.env.CASINO_SECRET!;
    const providerSecret = process.env.PROVIDER_SECRET!;
    const BASE_URL = `http://localhost:${process.env.PORT || 3000}`;

    // 1. Call /casino/launchGame
    console.log('--- [Test Driver] Step 1: Launch Game ---');
    const launchBody = JSON.stringify({ userId: externalUserId, gameId });
    const launchRes = await fetch(`${BASE_URL}/casino/launchGame`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-casino-signature': signBody(launchBody, casinoSecret) },
      body: launchBody,
    });
    const launchData = await launchRes.json();
    console.log('Launch Response:', launchData);

    if (launchRes.status !== 200) {
      return reply.status(launchRes.status).send(launchData);
    }

    // 2. Call /provider/simulate
    console.log('--- [Test Driver] Step 2: Trigger Simulation ---');
    const simBody = JSON.stringify({ 
      customerId: launchData.customerId, 
      gameId, 
      externalUserId 
    });
    const simRes = await fetch(`${BASE_URL}/provider/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-provider-signature': signBody(simBody, providerSecret) },
      body: simBody,
    });
    const simData = await simRes.json();
    console.log('Simulation Result:', simData);

    return reply.send(simData);
  });
}
