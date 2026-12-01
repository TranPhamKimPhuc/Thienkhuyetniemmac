const { Pool } = require('pg');

let dbStatus = 'not_configured';
let supabaseConfig = null;
let pgPool = null;

function deriveDirectPgConfig() {
  if (process.env.PG_CONNECTION_STRING) {
    return {
      connectionString: process.env.PG_CONNECTION_STRING,
      ssl: { rejectUnauthorized: false },
    };
  }

  const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const dbPassword = process.env.SUPABASE_DB_PASSWORD;
  if (supabaseUrl && dbPassword) {
    try {
      const hostMatch = new URL(supabaseUrl).hostname.match(/^([a-z0-9-]+)\.supabase\.co$/i);
      if (hostMatch) {
        return {
          host: `db.${hostMatch[1]}.supabase.co`,
          port: 5432,
          user: 'postgres',
          password: dbPassword,
          database: 'postgres',
          ssl: { rejectUnauthorized: false },
          max: 10,
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 10000,
        };
      }
    } catch {
      // fall through
    }
  }

  if (process.env.DATABASE_URL) {
    return {
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    };
  }

  return null;
}

async function initPgPool() {
  if (pgPool) return pgPool;
  const pgConfig = deriveDirectPgConfig();
  if (!pgConfig) return null;

  const candidate = new Pool(pgConfig);
  try {
    await candidate.query('SELECT 1');
    pgPool = candidate;
    return pgPool;
  } catch (err) {
    await candidate.end().catch(() => {});
    // Fallback to DATABASE_URL if direct failed and DATABASE_URL differs
    if (process.env.DATABASE_URL && !pgConfig.connectionString) {
      const fallback = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false },
        max: 10,
        connectionTimeoutMillis: 10000,
      });
      try {
        await fallback.query('SELECT 1');
        pgPool = fallback;
        return pgPool;
      } catch (fallbackErr) {
        await fallback.end().catch(() => {});
        console.warn('[Postgres] Kết nối pool thất bại:', err.message, '| Fallback:', fallbackErr.message);
        return null;
      }
    }
    console.warn('[Postgres] Kết nối pool thất bại:', err.message);
    return null;
  }
}

async function connectDB() {
  const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const secretKey =
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !secretKey) {
    dbStatus = 'not_configured';
    console.warn('[Supabase] Chưa cấu hình SUPABASE_URL hoặc SUPABASE_SECRET_KEY trong backend/.env');
  } else {
    supabaseConfig = {
      url: supabaseUrl,
      restUrl: `${supabaseUrl}/rest/v1`,
      secretKey,
      publishableKey: process.env.SUPABASE_PUBLISHABLE_KEY || secretKey,
    };

    dbStatus = 'connecting';
    try {
      const response = await fetch(`${supabaseConfig.restUrl}/`, {
        method: 'GET',
        headers: {
          apikey: secretKey,
          Authorization: `Bearer ${secretKey}`,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }

      dbStatus = 'connected';
      console.log(`[Supabase] Kết nối thành công tới ${supabaseConfig.restUrl}`);
    } catch (err) {
      dbStatus = 'error';
      console.warn('[Supabase] Kết nối thất bại:', err.message);
    }
  }

  const pool = await initPgPool();
  if (pool) {
    if (dbStatus !== 'connected') dbStatus = 'connected';
    console.log('[Postgres] Kết nối transaction pool thành công');
  }
}

function getPgPool() {
  return pgPool;
}

function setPgPool(customPool) {
  pgPool = customPool;
}

async function ensurePgPool() {
  if (pgPool) return pgPool;
  return initPgPool();
}

async function pgQuery(text, params = []) {
  const pool = await ensurePgPool();
  if (!pool) {
    const err = new Error('Kết nối cơ sở dữ liệu PostgreSQL chưa sẵn sàng');
    err.statusCode = 503;
    throw err;
  }
  return pool.query(text, params);
}

/**
 * Thực thi thao tác trong một database transaction (BEGIN ... COMMIT / ROLLBACK).
 * Đảm bảo tính nguyên tử và khóa dòng (SELECT ... FOR UPDATE) tránh race condition.
 */
async function withTransaction(fn) {
  const pool = await ensurePgPool();
  if (!pool) {
    const err = new Error('Kết nối cơ sở dữ liệu PostgreSQL chưa sẵn sàng');
    err.statusCode = 503;
    throw err;
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // ignore rollback errors
    }
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Gọi trực tiếp tới Supabase PostgREST API (/rest/v1/<tableOrPath>)
 * Hỗ trợ đầy đủ khoá mới sb_secret_... và sb_publishable_... của Supabase
 */
async function supabaseRequest(tableOrPath, { method = 'GET', query = '', body, headers = {} } = {}) {
  if (!supabaseConfig) {
    throw new Error('Supabase chưa được khởi tạo. Hãy gọi connectDB() trước.');
  }

  const cleanPath = tableOrPath.replace(/^\/+/, '');
  const queryString = query ? (query.startsWith('?') ? query : `?${query}`) : '';
  const url = `${supabaseConfig.restUrl}/${cleanPath}${queryString}`;

  const res = await fetch(url, {
    method,
    headers: {
      apikey: supabaseConfig.secretKey,
      Authorization: `Bearer ${supabaseConfig.secretKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const err = new Error(
      (data && (data.message || data.error || data.hint)) ||
        `Supabase REST error (${res.status})`
    );
    err.status = res.status;
    err.details = data;
    throw err;
  }

  return data;
}

function getDbStatus() {
  return dbStatus;
}

function getSupabaseConfig() {
  return supabaseConfig;
}

module.exports = {
  connectDB,
  getDbStatus,
  getSupabaseConfig,
  supabaseRequest,
  getPgPool,
  setPgPool,
  ensurePgPool,
  pgQuery,
  withTransaction,
};
