import { z } from 'zod';

export const hmacProviderHeaderSchema = z.object({
  'x-provider-signature': z.string()
    .describe('HMAC-SHA256 signature of the request body using PROVIDER_SECRET'),
});

export const initSessionSchema = z.object({
  externalId: z.uuid()
    .describe('The user ID provided by the casino platform'),
  username: z.string().min(1)
    .describe('The username of the player for display purposes'),
});

export const playSchema = z.object({
  customerId: z.uuid()
    .describe('The internal provider customer ID'),
  gameId: z.uuid()
    .describe('The provider game ID'),
  betAmount: z.coerce.bigint().positive()
    .describe('The amount to bet in cents (must be a positive integer)'),
});

export const launchSchema = z.object({
  externalId: z.uuid()
    .describe('The user ID on the casino platform side'),
  username: z.string().min(1)
    .describe('The player username'),
  gameId: z.uuid()
    .describe('The ID of the game to be launched'),
}).describe('Schema for launching a game session from the casino side');

export const simulateSchema = z.object({
  customerId: z.uuid()
    .describe('The provider customer ID'),
  gameId: z.uuid()
    .describe('The provider game ID'),
  externalUserId: z.uuid()
    .describe('The casino user ID authoritative for the balance'),
}).describe('Schema for the game simulation demo flow');
