const http = require('http');
const dotenv = require('dotenv');
const { createApp } = require('./src/app');
const { connectDB } = require('./src/config/db');
const { initSocket } = require('./src/config/socket');

dotenv.config();

const PORT = process.env.PORT || 5000;
const allowedOrigins = [
  process.env.CLIENT_USER_URL || 'http://localhost:5173',
  process.env.CLIENT_ADMIN_URL || 'http://localhost:5174',
];

const app = createApp(allowedOrigins);
const server = http.createServer(app);
const io = initSocket(server, allowedOrigins);

app.set('io', io);

connectDB();

server.listen(PORT, () => {
  console.log(`[Backend] Server is running on http://localhost:${PORT}`);
});
