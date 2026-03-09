import { Server } from 'http';
import app from './app';
import { envVars } from './app/config/env';



async function bootstrap() {

  let server: Server;

  try {


    server = app.listen(envVars.PORT, () => {
      console.log(`Server is running on http://localhost:${envVars.PORT}`);
    });

    console.log("Node runtime version:", process.version);
 
    const exitHandler = () => {
      if (server) {
        server.close(() => {
          console.log('Server closed gracefully.');
          process.exit(1); 
        });
      } else {
        process.exit(1);
      }
    };


    process.on('unhandledRejection', (error) => {
      console.log('Unhandled Rejection is detected, we are closing our server...');
      if (server) {
        server.close(() => {
          console.log(error);
          process.exit(1);
        });
      } else {
        process.exit(1);
      }
    });
  } catch (error) {
    console.error('Error during server startup:', error);
    process.exit(1);
  }
}

bootstrap();