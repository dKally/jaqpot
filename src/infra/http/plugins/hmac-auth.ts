import { FastifyPluginAsync } from 'fastify';
import fp from 'fastify-plugin';
import { verifySignature } from '../../../core/security/hmac';

const hmacAuthPlugin: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preHandler', async (request, reply) => {
    const url = request.url;
    
    // We use rawBody to ensure BigInt coercion doesn't break HMAC verification
    // fallback to stringified body ONLY if rawBody is missing (shouldn't happen with our config)
    const body = request.rawBody?.toString() || JSON.stringify(request.body) || '';

    if (url.startsWith('/casino') && url !== '/casino/simulateRound') {
      const signature = request.headers['x-casino-signature'] as string;
      const secret = process.env.CASINO_SECRET!;

      if (!signature || !verifySignature(body, signature, secret)) {
        return reply.status(401).send({ error: 'Unauthorized', message: 'Invalid casino signature' });
      }
    }

    if (url.startsWith('/provider')) {
      const signature = request.headers['x-provider-signature'] as string;
      const secret = process.env.PROVIDER_SECRET!;

      if (!signature || !verifySignature(body, signature, secret)) {
        return reply.status(401).send({ error: 'Unauthorized', message: 'Invalid provider signature' });
      }
    }
  });
};

export default fp(hmacAuthPlugin, {
  name: 'hmac-auth',
});
