import fastify from 'fastify';
import { serializerCompiler, validatorCompiler, ZodTypeProvider } from 'fastify-type-provider-zod';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { ZodError } from 'zod';
import { AppError } from '../../core/errors/app-error';
import hmacAuthPlugin from './plugins/hmac-auth';
import rawBody from 'fastify-raw-body';

import { jsonSchemaTransform } from 'fastify-type-provider-zod';

export const app = fastify().withTypeProvider<ZodTypeProvider>();

// Zod configuration
app.setValidatorCompiler(validatorCompiler);
app.setSerializerCompiler(serializerCompiler);

// Swagger
app.register(swagger, {
  openapi: {
    info: {
      title: 'Jaqpot Integration API',
      description: 'Technical test for Casino & Game Provider integration',
      version: '1.0.0',
    },
  },
  transform: jsonSchemaTransform,
});

app.register(swaggerUi, {
  routePrefix: '/docs',
});

// Raw Body for HMAC
app.register(rawBody, {
  global: true,
  runFirst: true,
});

// Authentication
app.register(hmacAuthPlugin);

// Routes
import { casinoRoutes } from '../../modules/casino/http/routes';
app.register(casinoRoutes);

import { providerRoutes } from '../../modules/provider/http/routes';
app.register(providerRoutes);

// Global Error Handler
app.setErrorHandler((error, request, reply) => {
  if (error instanceof ZodError) {
    return reply.status(400).send({
      error: 'Validation Error',
      issues: error.flatten().fieldErrors,
    });
  }

  if (error instanceof AppError) {
    return reply.status(error.statusCode).send({
      error: 'Business Error',
      message: error.message,
    });
  }

  request.log.error(error);
  return reply.status(500).send({
    error: 'Internal Server Error',
    message: (error as Error).message || 'An unexpected error occurred',
  });
});
