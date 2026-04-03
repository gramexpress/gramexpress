import http from 'node:http';

import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';

import { connectToDatabase } from './config/db.js';
import { env } from './config/env.js';
import { createApiRouter } from './routes/index.js';
import { seedDatabase } from './services/dataStore.js';

async function bootstrap() {
  await connectToDatabase();
  await seedDatabase();

  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: env.CLIENT_ORIGIN === '*' ? true : env.CLIENT_ORIGIN,
      methods: ['GET', 'POST', 'PATCH'],
    },
  });

  io.on('connection', (socket) => {
    socket.on('join-order', (orderId: string) => {
      socket.join(`order:${orderId}`);
    });
  });

  app.use(
    cors({
      origin: env.CLIENT_ORIGIN === '*' ? true : env.CLIENT_ORIGIN,
    }),
  );
  app.use(express.json());

  app.use(
    '/api',
    createApiRouter((orderId, payload) => {
      io.to(`order:${orderId}`).emit('order:update', payload);
    }),
  );

  app.get('/', (_request, response) => {
    response.json({
      name: 'GramExpress API',
      status: 'ok',
      apiBase: '/api',
    });
  });

  server.listen(env.PORT, () => {
    console.log(`GramExpress API running on http://localhost:${env.PORT}`);
  });
}

bootstrap().catch((error) => {
  console.error('Failed to start GramExpress API.', error);
  process.exit(1);
});
