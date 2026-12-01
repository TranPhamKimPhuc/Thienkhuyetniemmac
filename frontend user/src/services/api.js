import axios from 'axios'
import { SUPABASE_URL, SUPABASE_KEY } from './supabase'

const USER_TOKEN_KEY = 'hsqlq_user_jwt_token'
const RPC_MODE_KEY = 'hsqlq_user_use_rpc_fallback'

export function setUserAuthToken(token) {
  try {
    if (token) sessionStorage.setItem(USER_TOKEN_KEY, token)
    else sessionStorage.removeItem(USER_TOKEN_KEY)
  } catch {
    // ignore storage errors
  }
}

export function getUserAuthToken() {
  try {
    return sessionStorage.getItem(USER_TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

function isRpcModePreferred() {
  try {
    return sessionStorage.getItem(RPC_MODE_KEY) === '1'
  } catch {
    return false
  }
}

function markRpcModePreferred() {
  try {
    sessionStorage.setItem(RPC_MODE_KEY, '1')
  } catch {
    // ignore
  }
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = getUserAuthToken()
  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

function mapRouteToRpc(method, url, data = {}) {
  const m = String(method || 'GET').toUpperCase()
  const [rawPath, rawQuery = ''] = String(url || '').split('?')
  const path = rawPath.replace(/\/+$/, '') || '/'
  const params = Object.fromEntries(new URLSearchParams(rawQuery))

  if (m === 'POST' && path === '/auth/login') return { action: 'auth.login', payload: data || {} }
  if (m === 'GET' && path === '/auth/me') return { action: 'auth.me', payload: {} }

  if (m === 'GET' && path === '/treasury/config') return { action: 'treasury.config', payload: {} }
  if (m === 'GET' && path === '/treasury/overview') return { action: 'treasury.user_overview', payload: {} }
  if (m === 'POST' && path === '/treasury/pay-tax') return { action: 'treasury.pay_tax', payload: {} }
  if (m === 'POST' && path === '/treasury/transfer') return { action: 'treasury.transfer', payload: data || {} }
  if (m === 'POST' && path === '/treasury/land-yield') return { action: 'treasury.land_yield', payload: {} }
  if (m === 'POST' && path === '/treasury/market/cho-dien') return { action: 'treasury.buy_cho_dien', payload: data || {} }
  if (m === 'POST' && path === '/treasury/market/night-trade') return { action: 'treasury.night_trade', payload: data || {} }
  if (m === 'POST' && path === '/treasury/vault/petition') return { action: 'treasury.vault_petition', payload: data || {} }

  if (m === 'GET' && path === '/clans/my-treasury') return { action: 'clans.my_treasury', payload: params }

  const depMatch = path.match(/^\/clans\/([^/]+)\/treasury\/deposit$/)
  if (m === 'POST' && depMatch) {
    return { action: 'clans.deposit', payload: { ...(data || {}), clan_id: decodeURIComponent(depMatch[1]) } }
  }

  const witMatch = path.match(/^\/clans\/([^/]+)\/treasury\/withdraw$/)
  if (m === 'POST' && witMatch) {
    return { action: 'clans.withdraw', payload: { ...(data || {}), clan_id: decodeURIComponent(witMatch[1]) } }
  }

  return null
}

async function callPostgresRpc(method, url, data) {
  const mapped = mapRouteToRpc(method, url, data)
  if (!mapped) {
    throw new Error(`Không tìm thấy endpoint thay thế cho ${method} ${url}`)
  }

  const token = mapped.action === 'auth.login' || mapped.action === 'treasury.config' ? null : getUserAuthToken() || null

  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/hsqlq_rpc`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      p_action: mapped.action,
      p_token: token,
      p_payload: mapped.payload,
    }),
  })

  const text = await res.text()
  let parsed = null
  try {
    parsed = text ? JSON.parse(text) : null
  } catch {
    parsed = null
  }

  if (!res.ok) {
    const rawMsg = parsed?.message || parsed?.error || `Lỗi kết nối máy chủ (${res.status})`
    const httpMatch = String(rawMsg).match(/^HTTP_(\d{3}):([\s\S]+)$/)
    const status = httpMatch ? Number(httpMatch[1]) : res.status
    const cleanMsg = httpMatch ? httpMatch[2].trim() : rawMsg
    const error = new Error(cleanMsg)
    error.status = status
    throw error
  }

  return parsed
}

export async function apiRequest(method, url, data) {
  if (isRpcModePreferred()) {
    return callPostgresRpc(method, url, data)
  }

  try {
    const res = await api.request({ method, url, data })
    // Nếu static host trả về HTML index.html với status 200 (SPA fallback) thay vì JSON backend
    if (typeof res.data === 'string' && res.data.trim().startsWith('<')) {
      markRpcModePreferred()
      return callPostgresRpc(method, url, data)
    }
    return res.data
  } catch (err) {
    const status = err?.response?.status
    const hasExpressJsonError = Boolean(
      err?.response?.data && typeof err.response.data === 'object' && err.response.data.error
    )
    const shouldFallback =
      !hasExpressJsonError &&
      (status === 405 || status === 404 || status === 502 || status === 503 || status === 504 || !err?.response)

    if (shouldFallback && mapRouteToRpc(method, url, data)) {
      if (status === 405 || status === 404) {
        markRpcModePreferred()
      }
      return callPostgresRpc(method, url, data)
    }

    const msg =
      err?.response?.data?.error ||
      err?.response?.data?.message ||
      err?.message ||
      'Lỗi kết nối máy chủ'
    const error = new Error(msg)
    error.status = status
    throw error
  }
}

export const checkBackendHealth = () => api.get('/health')

export default api
