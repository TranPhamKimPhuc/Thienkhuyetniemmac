import axios from 'axios'

const ADMIN_TOKEN_KEY = 'hsqlq_admin_jwt_token'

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

export async function apiRequest(method, url, data) {
  try {
    const res = await api.request({ method, url, data })
    return res.data
  } catch (err) {
    const msg =
      err?.response?.data?.error ||
      err?.response?.data?.message ||
      err?.message ||
      'Lỗi kết nối máy chủ'
    const error = new Error(msg)
    error.status = err?.response?.status
    throw error
  }
}

export const checkBackendHealth = () => api.get('/health')

export default api
