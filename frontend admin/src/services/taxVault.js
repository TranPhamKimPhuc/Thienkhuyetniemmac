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

  // Fallback sang localStorage nếu mạng gặp sự cố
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
 * Lấy danh sách toàn bộ Đơn Xin Trích Rút Thuế Dân của Hoàng Đế
 */
export async function fetchWithdrawalPetitions() {
  try {
    const rows = await supabaseFetch('posts', {
      method: 'GET',
      query: `category=eq.${CATEGORY_DON_RUT}&select=*&order=created_at.desc`,
    })
    return Array.isArray(rows) ? rows : []
  } catch (err) {
    console.warn('[TaxVault] Lỗi tải danh sách đơn rút thuế dân:', err.message)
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

/**
 * Admin phê chuẩn đơn xin rút tiền của Hoàng Đế:
 * Tiền sẽ chuyển THẲNG VÀO TÀI KHOẢN HOÀNG ĐẾ
 */
export async function approveWithdrawalPetition({
  petition,
  emperorProfile,
  adminUser,
}) {
  if (!petition || petition.status !== 'pending') {
    throw new Error('Đơn này không ở trạng thái chờ duyệt.')
  }

  let targetEmp = emperorProfile
  if (!targetEmp || !targetEmp.id) {
    let empUname = ''
    try {
      const parsed = JSON.parse(petition.content)
      empUname = parsed.emperor_username
    } catch {}
    if (!empUname) empUname = petition.author_name

    if (empUname) {
      const rows = await supabaseFetch('profiles', {
        method: 'GET',
        query: `username=eq.${encodeURIComponent(empUname)}&select=*`,
      })
      if (Array.isArray(rows) && rows.length > 0) {
        targetEmp = rows[0]
      }
    }
  }

  if (!targetEmp || !targetEmp.id) {
    throw new Error('Không tìm thấy tài khoản Hoàng Đế trên hệ thống để chuyển tiền!')
  }

  let amount = 0
  let reason = petition.summary || ''
  try {
    const parsed = JSON.parse(petition.content)
    amount = Number(parsed.amount) || 0
    if (parsed.reason) reason = parsed.reason
  } catch {
    const match = petition.title.match(/(\d+[\d.,]*)/)
    amount = match ? parseInt(match[1].replace(/[.,]/g, ''), 10) : 0
  }

  if (amount <= 0) {
    throw new Error('Không xác định được số lượng ngân lượng của đơn này!')
  }

  // 1. Chuyển tiền thẳng vào tài khoản của Hoàng Đế
  const curSilver = Number(targetEmp.silver_balance) || 0
  const nextSilver = curSilver + amount

  await supabaseFetch('profiles', {
    method: 'PATCH',
    query: `id=eq.${encodeURIComponent(targetEmp.id)}`,
    body: { silver_balance: nextSilver },
  })

  // 2. Cập nhật trạng thái đơn thành approved
  await supabaseFetch('posts', {
    method: 'PATCH',
    query: `id=eq.${encodeURIComponent(petition.id)}`,
    body: { status: 'approved' },
  })

  // 3. Ghi log hoạt động
  const adminName = adminUser?.username || 'Quản Trị Viên'
  await supabaseFetch('admin_activity_logs', {
    method: 'POST',
    body: {
      actor_username: adminName,
      actor_role: 'quan-tri-vien',
      actor_title: 'Chưởng quản Quốc Khố',
      action_type: 'Duyệt tiền ngân khố',
      action_detail: `Phê chuẩn đơn xin trích Thuế Dân (${amount.toLocaleString()} lượng) của Hoàng Đế (${emperorProfile.display_name || emperorProfile.username}). Tiền đã chuyển thẳng vào tài khoản Hoàng Đế (Số dư mới: ${nextSilver.toLocaleString()} lượng).`,
    },
  }).catch(() => null)

  await supabaseFetch('user_activity_logs', {
    method: 'POST',
    body: {
      username: emperorProfile.username,
      display_name: emperorProfile.display_name || emperorProfile.username,
      role_id: 'hoang-de',
      role_title: 'Vua (Hoàng Đế)',
      category: 'trao-doi-tien-bac',
      category_label: 'Trao đổi tiền bạc',
      action_detail: `[Phê Chuẩn Trích Thuế Dân] Đài Quản Trị đã duyệt đơn tấu trình: Chuyển thẳng +${amount.toLocaleString()} lượng từ Quỹ Thuế Dân vào tài khoản bệ hạ (Lý do: "${reason}").`,
      amount_change: `+${amount.toLocaleString()} Lượng`,
    },
  }).catch(() => null)

  return { success: true, grantedAmount: amount, nextSilver }
}

/**
 * Admin bác bỏ đơn xin rút tiền của Hoàng Đế:
 * Tiền được HOÀN TRẢ LẠI VÀO QUỸ THUẾ DÂN
 */
export async function rejectWithdrawalPetition({ petition, adminUser }) {
  if (!petition || petition.status !== 'pending') {
    throw new Error('Đơn này không ở trạng thái chờ duyệt.')
  }

  let amount = 0
  try {
    const parsed = JSON.parse(petition.content)
    amount = Number(parsed.amount) || 0
  } catch {
    const match = petition.title.match(/(\d+[\d.,]*)/)
    amount = match ? parseInt(match[1].replace(/[.,]/g, ''), 10) : 0
  }

  // 1. Hoàn trả tiền lại vào Quỹ Thuế Dân
  let nextVault = 0
  if (amount > 0) {
    const curVault = await fetchTaxVaultBalance()
    nextVault = curVault + amount
    await saveTaxVaultBalance(nextVault)
  }

  // 2. Cập nhật trạng thái đơn thành rejected
  await supabaseFetch('posts', {
    method: 'PATCH',
    query: `id=eq.${encodeURIComponent(petition.id)}`,
    body: { status: 'rejected' },
  })

  // 3. Ghi log hoạt động
  const adminName = adminUser?.username || 'Quản Trị Viên'
  await supabaseFetch('admin_activity_logs', {
    method: 'POST',
    body: {
      actor_username: adminName,
      actor_role: 'quan-tri-vien',
      actor_title: 'Chưởng quản Quốc Khố',
      action_type: 'Duyệt tiền ngân khố',
      action_detail: `Bác bỏ đơn xin trích Thuế Dân (${amount.toLocaleString()} lượng). Đã tự động hoàn trả lại +${amount.toLocaleString()} lượng vào Quỹ Thuế Dân (Số dư mới: ${nextVault.toLocaleString()} lượng).`,
    },
  }).catch(() => null)

  return { success: true, refundedAmount: amount, nextVault }
}
