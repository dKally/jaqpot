import { db } from '@/infra/database/index';
import { CASINO_WALLETS, CASINO_TRANSACTIONS } from '@/modules/casino/schemas/index';
import { eq, and } from 'drizzle-orm';
import { AppError } from '@/core/errors/app-error';

export class WalletService {
  async getBalance(userId: string) {
    const wallet = await db.query.CASINO_WALLETS.findFirst({
      where: eq(CASINO_WALLETS.userId, userId),
    });

    if (!wallet) {
      throw new AppError('Wallet not found for user', 404);
    }

    return {
      balance: wallet.balance,
    };
  }

  async debit(userId: string, amount: bigint, referenceId: string) {
    return await db.transaction(async (tx) => {
      // 1. Strict Idempotency & Response Cache Check
      const existingTx = await tx.query.CASINO_TRANSACTIONS.findFirst({
        where: eq(CASINO_TRANSACTIONS.referenceId, referenceId),
      });

      if (existingTx) {
        if (existingTx.responseCache) {
          return JSON.parse(existingTx.responseCache, (key, value) => 
            typeof value === 'string' && /^\d+n$/.test(value) ? BigInt(value.slice(0, -1)) : value
          );
        }
        
        const wallet = await tx.query.CASINO_WALLETS.findFirst({
          where: eq(CASINO_WALLETS.userId, userId),
        });
        return { balance: wallet?.balance || 0n, transactionId: existingTx.id };
      }

      // 2. Fetch Wallet with Row-Level Locking (FOR UPDATE)
      const wallets = await tx
        .select()
        .from(CASINO_WALLETS)
        .where(eq(CASINO_WALLETS.userId, userId))
        .for('update');

      const wallet = wallets[0];

      if (!wallet) {
        throw new AppError('Wallet not found', 404);
      }

      // 3. Check Balance
      if (wallet.balance < amount) {
        throw new AppError('Insufficient balance', 402);
      }

      // 4. Update Balance
      const newBalance = wallet.balance - amount;
      await tx
        .update(CASINO_WALLETS)
        .set({ balance: newBalance, updatedAt: new Date() })
        .where(eq(CASINO_WALLETS.id, wallet.id));

      // 5. Create Transaction Record
      const [newTransaction] = await tx
        .insert(CASINO_TRANSACTIONS)
        .values({
          walletId: wallet.id,
          type: 'BET',
          amount: amount,
          referenceId: referenceId,
        })
        .returning();
      
      const response = {
        balance: newBalance,
        transactionId: newTransaction.id
      };
      
      // Update cache
      await tx.update(CASINO_TRANSACTIONS)
        .set({ 
          responseCache: JSON.stringify(response, (key, value) => 
            typeof value === 'bigint' ? value.toString() + 'n' : value
          ) 
        })
        .where(eq(CASINO_TRANSACTIONS.id, newTransaction.id));

      return response;
    });
  }

  async credit(userId: string, amount: bigint, referenceId: string) {
    return await db.transaction(async (tx) => {
      // 1. Strict Idempotency Check
      const existingTx = await tx.query.CASINO_TRANSACTIONS.findFirst({
        where: eq(CASINO_TRANSACTIONS.referenceId, referenceId),
      });

      if (existingTx) {
        if (existingTx.responseCache) {
          return JSON.parse(existingTx.responseCache, (key, value) => 
            typeof value === 'string' && /^\d+n$/.test(value) ? BigInt(value.slice(0, -1)) : value
          );
        }
        
        const wallet = await tx.query.CASINO_WALLETS.findFirst({
          where: eq(CASINO_WALLETS.userId, userId),
        });
        return { balance: wallet?.balance || 0n, transactionId: existingTx.id };
      }

      // 2. Fetch Wallet with Row-Level Locking
      const wallets = await tx
        .select()
        .from(CASINO_WALLETS)
        .where(eq(CASINO_WALLETS.userId, userId))
        .for('update');

      const wallet = wallets[0];

      if (!wallet) {
        throw new AppError('Wallet not found', 404);
      }

      // 3. Update Balance
      const newBalance = wallet.balance + amount;
      await tx
        .update(CASINO_WALLETS)
        .set({ balance: newBalance, updatedAt: new Date() })
        .where(eq(CASINO_WALLETS.id, wallet.id));

      // 4. Create Transaction Record
      const [newTransaction] = await tx
        .insert(CASINO_TRANSACTIONS)
        .values({
          walletId: wallet.id,
          type: 'WIN',
          amount: amount,
          referenceId: referenceId,
        })
        .returning();

      const response = {
        balance: newBalance,
        transactionId: newTransaction.id
      };

      // Update cache
      await tx.update(CASINO_TRANSACTIONS)
        .set({ 
          responseCache: JSON.stringify(response, (key, value) => 
            typeof value === 'bigint' ? value.toString() + 'n' : value
          ) 
        })
        .where(eq(CASINO_TRANSACTIONS.id, newTransaction.id));

      return response;
    });
  }

  async rollback(userId: string, referenceId: string) {
    return await db.transaction(async (tx) => {
      // 1. Check Idempotency for Rollback
      const existingRollback = await tx.query.CASINO_TRANSACTIONS.findFirst({
        where: eq(CASINO_TRANSACTIONS.referenceId, `rollback_${referenceId}`),
      });

      if (existingRollback) {
        if (existingRollback.responseCache) {
          return JSON.parse(existingRollback.responseCache, (key, value) => 
            typeof value === 'string' && /^\d+n$/.test(value) ? BigInt(value.slice(0, -1)) : value
          );
        }
      }

      // 2. Find the original transaction
      const originalTx = await tx.query.CASINO_TRANSACTIONS.findFirst({
        where: eq(CASINO_TRANSACTIONS.referenceId, referenceId),
      });

      // 3. Fetch Wallet with Row-Level Locking
      const wallets = await tx
        .select()
        .from(CASINO_WALLETS)
        .where(eq(CASINO_WALLETS.userId, userId))
        .for('update');

      const wallet = wallets[0];

      if (!wallet) {
        throw new AppError('Wallet not found', 404);
      }

      // 4. Tombstone Rule Logic (Prevent Future Debit)
      if (!originalTx) {
        await tx.insert(CASINO_TRANSACTIONS).values({
          walletId: wallet.id,
          type: 'TOMBSTONE',
          amount: 0n,
          referenceId: referenceId,
        });

        const response = { balance: wallet.balance };
        
        // Save to rollback idempotency cache
        await tx.insert(CASINO_TRANSACTIONS).values({
          walletId: wallet.id,
          type: 'ROLLBACK',
          amount: 0n,
          referenceId: `rollback_${referenceId}`,
          responseCache: JSON.stringify(response, (key, value) => 
            typeof value === 'bigint' ? value.toString() + 'n' : value
          )
        });

        return response;
      }

      // 5. Block Rollback if Win/Credit already exists for this round
      const roundId = referenceId.replace('bet_', '').replace('win_', '');
      const winTx = await tx.query.CASINO_TRANSACTIONS.findFirst({
        where: and(
          eq(CASINO_TRANSACTIONS.walletId, wallet.id),
          eq(CASINO_TRANSACTIONS.referenceId, `win_${roundId}`)
        )
      });

      if (winTx) {
        throw new AppError('Cannot rollback a transaction that already has a win/credit', 403);
      }

      // 6. Execute Rollback
      if (originalTx.type === 'BET') {
         const newBalance = wallet.balance + originalTx.amount;
         await tx
           .update(CASINO_WALLETS)
           .set({ balance: newBalance, updatedAt: new Date() })
           .where(eq(CASINO_WALLETS.id, wallet.id));
         
         const response = { balance: newBalance };

         await tx.insert(CASINO_TRANSACTIONS).values({
            walletId: wallet.id,
            type: 'ROLLBACK', 
            amount: originalTx.amount,
            referenceId: `rollback_${referenceId}`,
            responseCache: JSON.stringify(response, (key, value) => 
              typeof value === 'bigint' ? value.toString() + 'n' : value
            )
          });

        return response;
      }

      return { balance: wallet.balance };
    });
  }
}
