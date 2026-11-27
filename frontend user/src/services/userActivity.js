import { supabaseFetch } from './supabase'

const LOCAL_USER_LOG_KEY = 'hsqlq_user_activity_logs'

export const USER_ACTIVITY_CATEGORIES = {
  LOGIN_LOGOUT: {
    id: 'dang-nhap-dang-xuat',
    label: 'Đăng nhập & Đăng xuất',
  },
  SHOPPING: {
    id: 'mua-sam',
    label: 'Mua sắm',
  },
  MONEY_EXCHANGE: {
    id: 'trao-doi-tien-bac',
    label: 'Trao đổi tiền bạc',
  },
  STORAGE_USAGE: {
    id: 'luu-tru-su-dung',
    label: 'Lưu trữ & Sử dụng',
  },
  EVENT_REGISTRATION: {
    id: 'tham-gia-hoat-dong',
    label: 'Tham gia đăng ký hoạt động',
  },
}

/**
 * Ghi nhận hoạt động của thành viên bên User lên Supabase để Quản Trị Viên theo dõi
 * Chỉ tập trung vào 5 nhóm:
 * - Đăng nhập & Đăng xuất (dang-nhap-dang-xuat)
 * - Mua sắm (mua-sam)
 * - Trao đổi tiền bạc (trao-doi-tien-bac)
 * - Lưu trữ & Sử dụng (luu-tru-su-dung)
 * - Tham gia đăng ký hoạt động (tham-gia-hoat-dong)
 */
export async function recordUserActivity({
  username,
  displayName = '',
  roleId,
  roleTitle,
  category,
  actionDetail,
  amountChange = '',
}) {
  const catObj =
    Object.values(USER_ACTIVITY_CATEGORIES).find((c) => c.id === category) ||
    USER_ACTIVITY_CATEGORIES.LOGIN_LOGOUT

  const payload = {
    username: username || 'Khách Quan',
    display_name: displayName || username || 'Khách Quan',
    role_id: roleId || 'khach-quan',
    role_title: roleTitle || 'Khách Quan Ghé Thăm',
    category: catObj.id,
    category_label: catObj.label,
    action_detail: actionDetail,
    amount_change: amountChange,
  }

  try {
    const created = await supabaseFetch('user_activity_logs', {
      method: 'POST',
      body: payload,
    })
    return Array.isArray(created) ? created[0] : created
  } catch (err) {
    console.warn('[UserActivity] Fallback local log:', err.message)
    try {
      const raw = localStorage.getItem(LOCAL_USER_LOG_KEY)
      const list = raw ? JSON.parse(raw) : []
      const fallback = {
        id: `user-local-${Date.now()}`,
        ...payload,
        created_at: new Date().toISOString(),
      }
      localStorage.setItem(LOCAL_USER_LOG_KEY, JSON.stringify([fallback, ...list].slice(0, 200)))
      return fallback
    } catch {
      return null
    }
  }
}
