import http from 'http';
import { Server } from 'socket.io';
import app from './app.js';
import env from './config/env.js';
import connectDB from './config/db.js';
import setupChatSocket from './sockets/chat.socket.js';

async function startServer() {
  await connectDB();

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: env.clientUrls,
      credentials: true,
    },
  });

  app.set('io', io);
  setupChatSocket(io);

  server.listen(env.port, () => {
    console.log(
      `Server running in ${env.nodeEnv} mode (${env.envFile}) on http://localhost:${env.port}`
    );
  });
}

startServer();
