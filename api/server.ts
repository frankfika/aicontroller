/**
 * local server entry file, for local development
 */
import app from './app.js';
import { Server as SocketIOServer } from 'socket.io';
import { setupSocketIO } from './services/ProcessManager.js';

/**
 * start server with port
 */
const PORT = process.env.PORT || 3001;

const server = app.listen(PORT, () => {
  console.log(`Server ready on port ${PORT}`);
});

// Setup Socket.IO
const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
  }
});
setupSocketIO(io);

/**
 * close server
 */
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

export default app;