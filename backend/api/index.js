const dotenv = require('dotenv');
const { createApp } = require('../src/app');
const { connectDB, ensurePgPool } = require('../src/config/db');

dotenv.config();

const allowedOrigins = [
  process.env.CLIENT_USER_URL || 'http://localhost:5173',
  process.env.CLIENT_ADMIN_URL || 'http://localhost:5174',
];

const app = createApp(allowedOrigins);
let initPromise = null;

async function ensureReady() {
  if (!initPromise) {
    initPromise = (async () => {
      await connectDB();
      await ensurePgPool();
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

module.exports = async (req, res) => {
  await ensureReady();
  return app(req, res);
};
