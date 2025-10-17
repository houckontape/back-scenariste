import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { authRouter } from './routes/authRoutes.js';
import { redisHealthcheck, sequelizeHealthcheck } from '@shared/libs';

/**
 * Crée et configure l'application Express.
 */
export function createApp() {
  const app = express();

  // Middlewares globaux
  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(morgan('dev'));

  // Healthcheck
  app.get('/health', async (_req, res) => {
    try {
      await Promise.all([sequelizeHealthcheck(), redisHealthcheck()]);
      res.json({ status: 'ok' });
    } catch (e: any) {
      res.status(500).json({ status: 'error', error: e?.message || 'unknown' });
    }
  });

  // Routes API
  app.use('/api/v1/auth', authRouter);

  // 404
  app.use((_req, res) => res.status(404).json({ message: 'Not Found' }));

  // Gestion d'erreurs
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: any, _req: any, res: any, _next: any) => {
    const status = err.status || 400;
    res.status(status).json({ message: err.message || 'Erreur', details: err?.issues || undefined });
  });

  return app;
}