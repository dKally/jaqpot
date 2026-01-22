import { z } from 'zod';

export const hmacHeaderSchema = z.object({
  'x-casino-signature': z.string()
    .describe('HMAC-SHA256 signature of the request body using CASINO_SECRET'),
});

export const getBalanceSchema = z.object({
  userId: z.uuid()
    .describe('The unique identifier of the player to retrieve the balance for'),
});

export const getBalanceResponseSchema = z.object({
  userId: z.uuid()
    .describe('User ID'),
  balance: z.string()
    .describe('Player balance in cents (BigInt string)'),
});

export const launchGameSchema = z.object({
  userId: z.uuid()
    .describe('The unique identifier of the user (UUID)'),
  gameId: z.uuid()
    .describe('The ID of the game to be launched'),
}).describe('Schema for initiating a new game session');

export const debitSchema = z.object({
  userId: z.uuid()
    .describe('The user ID for the funds deduction'),
  amount: z.coerce.bigint().positive()
    .describe('Amount to deduct in cents'),
  transactionId: z.string().min(1)
    .describe('Unique transaction ID for idempotency control'),
});

export const debitResponseSchema = z.object({
  userId: z.uuid()
    .describe('User ID'),
  balance: z.string()
    .describe('Updated wallet balance after debit'),
  transactionId: z.string()
    .describe('Transaction reference ID'),
});

export const creditSchema = z.object({
  userId: z.uuid()
    .describe('The user ID to receive the credit'),
  amount: z.coerce.bigint().positive()
    .describe('Amount to credit in cents'),
  transactionId: z.string().min(1)
    .describe('Unique transaction ID for idempotency control'),
});

export const creditResponseSchema = z.object({
  userId: z.uuid()
    .describe('User ID'),
  balance: z.string()
    .describe('Updated wallet balance after credit'),
  transactionId: z.string()
    .describe('Transaction reference ID'),
});

export const rollbackSchema = z.object({
  userId: z.uuid()
    .describe('The user ID for the rollback'),
  transactionId: z.string().min(1)
    .describe('The reference ID of the original transaction to reverse'),
});

export const rollbackResponseSchema = z.object({
  userId: z.uuid()
    .describe('User ID'),
  balance: z.string()
    .describe('Balance after the reversal'),
});
