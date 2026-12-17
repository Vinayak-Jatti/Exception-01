import { Server } from 'socket.io';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';

let ioInstance = null;

export function initSocket(httpServer, options = {}) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.CORS_ORIGINS,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  if (typeof options.verifyHandshake === 'function') {
    ioInstance.use(options.verifyHandshake);
  }

  ioInstance.on('connection', (socket) => {
    logger.debug('Socket client connected', {
      feature: 'realtime',
      socketId: socket.id,
    });

    socket.on('disconnect', (reason) => {
      logger.debug('Socket client disconnected', {
        feature: 'realtime',
        socketId: socket.id,
        reason,
      });
    });
  });

  return ioInstance;
}

export function emitRealtimeEvent(eventName, payload) {
  if (!ioInstance) {
    return;
  }
  ioInstance.emit(eventName, payload);
}

export async function closeSocket() {
  if (ioInstance) {
    await new Promise((resolve) => {
      ioInstance.close(() => resolve());
    });
    ioInstance = null;
  }
}
