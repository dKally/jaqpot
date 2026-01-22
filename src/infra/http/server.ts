import 'dotenv/config';
import { app } from './app';

// BigInt Serialization Patch
(BigInt.prototype as any).toJSON = function () {
  return this.toString();
};

const start = async () => {
  try {
    const port = Number(process.env.PORT) || 3000;
    await app.listen({ port, host: '0.0.0.0' });
    console.log(`Server ready at http://localhost:${port}`);
    console.log(`Documentation at http://localhost:${port}/docs`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
