import express from 'express';
import morgan from 'morgan';
import helmet from 'helmet';
import cors from 'cors';
import { createProxyMiddleware } from 'http-proxy-middleware';
import dotenv from 'dotenv';

dotenv.config();

/**
 * API Gateway basique: proxy vers les microservices.
 * - /api/v1/auth -> http://localhost:4001
 */
const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

const AUTH_TARGET = process.env.AUTH_SERVICE_URL || 'http://localhost:4001';

// Health
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// Proxy Auth service
app.use(
  '/api/v1/auth',
  createProxyMiddleware({
    target: AUTH_TARGET,
    changeOrigin: true,
    pathRewrite: { '^/api/v1/auth': '/api/v1/auth' },
    logLevel: 'silent',
  })
);

const port = Number(process.env.PORT || 4000);
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`[api-gateway] écoute sur http://localhost:${port}`);
});