import http from 'node:http';
import { createApp } from './app.js';
import { SHUTDOWN_TIMEOUT_MS } from './config/constants.js';
import { connectDb, disconnectDb } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { authenticateSocketHandshake } from './features/auth/index.js';
import { startAtRiskMonitor, stopAtRiskMonitor } from './features/shipments/index.js';
import { stopSimulation } from './features/simulation/index.js';
import { closeSocket, initSocket } from './shared/realtime/socket.js';

let httpServer = null;
let isShuttingDown = false;

async function startServer() {
  await connectDb();

  const app = createApp();
  httpServer = http.createServer(app);
  initSocket(httpServer, { verifyHandshake: authenticateSocketHandshake });

  httpServer.listen(env.PORT, () => {
    startAtRiskMonitor();
    logger.info('Server listening', {
      feature: 'server',
      port: env.PORT,
      env: env.NODE_ENV,
    });
  });
}

async function shutdown(signal) {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  logger.info('Graceful shutdown initiated', { feature: 'server', signal });

  const forceTimer = setTimeout(() => {
    logger.error('Forced shutdown after timeout', { feature: 'server' });
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceTimer.unref();

  try {
    stopSimulation();
    stopAtRiskMonitor();
    await closeSocket();
    if (httpServer) {
      await new Promise((resolve) => {
        httpServer.close(() => resolve());
      });
    }
    await disconnectDb();
    logger.info('Graceful shutdown complete', { feature: 'server' });
    process.exit(0);
  } catch (err) {
    logger.error('Error during shutdown', {
      feature: 'server',
      message: err.message,
    });
    process.exit(1);
  }
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', {
    feature: 'server',
    reason: reason instanceof Error ? reason.message : String(reason),
  });
});

startServer().catch((err) => {
  logger.error('Failed to start server', {
    feature: 'server',
    message: err.message,
  });
  process.exit(1);
});
