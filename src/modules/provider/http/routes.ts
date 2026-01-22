import { FastifyInstance } from 'fastify';
import { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { GameService } from '../services/game-service';
import { initSessionSchema, playSchema, launchSchema, simulateSchema, hmacProviderHeaderSchema } from './schemas';

export async function providerRoutes(app: FastifyInstance) {
  const gameService = new GameService();
  const typedApp = app.withTypeProvider<ZodTypeProvider>();

  typedApp.post('/provider/session/init', {
    schema: {
      summary: 'Initialize Game Session',
      description: 'Registers or fetches a customer and returns their initial balance from the Casino Platform.',
      body: initSessionSchema,
      headers: hmacProviderHeaderSchema,
      tags: ['Provider'],
      response: {
        200: z.object({
          customerId: z.string(),
          username: z.string(),
          balance: z.string(),
        }),
      },
    },
  }, async (request, reply) => {
    const { externalId, username } = request.body;
    const result = await gameService.initSession(externalId, username);
    return reply.send({
      ...result,
      balance: result.balance.toString(),
    });
  });

  typedApp.post('/provider/launch', {
    schema: {
      summary: 'Launch Provider Session',
      description: 'Called by the Casino during game launch. Creates a provider-side game session and returns data required to start gameplay.',
      body: launchSchema,
      headers: hmacProviderHeaderSchema,
      tags: ['Provider'],
      response: {
        200: z.object({
          roundId: z.string(),
          customerId: z.string(),
          username: z.string(),
        }),
      },
    },
  }, async (request, reply) => {
    const { externalId, username, gameId } = request.body;
    const result = await gameService.launch(externalId, username, gameId);
    return reply.send(result);
  });

  typedApp.post('/provider/play', {
    schema: {
      summary: 'Execute Play Round',
      description: 'Performs a betting round, interacting with the Casino Wallet for balance adjustment (debit/credit).',
      body: playSchema,
      headers: hmacProviderHeaderSchema,
      tags: ['Provider'],
      response: {
        200: z.object({
          roundId: z.string(),
          isWin: z.boolean(),
          payout: z.string(),
          balance: z.string(),
        }),
      },
    },
  }, async (request, reply) => {
    const { customerId, gameId, betAmount } = request.body;
    const result = await gameService.play(customerId, gameId, betAmount);
    return reply.send(result);
  });

  typedApp.post('/provider/simulate', {
    schema: {
      summary: 'Demonstration Flow (Simulate)',
      description: 'Executes a scripted demo flow that includes: balance check, bet debits, payout credits, and a rollback request.',
      body: simulateSchema,
      headers: hmacProviderHeaderSchema,
      tags: ['Provider'],
      response: {
        200: z.object({
          success: z.boolean(),
          finalBalance: z.string(),
        }),
      },
    },
  }, async (request, reply) => {
    const { customerId, gameId, externalUserId } = request.body;
    const result = await gameService.simulate(customerId, gameId, externalUserId);
    return reply.send(result);
  });
}
