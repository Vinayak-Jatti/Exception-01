import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { API_PREFIX, JSON_BODY_LIMIT } from './config/constants.js';
import { isDbReady } from './config/db.js';
import { env } from './config/env.js';
import { inventoryRouter } from './features/inventory/index.js';
import { shipmentsRouter } from './features/shipments/index.js';
import { simulationRouter } from './features/simulation/index.js';
import { NotFoundError } from './shared/errors/AppError.js';
import { errorHandler } from './shared/middleware/errorHandler.js';
import { requestIdMiddleware } from './shared/middleware/requestId.js';
import { sendSuccess } from './shared/utils/response.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGINS,
      credentials: true,
    })
  );
  app.use(express.json({ limit: JSON_BODY_LIMIT }));
  app.use(requestIdMiddleware);

  app.get('/', (req, res) => {
    return sendSuccess(res, {
      name: 'Dunder Mifflin Supply Chain API',
      health: '/health',
      ready: '/ready',
      api: '/api/v1',
    });
  });

  app.get('/favicon.ico', (req, res) => res.status(204).end());

  app.get('/health', (req, res) => {
    return sendSuccess(res, {
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/ready', (req, res) => {
    const dbReady = isDbReady();
    if (!dbReady) {
      return res.status(503).json({
        data: null,
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'Database connection is not ready',
        },
        meta: { requestId: res.locals.requestId ?? null },
      });
    }

    return sendSuccess(res, {
      status: 'ready',
      db: 'connected',
      timestamp: new Date().toISOString(),
    });
  });

  app.use(`${API_PREFIX}/shipments`, shipmentsRouter);
  app.use(`${API_PREFIX}/simulation`, simulationRouter);
  app.use(`${API_PREFIX}/inventory`, inventoryRouter);

  app.use((req, res, next) => {
    next(new NotFoundError(`Route not found: ${req.method} ${req.originalUrl}`));
  });

  app.use(errorHandler);

  return app;
}
