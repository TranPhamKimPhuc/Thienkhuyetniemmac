import { supabaseFetch } from './supabase'

const LOCAL_LOG_KEY = 'hsqlq_admin_activity_logs'
const LOCAL_USER_LOG_KEY = 'hsqlq_user_activity_logs'

/* Các nhóm hoạt động trọng yếu của Quản Trị Viên & Kiểm Duyệt Viên được ghi nhận vào lịch sử */
export const ADMIN_IMPORTANT_ACTIONS = {
  LOGIN_LOGOUT: {
    id: 'dang-nhap-dang-xuat',
    label: 'Đăng nhập & Đăng xuất',
  },
  GRANT_ACCOUNT: {
    id: 'cap-tai-khoan',
    label: 'Cấp & Duyệt tài khoản',
  },
  POST_ANNOUNCEMENT: {
    id: 'dang-bai-thong-bao',
    label: 'Đăng bài thông báo',
  },
  TREASURY_APPROVAL: {
    id: 'duyet-ngan-kho',
    label: 'Duyệt tiền ngân khố',
  },
  MEMORIAL_APPROVAL: {
    id: 'phe-tau-su-kien',
    label: 'Phê tấu tham gia sự kiện',
  },
}

/* Bộ lọc loại hoạt động trọng yếu của Quản Trị Viên & Kiểm Duyệt Viên (xếp theo thứ tự mức độ quan trọng từ cao xuống thấp) */
export const ADMIN_ACTION_FILTERS = [
  { id: 'all', label: 'Tất cả hoạt động quan trọng' },
  { id: 'duyet-ngan-kho', label: '01 · Duyệt tiền ngân khố' },
  { id: 'cap-tai-khoan', label: '02 · Duyệt / Cấp tài khoản' },
  { id: 'phe-tau-su-kien', label: '03 · Phê tấu tham gia sự kiện' },
  { id: 'dang-bai-thong-bao', label: '04 · Đăng bài thông báo' },
  { id: 'dang-nhap-dang-xuat', label: '05 · Đăng nhập & Đăng xuất' },
]

/* 5 Nhóm hoạt động trọng tâm của thành viên bên User mà Quản Trị Viên giám sát (xếp theo thứ tự quan trọng từ cao xuống thấp) */
export const USER_FOCUS_CATEGORIES = [
  { id: 'all', label: 'Tất cả 5 nhóm hoạt động' },
  { id: 'trao-doi-tien-bac', label: '01 · Trao đổi tiền bạc' },
  { id: 'mua-sam', label: '02 · Mua sắm' },
  { id: 'tham-gia-hoat-dong', label: '03 · Tham gia đăng ký hoạt động' },
  { id: 'luu-tru-su-dung', label: '04 · Lưu trữ & Sử dụng' },
  { id: 'dang-nhap-dang-xuat', label: '05 · Đăng nhập & Đăng xuất' },
]

function readLocalLogs(key) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeLocalLog(key, entry) {
  try {
    const current = readLocalLogs(key)
    const next = [entry, ...current].slice(0, 200)
    localStorage.setItem(key, JSON.stringify(next))
  } catch {
    // ignore storage errors
  }
}

/**
 * Ghi nhận các hoạt động QUAN TRỌNG của Quản Trị Viên hoặc Kiểm Duyệt Viên:
 * - Đăng nhập / Đăng xuất
 * - Duyệt / Cấp tài khoản cho ai
 * - Đăng bài thông báo nội dung gì
 * - Duyệt tiền ngân khố cho ai / số lượng bao nhiêu
 * - Phê tấu người tham gia sự kiện gì
 */
export async function recordAdminActivity({ user, actionType, actionDetail }) {
  if (!user) return null

  const payload = {
    actor_username: user.username,
    actor_role: user.roleId,
    actor_title: user.roleTitle,
    action_type: actionType,
    action_detail: actionDetail,
  }

  try {
    const created = await supabaseFetch('admin_activity_logs', {
      method: 'POST',
      body: payload,
    })
    const saved = Array.isArray(created) ? created[0] : created
    if (saved) {
      writeLocalLog(LOCAL_LOG_KEY, saved)
      return saved
    }
  } catch (err) {
    console.warn('[ActivityLog] Fallback local log:', err.message)
  }

  const fallbackEntry = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ...payload,
    created_at: new Date().toISOString(),
  }
  writeLocalLog(LOCAL_LOG_KEY, fallbackEntry)
  return fallbackEntry
}

/**
 * Tải danh sách lịch sử đăng nhập & hoạt động quan trọng của Quản Trị Viên và Kiểm Duyệt Viên
 * (Loại bỏ hoàn toàn các log chuyển tab điều hướng hoặc đổi đăng nhập cũ)
 */
export async function fetchAdminActivities() {
  const filterImportant = (list) =>
    (list || []).filter(
      (item) =>
        item.action_type !== 'Thao tác điều hướng' &&
        item.action_type !== 'Đổi đăng nhập'
    )

  try {
    const rows = await supabaseFetch('admin_activity_logs', {
      method: 'GET',
      query: 'select=*&order=created_at.desc&limit=200',
    })
    if (Array.isArray(rows)) {
      return filterImportant(rows)
    }
  } catch (err) {
    console.warn('[ActivityLog] Dùng dữ liệu local:', err.message)
  }
  return filterImportant(readLocalLogs(LOCAL_LOG_KEY))
}

/**
 * Tải toàn bộ danh sách lịch sử hoạt động của các Thành Viên bên User
 * (chỉ tập trung vào 5 nhóm: Mua sắm, Trao đổi tiền bạc, Đăng nhập/Đăng xuất, Lưu trữ & Sử dụng, Tham gia đăng ký hoạt động)
 */
export async function fetchUserActivities() {
  try {
    const rows = await supabaseFetch('user_activity_logs', {
      method: 'GET',
      query: 'select=*&order=created_at.desc&limit=200',
    })
    if (Array.isArray(rows)) {
      return rows
    }
  } catch (err) {
    console.warn('[UserActivityLog] Dùng dữ liệu local:', err.message)
  }
  return readLocalLogs(LOCAL_USER_LOG_KEY)
}

/**
 * Xóa toàn bộ lịch sử làm sạch dữ liệu trên Supabase & LocalStorage
 * CHỈ QUẢN TRỊ VIÊN (roleId === 'quan-tri-vien') mới được phép gọi hàm này
 */
export async function clearAllActivityData({ currentAdmin, target = 'all' }) {
  const isQuanTriVien =
    currentAdmin &&
    (currentAdmin.roleId === 'quan-tri-vien' ||
      String(currentAdmin.username || '').trim().toLowerCase() === 'quản trị viên')

  if (!isQuanTriVien) {
    throw new Error('Chỉ có Quản Trị Viên mới được phép xóa toàn bộ lịch sử làm sạch dữ liệu.')
  }

  const tasks = []
  if (target === 'admin' || target === 'all') {
    tasks.push(
      supabaseFetch('admin_activity_logs', {
        method: 'DELETE',
        query: 'id=not.is.null',
      })
    )
    try {
      localStorage.removeItem(LOCAL_LOG_KEY)
    } catch {
      // ignore
    }
  }

  if (target === 'user' || target === 'all') {
    tasks.push(
      supabaseFetch('user_activity_logs', {
        method: 'DELETE',
        query: 'id=not.is.null',
      })
    )
    try {
      localStorage.removeItem(LOCAL_USER_LOG_KEY)
    } catch {
      // ignore
    }
  }

  await Promise.all(tasks)
  return true
}

/**
 * Định dạng Ngày Tháng & Thời Gian chi tiết (Ví dụ: 26/11/2026 · 19:18:05)
 */
export function formatActivityDateTime(isoString) {
  const date = isoString ? new Date(isoString) : new Date()
  if (Number.isNaN(date.getTime())) {
    return { dateStr: '--/--/----', timeStr: '--:--:--', fullStr: '--' }
  }

  const pad = (n) => String(n).padStart(2, '0')
  const day = pad(date.getDate())
  const month = pad(date.getMonth() + 1)
  const year = date.getFullYear()
  const hours = pad(date.getHours())
  const minutes = pad(date.getMinutes())
  const seconds = pad(date.getSeconds())

  return {
    dateStr: `${day}/${month}/${year}`,
    timeStr: `${hours}:${minutes}:${seconds}`,
    fullStr: `${day}/${month}/${year} · ${hours}:${minutes}:${seconds}`,
  }
}
