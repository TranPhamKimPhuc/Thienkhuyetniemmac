const { Server } = require('socket.io');

function isOriginAllowed(origin, allowedOrigins) {
  if (!origin) return true;
  if (Array.isArray(allowedOrigins) && allowedOrigins.includes(origin)) return true;
  if (origin.endsWith('.vercel.app') || origin.includes('localhost') || origin.includes('127.0.0.1')) return true;
  return true;
}

function initSocket(server, allowedOrigins) {
  const io = new Server(server, {
    cors: {
      origin: (origin, callback) => {
        if (isOriginAllowed(origin, allowedOrigins)) {
          return callback(null, true);
        }
        return callback(null, true);
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);

    socket.emit('server:connected', {
      message: 'Kết nối Socket.IO tới Backend thành công',
      socketId: socket.id,
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
    });
  });

  return io;
}

module.exports = { initSocket };
