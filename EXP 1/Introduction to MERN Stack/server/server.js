const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const config = require('./config/env');
const { connectDB } = require('./config/db');
const { setIO } = require('./services/socketService');
const { seedIfEmpty } = require('./utils/seed');
const app = require('./app');

async function startServer() {
  const dbInfo = await connectDB();

  // Auto-seed sample data on fresh/in-memory DB so local dev is immediately testable
  if (dbInfo.mode === 'memory') {
    await seedIfEmpty();
  }

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: [config.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Optional Socket.IO JWT room binding for role/user targeted broadcasts
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (token) {
      try {
        const decoded = jwt.verify(token, config.jwtSecret);
        socket.user = decoded;
      } catch (_err) {
        // Allow public socket connection but without privileged rooms
      }
    }
    next();
  });

  io.on('connection', (socket) => {
    if (socket.user) {
      socket.join(`user:${socket.user.id}`);
      socket.join(`role:${socket.user.role}`);
    }
    socket.on('disconnect', () => {});
  });

  setIO(io);

  server.listen(config.port, () => {
    console.log(`Server running in ${config.nodeEnv} mode on http://localhost:${config.port}`);
  });

  return { server, io };
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = { startServer };
