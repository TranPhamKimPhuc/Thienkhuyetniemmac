let dbStatus = 'not_configured';
let supabaseConfig = null;

async function connectDB() {
  const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const secretKey =
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !secretKey) {
    dbStatus = 'not_configured';
    console.warn('[Supabase] Chưa cấu hình SUPABASE_URL hoặc SUPABASE_SECRET_KEY trong backend/.env');
    return;
  }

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
};
