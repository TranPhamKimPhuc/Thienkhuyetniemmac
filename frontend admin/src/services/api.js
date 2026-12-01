import axios from 'axios'
import { SUPABASE_URL, SUPABASE_KEY } from './supabase'

const ADMIN_TOKEN_KEY = 'hsqlq_admin_jwt_token'
const RPC_MODE_KEY = 'hsqlq_admin_use_rpc_fallback'

export function setAdminAuthToken(token) {
  try {
    if (token) sessionStorage.setItem(ADMIN_TOKEN_KEY, token)
    else sessionStorage.removeItem(ADMIN_TOKEN_KEY)
  } catch {
    // ignore
  }
}

export function getAdminAuthToken() {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY) || ''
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
  const token = getAdminAuthToken()
  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

function mapAdminRouteToRpc(method, url, data = {}) {
  const m = String(method || 'GET').toUpperCase()
  const [rawPath, rawQuery = ''] = String(url || '').split('?')
  const path = rawPath.replace(/\/+$/, '') || '/'
  const params = Object.fromEntries(new URLSearchParams(rawQuery))

  if (m === 'POST' && path === '/auth/login') return { action: 'auth.login', payload: data || {} }
  if (m === 'GET' && path === '/auth/me') return { action: 'auth.me', payload: {} }
  if (m === 'GET' && path === '/auth/profiles') return { action: 'auth.list_profiles', payload: {} }
  if (m === 'POST' && path === '/auth/profiles') return { action: 'auth.create_profile', payload: data || {} }

  const delProfMatch = path.match(/^\/auth\/profiles\/([^/]+)$/)
  if (m === 'DELETE' && delProfMatch) {
    return { action: 'auth.delete_profile', payload: { profile_id: decodeURIComponent(delProfMatch[1]) } }
  }

  if (m === 'GET' && path === '/clans') return { action: 'clans.list', payload: {} }
  if (m === 'GET' && path === '/clans/head-history') return { action: 'clans.head_history', payload: params }
  if (m === 'GET' && path === '/clans/treasury-logs') return { action: 'clans.treasury_logs', payload: params }
  if (m === 'PUT' && path === '/clans/assign-member') return { action: 'clans.assign_member', payload: data || {} }

  const chHeadMatch = path.match(/^\/clans\/([^/]+)\/head$/)
  if (m === 'PUT' && chHeadMatch) {
    return { action: 'clans.change_head', payload: { ...(data || {}), clan_id: decodeURIComponent(chHeadMatch[1]) } }
  }

  if (m === 'GET' && path === '/treasury/admin-overview') return { action: 'treasury.admin_overview', payload: {} }
  if (m === 'POST' && path === '/treasury/admin-adjust') return { action: 'treasury.admin_adjust', payload: data || {} }
  if (m === 'POST' && path === '/treasury/grant-monthly-salary') {
    return { action: 'treasury.grant_monthly_salary', payload: data || {} }
  }
  if (m === 'POST' && path === '/treasury/deposit-collected-tax') {
    return { action: 'treasury.deposit_collected_tax', payload: {} }
  }

  const appPetMatch = path.match(/^\/treasury\/vault\/petitions\/([^/]+)\/approve$/)
  if (m === 'POST' && appPetMatch) {
    return { action: 'treasury.approve_petition', payload: { petition_id: decodeURIComponent(appPetMatch[1]) } }
  }

  const rejPetMatch = path.match(/^\/treasury\/vault\/petitions\/([^/]+)\/reject$/)
  if (m === 'POST' && rejPetMatch) {
    return { action: 'treasury.reject_petition', payload: { petition_id: decodeURIComponent(rejPetMatch[1]) } }
  }

  return null
}

async function callPostgresRpc(method, url, data) {
  const mapped = mapAdminRouteToRpc(method, url, data)
  if (!mapped) {
    throw new Error(`Không tìm thấy endpoint thay thế cho ${method} ${url}`)
  }

  const token = mapped.action === 'auth.login' ? null : getAdminAuthToken() || null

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

    if (shouldFallback && mapAdminRouteToRpc(method, url, data)) {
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
