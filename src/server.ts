import { createServer } from 'http';
import mongoose from 'mongoose';
import app from './app';
import { envVars } from './app/config/env';
import { initSocket } from './app/socket/socket';
import { whatsAppService } from './app/modules/WhatsApp/whatsapp.service';


let httpServer: ReturnType<typeof createServer>;

const startServer = async () => {
  try {
    await mongoose.connect(envVars.DB_URL);
    console.log('MongoDB connected');


    httpServer = createServer(app);
    initSocket(httpServer);

    httpServer.listen(envVars.PORT, () => {
      console.log(`Server running on port ${envVars.PORT} [${envVars.NODE_ENV}]`);
      console.log('Node runtime version:', process.version);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

(async () => {
  await startServer();
})();

const shutdown = (signal: string) => {
  console.log(`${signal} received. Graceful shutdown...`);

  if (!httpServer) {
    process.exit(0);
  }

  httpServer.close(async () => {
    console.log('HTTP server closed');

    try {
      await mongoose.connection.close();
      console.log('MongoDB connection closed');
      process.exit(0);
    } catch (error) {
      console.error('Error while closing MongoDB connection:', error);
      process.exit(1);
    }
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', async () => {
  await whatsAppService.shutdown();
  process.exit(0);
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
  shutdown('unhandledRejection');
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  shutdown('uncaughtException');
});