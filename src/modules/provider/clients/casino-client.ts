import { signBody } from '@/core/security/hmac';

export class CasinoClient {
  private readonly baseUrl: string;
  private readonly secret: string;

  constructor() {
    this.baseUrl = `http://localhost:${process.env.PORT || 3000}/casino`;
    this.secret = process.env.CASINO_SECRET!;
  }

  private async post(endpoint: string, body: any) {
    const jsonBody = JSON.stringify(body);
    const signature = signBody(jsonBody, this.secret);

    const response = await fetch(`${this.baseUrl}/${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-casino-signature': signature,
      },
      body: jsonBody,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || `Casino API error: ${response.status}`);
    }

    return data;
  }

  async getBalance(userId: string) {
    return this.post('getBalance', { userId });
  }

  async debit(userId: string, amount: bigint, transactionId: string) {
    return this.post('debit', { userId, amount: amount.toString(), transactionId });
  }

  async credit(userId: string, amount: bigint, transactionId: string) {
    return this.post('credit', { userId, amount: amount.toString(), transactionId });
  }

  async rollback(userId: string, transactionId: string) {
    return this.post('rollback', { userId, transactionId });
  }
}
