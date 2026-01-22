import { z } from 'zod';

export const simulateRoundSchema = z.object({
  externalUserId: z.string().uuid().describe('Casino User ID'),
  gameId: z.string().uuid().describe('Provider Game ID'),
});
