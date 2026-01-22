import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Signs a request body using HMAC-SHA256
 */
export function signBody(body: string, secret: string): string {
  return createHmac('sha256', secret)
    .update(body)
    .digest('hex');
}

/**
 * Verifies if the provided signature matches the HMAC-SHA256 of the body
 */
export function verifySignature(body: string, signature: string, secret: string): boolean {
  const expectedSignature = signBody(body, secret);

  const signatureBuffer = Buffer.from(signature, 'hex');
  const expectedBuffer = Buffer.from(expectedSignature, 'hex');

  if (signatureBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(signatureBuffer, expectedBuffer);
}
