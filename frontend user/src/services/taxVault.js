import { supabaseFetch } from './supabase'

export const TAX_VAULT_ACCOUNT_USERNAME = 'Quản Trị Viên'
export const LOCAL_STORAGE_TAX_KEY = 'hsqlq_thue_dan_vault'
export const CATEGORY_DON_RUT = 'don-rut-thue-dan'

/**
 * Lấy số dư Quỹ Thuế Dân từ Supabase (lưu ở silver_balance của tài khoản Quản Trị Viên)
 */
export async function fetchTaxVaultBalance() {
  try {
    const rows = await supabaseFetch('profiles', {
      method: 'GET',
      query: `username=eq.${encodeURIComponent(TAX_VAULT_ACCOUNT_USERNAME)}&select=id,username,silver_balance`,
    })
    if (Array.isArray(rows) && rows.length > 0) {
      const bal = Math.max(0, Number(rows[0].silver_balance) || 0)
      try {
        localStorage.setItem(LOCAL_STORAGE_TAX_KEY, String(bal))
      } catch {}
      return bal
    }
  } catch (err) {
    console.warn('[TaxVault] Lỗi tải số dư Thuế Dân từ Supabase:', err.message)
  }

  try {
    const cached = localStorage.getItem(LOCAL_STORAGE_TAX_KEY)
    return Math.max(0, Number(cached) || 0)
  } catch {
    return 0
  }
}

/**
 * Cập nhật số dư Quỹ Thuế Dân lên Supabase
 */
export async function saveTaxVaultBalance(newBalance) {
  const safeBal = Math.max(0, Math.round(Number(newBalance) || 0))
  try {
    await supabaseFetch('profiles', {
      method: 'PATCH',
      query: `username=eq.${encodeURIComponent(TAX_VAULT_ACCOUNT_USERNAME)}`,
      body: { silver_balance: safeBal },
    })
  } catch (err) {
    console.error('[TaxVault] Lỗi lưu số dư Thuế Dân:', err.message)
  }

  try {
    localStorage.setItem(LOCAL_STORAGE_TAX_KEY, String(safeBal))
  } catch {}
  return safeBal
}

/**
 * Lấy danh sách các đơn rút thuế dân của Hoàng Đế hiện tại
 */
export async function fetchEmperorPetitions(username) {
  try {
    const rows = await supabaseFetch('posts', {
      method: 'GET',
      query: `category=eq.${CATEGORY_DON_RUT}&select=*&order=created_at.desc`,
    })
    if (!Array.isArray(rows)) return []
    if (!username) return rows
    return rows.filter((r) => {
      try {
        const c = JSON.parse(r.content)
        return (
          c.emperor_username === username ||
          r.author_name === username ||
          String(r.author_name || '').toLowerCase() === String(username).toLowerCase()
        )
      } catch {
        return r.author_name === username
      }
    })
  } catch (err) {
    console.warn('[TaxVault] Lỗi tải danh sách đơn của hoàng đế:', err.message)
    return []
  }
}

/**
 * Hoàng Đế làm đơn xin rút tiền từ Thuế Dân:
 * Hệ thống sẽ TỰ TRỪ NGAY số tiền đó khỏi Quỹ Thuế Dân và ghi nhận đơn ở trạng thái 'pending'
 */
export async function submitWithdrawalPetition({
  emperorUsername,
  emperorDisplayName,
  amount,
  reason,
  authorId = null,
}) {
  const withdrawAmount = Math.max(0, Math.round(Number(amount) || 0))
  if (withdrawAmount <= 0) {
    throw new Error('Số lượng ngân lượng muốn rút phải lớn hơn 0.')
  }
  if (!reason || !reason.trim()) {
    throw new Error('Vui lòng ghi rõ lý do trình bày xin trích rút ngân khố.')
  }

  const currentVault = await fetchTaxVaultBalance()
  if (withdrawAmount > currentVault) {
    throw new Error(
      `Số dư Quỹ Thuế Dân hiện chỉ còn ${currentVault.toLocaleString()} lượng, không đủ để trích rút ${withdrawAmount.toLocaleString()} lượng!`
    )
  }

  // 1. Tự trừ ngay vào quỹ Thuế Dân
  const nextVault = currentVault - withdrawAmount
  await saveTaxVaultBalance(nextVault)

  // 2. Tạo đơn trong bảng posts với category = 'don-rut-thue-dan'
  const petitionPayload = {
    amount: withdrawAmount,
    reason: reason.trim(),
    emperor_username: emperorUsername,
    emperor_display_name: emperorDisplayName || emperorUsername,
    created_at: new Date().toISOString(),
  }

  const created = await supabaseFetch('posts', {
    method: 'POST',
    body: {
      author_id: authorId || null,
      author_name: emperorDisplayName || emperorUsername || 'Hoàng Đế',
      category: CATEGORY_DON_RUT,
      title: `Đơn xin trích rút ${withdrawAmount.toLocaleString()} lượng từ Thuế Dân`,
      summary: reason.trim(),
      content: JSON.stringify(petitionPayload),
      status: 'pending',
    },
  })

  // 3. Ghi log hoạt động người dùng
  await supabaseFetch('user_activity_logs', {
    method: 'POST',
    body: {
      username: emperorUsername,
      display_name: emperorDisplayName || emperorUsername,
      role_id: 'hoang-de',
      role_title: 'Vua (Hoàng Đế)',
      category: 'trao-doi-tien-bac',
      category_label: 'Trao đổi tiền bạc',
      action_detail: `[Tấu Trình Trích Thuế Dân] Hoàng Đế làm đơn xin trích ${withdrawAmount.toLocaleString()} lượng từ Quỹ Thuế Dân (Lý do: "${reason.trim()}"). Hệ thống đã tự động khấu trừ khỏi quỹ Thuế Dân, chờ Admin phê chuẩn.`,
      amount_change: `-${withdrawAmount.toLocaleString()} Lượng (Thuế Dân)`,
    },
  }).catch(() => null)

  return {
    success: true,
    newVaultBalance: nextVault,
    petition: Array.isArray(created) ? created[0] : created,
  }
}
