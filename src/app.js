import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import { createProductRouter } from './routes/products.routes.js';
import authRouter from './routes/auth.routes.js';
import { notFoundMiddleware } from './middlewares/notFound.middleware.js';
import { errorMiddleware } from './middlewares/error.middleware.js';

export function createApp({ productService } = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
  app.use(bodyParser.json({ limit: '100kb' }));

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });
  app.use('/auth', authRouter);
  app.use('/api/products', createProductRouter(productService));
  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}
