import { db } from '@/infra/database/index';
import { PROVIDER_CUSTOMERS, PROVIDER_GAME_ROUNDS, PROVIDER_BETS } from '@/modules/provider/schemas/index';
import { eq } from 'drizzle-orm';
import { CasinoClient } from '../clients/casino-client';
import { AppError } from '@/core/errors/app-error';

export class GameService {
  private casinoClient = new CasinoClient();

  async initSession(externalId: string, username: string) {
    // 1. Ensure customer exists
    let customer = await db.query.PROVIDER_CUSTOMERS.findFirst({
      where: eq(PROVIDER_CUSTOMERS.externalId, externalId),
    });

    if (!customer) {
      const [newCustomer] = await db.insert(PROVIDER_CUSTOMERS).values({
        externalId,
        username,
      }).returning();
      customer = newCustomer;
    }

    // 2. Get balance from casino
    const casinoData = await this.casinoClient.getBalance(externalId);

    return {
      customerId: customer.id,
      username: customer.username,
      balance: casinoData.balance,
    };
  }

  async play(customerId: string, gameId: string, betAmount: bigint) {
    // 1. Get customer
    const customer = await db.query.PROVIDER_CUSTOMERS.findFirst({
      where: eq(PROVIDER_CUSTOMERS.id, customerId),
    });

    if (!customer) throw new AppError('Customer not found', 404);

    // 2. Open Game Round
    const [round] = await db.insert(PROVIDER_GAME_ROUNDS).values({
      gameId,
      customerId,
      status: 'OPEN',
      currency: 'BRL', // Default for now
    }).returning();

    const transactionId = `bet_${round.id}`;

    try {
      // 3. Debit from Casino
      const debitRes = await this.casinoClient.debit(customer.externalId, betAmount, transactionId);
      const balanceAfterDebit = BigInt(debitRes.balance);

      // 4. Simple RNG Game Logic (50% win chance for demo)
      const isWin = Math.random() > 0.5;
      const payout = isWin ? betAmount * 2n : 0n;

      let balanceAfterCredit = balanceAfterDebit;
      if (isWin) {
        // 5. Credit win to Casino
        const creditRes = await this.casinoClient.credit(customer.externalId, payout, `win_${round.id}`);
        balanceAfterCredit = BigInt(creditRes.balance);
      }

      // 6. Persist Bet & Close Round
      await db.insert(PROVIDER_BETS).values({
        roundId: round.id,
        transactionId,
        amount: betAmount,
        payout,
        casinoBalanceAfter: balanceAfterCredit, // Authoritative snapshot
      });

      // 7. Update Round Totals and Close
      await db.update(PROVIDER_GAME_ROUNDS)
        .set({ 
          status: 'CLOSED', 
          totalBetAmount: betAmount,
          totalPayoutAmount: payout,
          updatedAt: new Date() 
        })
        .where(eq(PROVIDER_GAME_ROUNDS.id, round.id));

      return {
        roundId: round.id,
        isWin,
        payout: payout.toString(),
        balance: balanceAfterCredit.toString(),
      };
    } catch (error) {
      // If debit fails, we should probably cancel the round
      await db.update(PROVIDER_GAME_ROUNDS)
        .set({ status: 'CANCELED', updatedAt: new Date() })
        .where(eq(PROVIDER_GAME_ROUNDS.id, round.id));
      
      throw error;
    }
  }

  async launch(externalId: string, username: string, gameId: string) {
    // 1. Ensure customer exists (logic from initSession)
    let customer = await db.query.PROVIDER_CUSTOMERS.findFirst({
      where: eq(PROVIDER_CUSTOMERS.externalId, externalId),
    });

    if (!customer) {
      const [newCustomer] = await db.insert(PROVIDER_CUSTOMERS).values({
        externalId,
        username,
      }).returning();
      customer = newCustomer;
    }

    // 2. Open Game Round session
    const [round] = await db.insert(PROVIDER_GAME_ROUNDS)
      .values({
        customerId: customer.id,
        gameId,
        status: 'OPEN',
      })
      .returning();

    return { 
      roundId: round.id,
      customerId: customer.id,
      username: customer.username,
    };
  }

  async simulate(customerId: string, gameId: string, externalUserId: string) {
    console.log(`[Simulate] Starting for customer ${customerId}`);

    // 0. Create a Round for the simulation
    const [round] = await db.insert(PROVIDER_GAME_ROUNDS).values({
      gameId,
      customerId,
      status: 'OPEN',
      currency: 'BRL',
    }).returning();

    // 1. getBalance
    const balanceData = await this.casinoClient.getBalance(externalUserId);
    console.log(`[Simulate] Initial Balance: ${balanceData.balance}`);

    // 2. debit (aposta)
    const betTid = `sim_bet_${round.id}`;
    const amount = 1000n;
    const debitResult = await this.casinoClient.debit(externalUserId, amount, betTid);
    const balanceAfterDebit = BigInt(debitResult.balance);
    
    await db.insert(PROVIDER_BETS).values({
      roundId: round.id,
      transactionId: betTid,
      amount: amount,
      payout: 0n,
      casinoBalanceAfter: balanceAfterDebit,
    });
    console.log(`[Simulate] Debit successful. New Balance: ${debitResult.balance}`);

    // 3. credit (ganho)
    const winTid = `sim_win_${round.id}`;
    const payout = 2000n;
    const creditResult = await this.casinoClient.credit(externalUserId, payout, winTid);
    const balanceAfterCredit = BigInt(creditResult.balance);

    await db.insert(PROVIDER_BETS).values({
      roundId: round.id,
      transactionId: winTid,
      amount: 0n,
      payout: payout,
      casinoBalanceAfter: balanceAfterCredit,
    });
    console.log(`[Simulate] Credit successful. New Balance: ${creditResult.balance}`);

    // 4. Update Totals and Close Round
    await db.update(PROVIDER_GAME_ROUNDS)
      .set({ 
        status: 'CLOSED', 
        totalBetAmount: amount, 
        totalPayoutAmount: payout,
        updatedAt: new Date() 
      })
      .where(eq(PROVIDER_GAME_ROUNDS.id, round.id));

    return {
      success: true,
      finalBalance: balanceAfterCredit.toString(),
    };
  }
}
