const SUPABASE_URL = (
  import.meta.env.VITE_SUPABASE_URL || 'https://qnwluswhjevtcejvdunh.supabase.co'
).replace(/\/+$/, '')

const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_HLDHXjRr4mv12VUqIwHbqw_TxMXLkOf'

/**
 * Helper gọi trực tiếp Supabase REST API (/rest/v1/...) từ Frontend với Publishable Key
 */
export async function supabaseFetch(tableOrPath, { method = 'GET', query = '', body, headers = {} } = {}) {
  const cleanPath = tableOrPath.replace(/^\/+/, '')
  const qs = query ? (query.startsWith('?') ? query : `?${query}`) : ''
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${cleanPath}${qs}`, {
    method,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }

  if (!res.ok) {
    throw new Error(data?.message || `Supabase error (${res.status})`)
  }
  return data
}

export { SUPABASE_URL, SUPABASE_KEY }
