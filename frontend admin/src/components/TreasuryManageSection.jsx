import { useEffect, useState } from 'react'
import { supabaseFetch } from '../services/supabase'
import { apiRequest } from '../services/api'
import { recordAdminActivity, formatActivityDateTime } from '../services/activityLog'
import { USER_ROLE_OPTIONS } from './AccountGrantSection'
import './TreasuryManageSection.css'

const TREASURY_ACTION_LABELS = {
  transfer_out: 'Chuyển tiền đi',
  transfer_in: 'Nhận tiền',
  clan_withdraw_receive: 'Nhận tiền',
  clan_deposit: 'Xuất ngân lượng',
  pay_tax: 'Nộp tô thuế',
  monthly_salary: 'Nhận bổng lộc',
  land_yield: 'Thu hoa lợi điền sản',
  market_buy: 'Mua sắm Chợ Điền',
  night_market_out: 'Mua hàng Chợ Đêm',
  night_market_in: 'Bán hàng Chợ Đêm',
  admin_grant: 'Triều đình ban thưởng',
  admin_deduct: 'Triều đình thu hồi',
  tax_vault_deposit: 'Gửi Quỹ Thuế Dân',
  vault_petition_hold: 'Tạm giữ Quỹ Thuế Dân',
  vault_petition_approved: 'Giải ngân Quỹ Thuế Dân',
  vault_petition_refund: 'Hoàn trả Quỹ Thuế Dân',
}

function formatTreasuryActionLabel(actionType = '') {
  const key = String(actionType || '').trim()
  return TREASURY_ACTION_LABELS[key] || key || 'Giao dịch'
}

function sanitizePublicTreasuryNote(tlog = {}) {
  const note = String(tlog?.note || '').trim()
  if (!note) return '—'

  if (tlog.action_type === 'clan_withdraw_receive' || /nhận chi tư khố/i.test(note)) {
    const matched = note.match(/từ\s+(@[^\s:]+)(?::\s*(.*))?$/i)
    if (matched) {
      return matched[2] ? `Nhận từ ${matched[1]}: ${matched[2]}` : `Nhận từ ${matched[1]}`
    }
    return 'Nhận ngân lượng'
  }

  if (tlog.action_type === 'clan_deposit' || /nộp tư khố/i.test(note)) {
    const colonIdx = note.indexOf(':')
    if (colonIdx !== -1) {
      const extra = note.slice(colonIdx + 1).trim()
      return extra ? `Xuất ngân lượng: ${extra}` : 'Xuất ngân lượng'
    }
    return 'Xuất ngân lượng'
  }

  return note
}

/* Hoa văn góc cổ phong đồng bộ với toàn trang Quản Trị */
function AncientCornerOrnament({ className }) {
  return (
    <svg className={className} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path
        d="M1.5 26.5V5.5C1.5 3.29 3.29 1.5 5.5 1.5H26.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M5.5 20.5V8.5C5.5 6.84 6.84 5.5 8.5 5.5H20.5"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.7"
        strokeLinecap="round"
      />
      <rect
        x="4"
        y="4"
        width="3.5"
        height="3.5"
        transform="rotate(45 5.75 5.75)"
        fill="currentColor"
      />
    </svg>
  )
}

/* Bộ hình ảnh minh họa Cổ Vật SVG để hiển thị trong ô nhỏ Túi Đồ */
export const ANCIENT_ITEM_ICONS = [
  { id: 'ngoc-boi', label: 'Huyết Ngọc Bội Song Ngư', tag: 'Ngọc Bội' },
  { id: 'da-minh-chau', label: 'Dạ Minh Châu Tây Vực', tag: 'Minh Châu' },
  { id: 'co-cam', label: 'Cổ Cầm Tiêu Vĩ', tag: 'Cổ Cầm' },
  { id: 'bao-kiem', label: 'Long Tuyền Bảo Kiếm', tag: 'Bảo Kiếm' },
  { id: 'binh-ngoc', label: 'Bình Ngọc Bích Dương Chi', tag: 'Bình Ngọc' },
  { id: 'tram-phuong', label: 'Kim Bộ Diêu Phượng Hoàng', tag: 'Trâm Ngọc' },
  { id: 'quat-truc', label: 'Quạt Trúc Mặc Họa Sơn Thủy', tag: 'Quạt Trúc' },
  { id: 'kim-lenh', label: 'Kim Bài Ngự Ban', tag: 'Kim Bài' },
]

export function AncientItemArtwork({ iconId = 'ngoc-boi', imageUrl = '' }) {
  if (imageUrl) {
    return <img src={imageUrl} alt="" className="treasury-item-thumb-img" />
  }
  switch (iconId) {
    case 'da-minh-chau':
      return (
        <svg viewBox="0 0 64 64" className="treasury-item-svg" fill="none">
          <circle cx="32" cy="30" r="18" fill="url(#pearlGrad)" stroke="#fce2c4" strokeWidth="1.6" />
          <circle cx="26" cy="24" r="5" fill="rgba(255,255,255,0.65)" />
          <path d="M16 48C22 44 42 44 48 48L44 54H20L16 48Z" fill="#854c55" stroke="#fce2c4" strokeWidth="1.3" />
          <defs>
            <radialGradient id="pearlGrad" cx="0.35" cy="0.3" r="0.7">
              <stop offset="0%" stopColor="#fffdf7" />
              <stop offset="55%" stopColor="#f5d5b8" />
              <stop offset="100%" stopColor="#9c5c67" />
            </radialGradient>
          </defs>
        </svg>
      )
    case 'co-cam':
      return (
        <svg viewBox="0 0 64 64" className="treasury-item-svg" fill="none">
          <rect x="10" y="22" width="44" height="20" rx="5" fill="#63333a" stroke="#fce2c4" strokeWidth="1.6" />
          <line x1="14" y1="27" x2="50" y2="27" stroke="#fce2c4" strokeWidth="1" />
          <line x1="14" y1="32" x2="50" y2="32" stroke="#fce2c4" strokeWidth="1" />
          <line x1="14" y1="37" x2="50" y2="37" stroke="#fce2c4" strokeWidth="1" />
          <circle cx="44" cy="32" r="3" fill="#fce2c4" />
        </svg>
      )
    case 'bao-kiem':
      return (
        <svg viewBox="0 0 64 64" className="treasury-item-svg" fill="none">
          <path d="M48 12L52 16L26 42L22 38L48 12Z" fill="#fce2c4" stroke="#dfa49c" strokeWidth="1.3" />
          <path d="M18 34L30 46" stroke="#fce2c4" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M14 50L22 42" stroke="#854c55" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="13" cy="51" r="2.5" fill="#fce2c4" />
        </svg>
      )
    case 'binh-ngoc':
      return (
        <svg viewBox="0 0 64 64" className="treasury-item-svg" fill="none">
          <path
            d="M26 12H38L35 22C42 26 45 34 43 44C41 50 37 53 32 53C27 53 23 50 21 44C19 34 22 26 29 22L26 12Z"
            fill="#854c55"
            stroke="#fce2c4"
            strokeWidth="1.6"
          />
          <path d="M24 36Q32 31 40 36" stroke="#fce2c4" strokeWidth="1.2" />
        </svg>
      )
    case 'tram-phuong':
      return (
        <svg viewBox="0 0 64 64" className="treasury-item-svg" fill="none">
          <line x1="14" y1="50" x2="46" y2="18" stroke="#fce2c4" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="46" cy="18" r="6" fill="#9c5460" stroke="#fce2c4" strokeWidth="1.5" />
          <path d="M46 24V36M51 22V32" stroke="#fce2c4" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="46" cy="38" r="1.8" fill="#fce2c4" />
          <circle cx="51" cy="34" r="1.6" fill="#fce2c4" />
        </svg>
      )
    case 'quat-truc':
      return (
        <svg viewBox="0 0 64 64" className="treasury-item-svg" fill="none">
          <path
            d="M12 28C22 14 42 14 52 28L32 50L12 28Z"
            fill="#7a3e48"
            stroke="#fce2c4"
            strokeWidth="1.6"
          />
          <line x1="32" y1="50" x2="32" y2="18" stroke="#fce2c4" strokeWidth="1" />
          <line x1="32" y1="50" x2="22" y2="21" stroke="#fce2c4" strokeWidth="1" />
          <line x1="32" y1="50" x2="42" y2="21" stroke="#fce2c4" strokeWidth="1" />
        </svg>
      )
    case 'kim-lenh':
      return (
        <svg viewBox="0 0 64 64" className="treasury-item-svg" fill="none">
          <rect x="19" y="10" width="26" height="44" rx="4" fill="#854c55" stroke="#fce2c4" strokeWidth="1.8" />
          <rect x="23" y="14" width="18" height="36" rx="2" stroke="rgba(252,226,196,0.5)" strokeWidth="1" />
          <circle cx="32" cy="32" r="5" stroke="#fce2c4" strokeWidth="1.4" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 64 64" className="treasury-item-svg" fill="none">
          <circle cx="32" cy="30" r="17" fill="#63333a" stroke="#fce2c4" strokeWidth="1.8" />
          <circle cx="32" cy="30" r="6" fill="#241116" stroke="#fce2c4" strokeWidth="1.4" />
          <path d="M32 47V57M29 55L32 58L35 55" stroke="#e9c59a" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )
  }
}

export function isEmperorProfile(p) {
  if (!p) return false
  const role = String(p.role || '').toLowerCase()
  if (role === 'hoang-de') return true
  if (role === 'hoang-that') {
    const rank = String(p.rank_title || '').toLowerCase()
    if (/thiên tử|hoàng đế|cửu ngũ/.test(rank)) return true
  }
  return false
}

function getRoleMeta(roleId, profile = null) {
  if (profile && isEmperorProfile(profile)) {
    return (
      USER_ROLE_OPTIONS.find((r) => r.id === 'hoang-de') || {
        id: 'hoang-de',
        label: '00 · Vua / Hoàng Đế',
        initialSilver: 50000,
        monthlySalary: 20000,
        officialBonus: 0,
        taxAmount: 5000,
      }
    )
  }
  return (
    USER_ROLE_OPTIONS.find((r) => r.id === roleId) || {
      id: roleId,
      label: '04 · Dân Buôn / Dân Thường',
      initialSilver: 5000,
      monthlySalary: 2500,
      officialBonus: 0,
      taxAmount: 300,
    }
  )
}

function getShortRoleName(roleId, profile = null) {
  if (profile && isEmperorProfile(profile)) {
    return 'Vua / Hoàng Đế'
  }
  const meta = getRoleMeta(roleId, profile)
  return meta.label.replace(/^\d+\s*·\s*/, '').split('(')[0].trim()
}

/* Tách phần hiển thị sạch sẽ và dữ liệu Túi Đồ từ action_detail */
export function parseActivityAndBagPayload(rawDetail = '') {
  const str = String(rawDetail || '')
  const marker = '||TUIDO||'
  const idx = str.indexOf(marker)
  if (idx === -1) {
    return { cleanText: str, bagItem: null }
  }
  const cleanText = str.slice(0, idx).trim()
  const jsonPart = str.slice(idx + marker.length).trim()
  try {
    return { cleanText, bagItem: JSON.parse(jsonPart) }
  } catch {
    return { cleanText, bagItem: null }
  }
}

// Định dạng đồng hồ đếm ngược kỳ phát bổng lộc tháng
function formatMonthlyCountdown(totalSeconds) {
  if (totalSeconds <= 0) return '00 Ngày : 00:00:00'
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const pad = (n) => String(n).padStart(2, '0')
  return `${days} Ngày : ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
}

export default function TreasuryManageSection({
  currentAdmin,
  activeBranch = 'chuyen-thu-tien',
  onChangeBranch,
  onActivityLogged,
}) {
  const [profiles, setProfiles] = useState([])
  const [userTreasuryLogs, setUserTreasuryLogs] = useState([])
  const [officialTreasuryLogs, setOfficialTreasuryLogs] = useState([])
  const [clans, setClans] = useState([])
  const [clanTreasuryLogs, setClanTreasuryLogs] = useState([])
  const [selectedClanFilter, setSelectedClanFilter] = useState('all')
  const [serverTaxTotals, setServerTaxTotals] = useState({
    actuallyCollectedTaxTotal: 0,
    paidMembersCount: 0,
    alreadyDepositedTaxTotal: 0,
    pendingTaxToDeposit: 0,
  })
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [feedbackMsg, setFeedbackMsg] = useState(null)

  // =========================================================
  // MỤC 01: CHUYỂN TIỀN & LẤY TIỀN THÀNH VIÊN + TẶNG ĐỒ VÀO TÚI ĐỒ
  // =========================================================
  const [selectedUsername, setSelectedUsername] = useState('')
  const [adjustAction, setAdjustAction] = useState('give') // 'give' (Chuyển tiền đến) | 'take' (Lấy tiền từ tài khoản)
  const [adjustCurrency, setAdjustCurrency] = useState('silver') // 'silver' | 'gold'
  const [adjustAmount, setAdjustAmount] = useState('')
  const [adjustReason, setAdjustReason] = useState('')

  // Ban tặng vật phẩm vào Túi Đồ của User
  const [giftTargetUser, setGiftTargetUser] = useState('')
  const [giftIconId, setGiftIconId] = useState('ngoc-boi')
  const [giftItemName, setGiftItemName] = useState('Huyết Ngọc Bội Song Ngư')
  const [giftCustomImg, setGiftCustomImg] = useState('')
  const [giftDescription, setGiftDescription] = useState('')

  // =========================================================
  // MỤC 02: NHẬN PHÍ XU THUẾ & TỰ ĐỘNG ĐỀ XUẤT CHIA CHO HOÀNG ĐẾ / KHO ADMIN
  // =========================================================
  const [adminReserveVault, setAdminReserveVault] = useState(() => {
    try {
      const stored = localStorage.getItem('hsqlq_admin_reserve_vault')
      if (!stored || stored === '35000') {
        localStorage.setItem('hsqlq_admin_reserve_vault', '0')
        return 0
      }
      return Number(stored) || 0
    } catch {
      return 0
    }
  })

  // =========================================================
  // MỤC: QUỸ THUẾ DÂN (TÍCH LŨY TỪ THUẾ DÂN & CHUYỂN RÚT CHO HOÀNG ĐẾ)
  // =========================================================
  const [taxVaultBalance, setTaxVaultBalance] = useState(0)
  const [withdrawalPetitions, setWithdrawalPetitions] = useState([])
  const [processingPetitionId, setProcessingPetitionId] = useState(null)

  // =========================================================
  // MỤC 03: NƠI CUNG CẤP TIỀN THEO THÁNG (CHỈ CẤP 1 LẦN · ẨN ĐI & ĐẾM NGƯỢC KỲ SAU)
  // =========================================================
  const getCurrentMonthKey = () => {
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Ho_Chi_Minh',
        year: 'numeric',
        month: '2-digit',
      }).formatToParts(new Date())
      const year = parts.find((p) => p.type === 'year')?.value
      const month = parts.find((p) => p.type === 'month')?.value
      if (year && month) return `${year}-${month}`
    } catch {}
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  }

  const getSecondsToNextMonth = () => {
    const vnOffsetMs = 7 * 60 * 60 * 1000
    const nowVn = new Date(Date.now() + vnOffsetMs)
    const nextMonthUtcMs = Date.UTC(nowVn.getUTCFullYear(), nowVn.getUTCMonth() + 1, 1, 0, 0, 0) - vnOffsetMs
    return Math.max(0, Math.floor((nextMonthUtcMs - Date.now()) / 1000))
  }

  const [currentMonthKey, setCurrentMonthKey] = useState(getCurrentMonthKey)
  const [countdownSecondsLeft, setCountdownSecondsLeft] = useState(getSecondsToNextMonth)
  const [monthlyGrantRecord, setMonthlyGrantRecord] = useState(() => {
    try {
      const key = getCurrentMonthKey()
      const raw = localStorage.getItem(`admin_monthly_grants_${key}`)
      return raw ? JSON.parse(raw) : {}
    } catch {
      return {}
    }
  })
  // theGiaBonusMap removed: the-gia no longer gets automatic +2.000 official bonus

  useEffect(() => {
    const timer = setInterval(() => {
      const curKey = getCurrentMonthKey()
      if (curKey !== currentMonthKey) {
        setCurrentMonthKey(curKey)
        setMonthlyGrantRecord({})
        try {
          localStorage.removeItem(`admin_monthly_grants_${currentMonthKey}`)
        } catch {}
      }
      setCountdownSecondsLeft(getSecondsToNextMonth())
    }, 1000)
    return () => clearInterval(timer)
  }, [currentMonthKey])

  // =========================================================
  // MỤC 04: LỊCH SỬ HOẠT ĐỘNG NGÂN KHỐ & XẾP HẠNG 4 PHÚ HỘ (BẢNG PHONG THẦN I)
  // =========================================================
  const [historySearch, setHistorySearch] = useState('')

  const loadTreasuryData = async () => {
    setLoading(true)
    try {
      const [overview, clansRes, clanLogsRes] = await Promise.all([
        apiRequest('GET', '/treasury/admin-overview'),
        apiRequest('GET', '/clans').catch(() => ({ clans: [] })),
        apiRequest('GET', '/clans/treasury-logs').catch(() => ({ logs: [] })),
      ])

      const curMonth = overview?.monthKey || getCurrentMonthKey()
      if (overview?.monthKey && overview.monthKey !== currentMonthKey) {
        setCurrentMonthKey(overview.monthKey)
      }

      setTaxVaultBalance(Number(overview?.taxVaultBalance) || 0)
      setWithdrawalPetitions(Array.isArray(overview?.withdrawalPetitions) ? overview.withdrawalPetitions : [])

      const validProfiles = Array.isArray(overview?.profiles)
        ? overview.profiles.filter((p) => p.role !== 'khach-quan')
        : []
      setProfiles(validProfiles)

      if (validProfiles.length > 0) {
        if (!selectedUsername || !validProfiles.some((p) => p.username === selectedUsername)) {
          setSelectedUsername(validProfiles[0].username)
        }
        if (!giftTargetUser || !validProfiles.some((p) => p.username === giftTargetUser)) {
          setGiftTargetUser(validProfiles[0].username)
        }
      }

      setUserTreasuryLogs(Array.isArray(overview?.userTreasuryLogs) ? overview.userTreasuryLogs : [])
      setOfficialTreasuryLogs(Array.isArray(overview?.treasuryLogs) ? overview.treasuryLogs : [])
      setClans(Array.isArray(clansRes?.clans) ? clansRes.clans : [])
      setClanTreasuryLogs(Array.isArray(clanLogsRes?.logs) ? clanLogsRes.logs : [])
      setServerTaxTotals({
        actuallyCollectedTaxTotal: Number(overview?.actuallyCollectedTaxTotal) || 0,
        paidMembersCount: Number(overview?.paidMembersCount) || 0,
        alreadyDepositedTaxTotal: Number(overview?.alreadyDepositedTaxTotal) || 0,
        pendingTaxToDeposit: Number(overview?.pendingTaxToDeposit) || 0,
      })

      const dbGranted = {}
      validProfiles.forEach((p) => {
        if (p.monthlyGranted) dbGranted[p.username] = true
      })
      setMonthlyGrantRecord(dbGranted)
      try {
        localStorage.setItem(`admin_monthly_grants_${curMonth}`, JSON.stringify(dbGranted))
      } catch {}
    } catch (err) {
      console.warn('[TreasuryManageSection] Lỗi tải dữ liệu ngân khố:', err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadTreasuryData()
  }, [])

  // Tìm tài khoản đang chọn ở Mục 01
  const currentSelectedProfile = profiles.find((p) => p.username === selectedUsername) || profiles[0]

  // Xử lý Mục 01-A: Chuyển tiền đến tài khoản hoặc Lấy tiền từ tài khoản đã có (Transaction backend)
  const handleAdjustMemberMoney = async (e) => {
    e.preventDefault()
    if (!currentSelectedProfile || submitting) return

    const amountNum = parseInt(adjustAmount, 10)
    if (Number.isNaN(amountNum) || amountNum <= 0) {
      setFeedbackMsg({ type: 'error', text: 'Bước 2: Vui lòng nhập số lượng tiền hợp lệ lớn hơn 0.' })
      return
    }

    const unitLabel = 'Ngân Lượng (Lượng bạc)'
    const currentBal = Number(currentSelectedProfile.silver_balance) || 0
    if (adjustAction === 'take' && amountNum > currentBal) {
      setFeedbackMsg({
        type: 'error',
        text: `Tài khoản "${currentSelectedProfile.username}" hiện chỉ có ${currentBal.toLocaleString()} ${unitLabel}, không đủ để thu hồi ${amountNum.toLocaleString()} ${unitLabel}.`,
      })
      return
    }

    const cleanReason =
      adjustReason.trim() ||
      (adjustAction === 'give' ? 'Đài Quản Trị ban cấp ngân lượng' : 'Đài Quản Trị thu hồi ngân lượng về Quốc Khố')

    setSubmitting(true)
    setFeedbackMsg(null)

    try {
      const res = await apiRequest('POST', '/treasury/admin-adjust', {
        profile_id: currentSelectedProfile.id,
        action: adjustAction,
        amount: amountNum,
        reason: cleanReason,
      })

      const nextBal = Number(res?.newSilverBalance) || 0
      const actionVerb = adjustAction === 'give' ? 'Chuyển cấp' : 'Thu hồi'

      setAdjustAmount('')
      setAdjustReason('')
      onActivityLogged?.()
      await loadTreasuryData()

      setFeedbackMsg({
        type: 'success',
        text: `Đã ${actionVerb.toLowerCase()} thành công ${amountNum.toLocaleString()} ${unitLabel} ${
          adjustAction === 'give' ? 'đến' : 'từ'
        } tài khoản "${currentSelectedProfile.display_name || currentSelectedProfile.username}". Số dư mới: ${nextBal.toLocaleString()} ${unitLabel}.`,
      })
    } catch (err) {
      setFeedbackMsg({ type: 'error', text: `Không thể điều phối tiền: ${err.message}` })
    } finally {
      setSubmitting(false)
    }
  }

  // Xử lý Mục 01-B: Ban tặng vật phẩm vào Túi Đồ của User (lưu hình ảnh nhỏ, tên vật phẩm và mô tả chi tiết)
  const handleAdminGiftItemToUser = async (e) => {
    e.preventDefault()
    const recipientProf = profiles.find((p) => p.username === giftTargetUser)
    if (!recipientProf || submitting) return

    const cleanName = giftItemName.trim()
    const cleanDesc =
      giftDescription.trim() ||
      `Ngự ban từ Đài Quản Trị (${currentAdmin?.username || 'Quản Trị Viên'}) trao tặng cho ${
        recipientProf.display_name || recipientProf.username
      }.`

    if (!cleanName) {
      setFeedbackMsg({ type: 'error', text: 'Vui lòng nhập tên vật phẩm ban tặng vào Túi Đồ.' })
      return
    }

    setSubmitting(true)
    setFeedbackMsg(null)

    const bagPayload = {
      id: `bag-${Date.now()}`,
      itemName: cleanName,
      iconId: giftIconId,
      imageUrl: giftCustomImg.trim(),
      senderUsername: currentAdmin?.username || 'Đài Quản Trị',
      senderDisplayName: currentAdmin?.roleTitle || 'Đài Quản Trị Quốc Khố',
      recipientUsername: recipientProf.username,
      recipientDisplayName: recipientProf.display_name || recipientProf.username,
      sourceType: 'Ngự Ban Từ Đài Quản Trị',
      description: cleanDesc,
      createdAt: new Date().toISOString(),
    }

    const humanSummary = `[Ban Tặng Túi Đồ] Đài Quản Trị ban tặng bảo vật "${cleanName}" vào Túi Đồ của "${
      recipientProf.display_name || recipientProf.username
    }". Lời đề tặng: "${cleanDesc}"`

    try {
      const createdLog = await supabaseFetch('user_activity_logs', {
        method: 'POST',
        body: {
          username: recipientProf.username,
          display_name: recipientProf.display_name || recipientProf.username,
          role_id: recipientProf.role,
          role_title: getShortRoleName(recipientProf.role, recipientProf),
          category: 'luu-tru-su-dung',
          category_label: 'Lưu trữ & Sử dụng',
          action_detail: `${humanSummary} ||TUIDO||${JSON.stringify(bagPayload)}`,
          amount_change: `+1 Bảo Vật`,
        },
      })

      const added = Array.isArray(createdLog) ? createdLog[0] : createdLog
      if (added) setUserTreasuryLogs((prev) => [added, ...prev])

      await recordAdminActivity({
        user: currentAdmin,
        actionType: 'Duyệt tiền ngân khố',
        actionDetail: `Ban tặng vật phẩm "${cleanName}" vào Túi Đồ của thành viên "${recipientProf.username}". Mô tả: "${cleanDesc}"`,
      })
      onActivityLogged?.()

      setGiftDescription('')
      setGiftCustomImg('')
      setFeedbackMsg({
        type: 'success',
        text: `Đã ban tặng bảo vật "${cleanName}" vào Túi Đồ của "${
          recipientProf.display_name || recipientProf.username
        }". Thành viên có thể xem hình ảnh và lời đề tặng chi tiết trong Túi Đồ Ngân Khố!`,
      })
    } catch (err) {
      setFeedbackMsg({ type: 'error', text: `Không thể gửi vật phẩm vào túi đồ: ${err.message}` })
    } finally {
      setSubmitting(false)
    }
  }

  // =========================================================
  // MỤC 02: TÍNH TOÁN & PHÂN BỔ XU THUẾ (CHIA CHO HOÀNG ĐẾ & DỰ TRỮ KHO ADMIN)
  // =========================================================
  const emperorProfile =
    profiles.find((p) => isEmperorProfile(p)) ||
    profiles.find((p) => {
      return withdrawalPetitions.some((pet) => {
        try {
          const parsed = JSON.parse(pet.content)
          return parsed.emperor_username === p.username
        } catch {
          return pet.author_name === p.username || pet.author_name === p.display_name
        }
      })
    }) ||
    profiles.find((p) => p.role === 'hoang-de') ||
    profiles.find((p) => String(p.username || '').toLowerCase().includes('hoangde')) ||
    profiles.find((p) => String(p.username || '').toLowerCase().includes('hoang-de'))

  // Hoàng Đế cũng đi qua luồng thu thuế (định mức 5.000 lượng/kỳ) như các thần dân khác.
  // Chỉ loại trừ tài khoản quản trị và khách quan.
  const taxPayingMembers = profiles.filter(
    (p) =>
      p.role !== 'khach-quan' &&
      p.role !== 'quan-tri-vien' &&
      p.role !== 'kiem-duyet-vien'
  )

  // Trạng thái nộp thuế thực tế của từng thành viên (đồng bộ từ backend tax_records)
  const getMemberTaxStatus = (member, baseTax) => {
    if (member && member.taxStatus) {
      const st = member.taxStatus
      const mult = Number(st.multiplier) || 1
      const effAmount = (Number(baseTax) || 0) * mult
      if (st.isPaid) {
        return {
          isPaid: true,
          paidAmount: Number(st.paidAmount) || effAmount,
          multiplier: mult,
          pillClass: 'treasury-tax-pill--paid',
          label: mult > 1 ? `✓ Đã Đóng Phạt (x${mult})` : '✓ Đã Đóng Đủ',
          subText: `${(Number(st.paidAmount) || effAmount).toLocaleString()} lượng${
            st.paidAt
              ? ` · ${new Date(st.paidAt).toLocaleDateString('vi-VN', {
                  day: '2-digit',
                  month: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                })}`
              : ''
          }`,
        }
      }
      return {
        isPaid: false,
        paidAmount: 0,
        multiplier: mult,
        pillClass: mult > 1 ? 'treasury-tax-pill--overdue' : 'treasury-tax-pill--unpaid',
        label: mult > 1 ? `⚠️ Chưa Đóng (Phạt x${mult})` : '✕ Chưa Đóng',
        subText:
          mult > 1
            ? `Định mức nộp phạt: ${effAmount.toLocaleString()} lượng`
            : 'Kỳ sau tự x2 nếu trễ',
      }
    }

    return {
      isPaid: false,
      paidAmount: 0,
      multiplier: 1,
      pillClass: 'treasury-tax-pill--unpaid',
      label: '✕ Chưa Đóng',
      subText: 'Kỳ sau tự x2 nếu trễ',
    }
  }

  const actuallyCollectedTaxTotal = Number(serverTaxTotals.actuallyCollectedTaxTotal) || 0
  const paidMembersCount = Number(serverTaxTotals.paidMembersCount) || 0
  const alreadyDepositedTaxTotal = Number(serverTaxTotals.alreadyDepositedTaxTotal) || 0
  const pendingTaxToDeposit = Number(serverTaxTotals.pendingTaxToDeposit) || 0

  // Nút gửi toàn bộ xu thuế thực thu kỳ này vào Quỹ Thuế Dân Triều Đình
  const handleDepositAllCollectedTaxToVault = async () => {
    if (pendingTaxToDeposit <= 0 || submitting) return
    setSubmitting(true)
    setFeedbackMsg(null)

    try {
      await apiRequest('POST', '/treasury/deposit-collected-tax')
      onActivityLogged?.()
      await loadTreasuryData()

      setFeedbackMsg({
        type: 'success',
        text: `Đã gửi toàn bộ ${pendingTaxToDeposit.toLocaleString()} lượng xu thuế vào Quỹ Thuế Dân thành công!`,
      })
    } catch (err) {
      setFeedbackMsg({ type: 'error', text: `Lỗi khi chuyển thuế vào Quỹ Thuế Dân: ${err.message}` })
    } finally {
      setSubmitting(false)
    }
  }

  // =========================================================
  // MỤC: DUYỆT ĐƠN RÚT THUẾ DÂN CỦA HOÀNG ĐẾ
  // =========================================================

  // Admin duyệt đơn rút tiền của Hoàng Đế
  const handleApproveWithdrawalPetition = async (petition) => {
    if (!petition?.id) return
    setProcessingPetitionId(petition.id)
    setFeedbackMsg(null)
    try {
      const res = await apiRequest(
        'POST',
        `/treasury/vault/petitions/${encodeURIComponent(petition.id)}/approve`
      )
      onActivityLogged?.()
      await loadTreasuryData()
      setFeedbackMsg({
        type: 'success',
        text: `Đã phê chuẩn đơn của Hoàng Đế: Chuyển thẳng +${Number(res?.grantedAmount || 0).toLocaleString()} lượng vào tài khoản Hoàng Đế! (Số dư mới: ${Number(res?.nextSilver || 0).toLocaleString()} lượng)`,
      })
    } catch (err) {
      setFeedbackMsg({ type: 'error', text: `Lỗi phê chuẩn đơn: ${err.message}` })
    } finally {
      setProcessingPetitionId(null)
    }
  }

  // Admin bác bỏ đơn rút tiền của Hoàng Đế (hoàn trả quỹ)
  const handleRejectWithdrawalPetition = async (petition) => {
    if (!petition?.id) return
    setProcessingPetitionId(petition.id)
    setFeedbackMsg(null)
    try {
      const res = await apiRequest(
        'POST',
        `/treasury/vault/petitions/${encodeURIComponent(petition.id)}/reject`
      )
      onActivityLogged?.()
      await loadTreasuryData()
      setFeedbackMsg({
        type: 'success',
        text: `Đã bác bỏ đơn xin rút: Hoàn trả lại +${Number(res?.refundedAmount || 0).toLocaleString()} lượng vào Quỹ Thuế Dân! (Số dư Quỹ Thuế Dân mới: ${Number(res?.nextVault || 0).toLocaleString()} lượng)`,
      })
    } catch (err) {
      setFeedbackMsg({ type: 'error', text: `Lỗi bác bỏ đơn: ${err.message}` })
    } finally {
      setProcessingPetitionId(null)
    }
  }

  // =========================================================
  // MỤC 04: NƠI CUNG CẤP TIỀN THEO THÁNG (PHÁT BỔNG LỘC THÁNG — BAO GỒM HOÀNG ĐẾ 20.000)
  // =========================================================
  const getMemberMonthlyGrant = (profile) => {
    if (profile?.monthlyGrantAmount !== undefined) {
      return Number(profile.monthlyGrantAmount) || 0
    }
    const meta = getRoleMeta(profile.role, profile)
    const base = Number(meta.monthlySalary) || 0
    const officialBonus = Number(meta.officialBonus) || 0
    return base + officialBonus
  }

  const isMemberGrantedThisMonth = (profile) => {
    if (!profile) return false
    return Boolean(profile.monthlyGranted) || Boolean(monthlyGrantRecord[profile.username])
  }

  const handleGrantMonthlyToSingle = async (profile) => {
    const grantAmount = getMemberMonthlyGrant(profile)
    if (grantAmount <= 0 || submitting || isMemberGrantedThisMonth(profile)) return

    setSubmitting(true)
    setFeedbackMsg(null)

    try {
      await apiRequest('POST', '/treasury/grant-monthly-salary', {
        mode: 'single',
        profile_id: profile.id,
      })

      onActivityLogged?.()
      await loadTreasuryData()

      setFeedbackMsg({
        type: 'success',
        text: `Đã cấp +${grantAmount.toLocaleString()} lượng tiền tháng cho "${
          profile.display_name || profile.username
        }". Nút cấp đã được ẩn đi, đồng hồ đang đếm ngược tới kỳ sau!`,
      })
    } catch (err) {
      setFeedbackMsg({ type: 'error', text: `Không thể cấp tiền tháng: ${err.message}` })
    } finally {
      setSubmitting(false)
    }
  }

  const handleGrantMonthlyToAll = async () => {
    const eligible = profiles.filter(
      (p) => getMemberMonthlyGrant(p) > 0 && !isMemberGrantedThisMonth(p)
    )
    if (eligible.length === 0 || submitting) return

    setSubmitting(true)
    setFeedbackMsg(null)

    try {
      const res = await apiRequest('POST', '/treasury/grant-monthly-salary', { mode: 'all' })
      const count = Array.isArray(res?.grantedItems) ? res.grantedItems.length : eligible.length
      const totalGranted = Number(res?.totalGranted) || 0

      onActivityLogged?.()
      await loadTreasuryData()

      setFeedbackMsg({
        type: 'success',
        text: `Đã phát tiền theo tháng đồng loạt cho ${count} tài khoản thành viên (Tổng cộng: +${totalGranted.toLocaleString()} lượng)! Nút cấp phát đã được ẩn đi và đang đếm ngược tới kỳ kế tiếp.`,
      })
    } catch (err) {
      setFeedbackMsg({ type: 'error', text: `Lỗi cấp tiền tháng đồng loạt: ${err.message}` })
    } finally {
      setSubmitting(false)
    }
  }

  // =========================================================
  // MỤC 04: XẾP HẠNG 4 NGƯỜI CÓ SỐ TIỀN NHIỀU NHẤT LÊN BẢNG PHONG THẦN I
  // =========================================================
  const topFourRichest = [...profiles]
    .sort((a, b) => (Number(b.silver_balance) || 0) - (Number(a.silver_balance) || 0))
    .slice(0, 4)

  const handleSyncTopFourToPhongThan = async () => {
    if (topFourRichest.length === 0 || submitting) return
    setSubmitting(true)
    setFeedbackMsg(null)

    try {
      // Xóa các vị trí cũ của mục phu-gia-dich-quoc để cập nhật 4 người giàu nhất hiện tại
      await supabaseFetch('phong_than_nominations', {
        method: 'DELETE',
        query: 'category_id=eq.phu-gia-dich-quoc',
      }).catch(() => {})

      const rankNames = ['Đệ Nhất Cự Phú', 'Đệ Nhị Cự Phú', 'Đệ Tam Cự Phú', 'Đệ Tứ Cự Phú']
      for (let i = 0; i < topFourRichest.length; i++) {
        const richUser = topFourRichest[i]
        const silver = Number(richUser.silver_balance) || 0

        await supabaseFetch('phong_than_nominations', {
          method: 'POST',
          body: {
            board_id: 'bang-1',
            board_title: 'Bảng Phong Thần I · Nhã Phong Đài',
            category_id: 'phu-gia-dich-quoc',
            category_title: 'Phú Giả Địch Quốc',
            slot_order: i + 1,
            username: richUser.username,
            display_name: richUser.display_name || richUser.username,
            role: richUser.role || 'hoang-that',
            image_url: richUser.avatar_url || '',
            trigger_reason: `Sở hữu ${silver.toLocaleString()} lượng bạc trong Quốc Khố`,
            granted_title_card: `Thẻ Phong Thần · Phú Giả Địch Quốc (${rankNames[i]})`,
            admin_public_note: `Sắc phong ${rankNames[i]} trên Bảng Phong Thần I · Phú Giả Địch Quốc với tổng ngân lượng đứng thứ ${i + 1} kinh thành.`,
            votes_count: 99 - i * 10,
            status: 'approved',
            reviewed_by: currentAdmin?.username || 'Quản Trị Viên',
            reviewed_at: new Date().toISOString(),
          },
        })
      }

      await recordAdminActivity({
        user: currentAdmin,
        actionType: 'Duyệt tiền ngân khố',
        actionDetail: `Vinh danh Top 4 tài khoản nhiều tiền nhất lên Bảng Phong Thần I [Mục: Phú Giả Địch Quốc]: ${topFourRichest
          .map((u, idx) => `#${idx + 1} ${u.display_name || u.username} (${(Number(u.silver_balance) || 0).toLocaleString()} lượng)`)
          .join(', ')}`,
      })
      onActivityLogged?.()

      setFeedbackMsg({
        type: 'success',
        text: 'Đã vinh danh & đồng bộ 4 người có số tiền nhiều nhất lên Bảng Phong Thần I · Mục "Phú Giả Địch Quốc"!',
      })
    } catch (err) {
      setFeedbackMsg({ type: 'error', text: `Không thể đồng bộ Bảng Phong Thần I: ${err.message}` })
    } finally {
      setSubmitting(false)
    }
  }

  const filteredLogs = userTreasuryLogs.filter((log) => {
    if (!historySearch.trim()) return true
    const q = historySearch.trim().toLowerCase()
    return (
      String(log.username || '').toLowerCase().includes(q) ||
      String(log.display_name || '').toLowerCase().includes(q) ||
      String(log.action_detail || '').toLowerCase().includes(q)
    )
  })

  const eligibleMembers = profiles.filter((p) => getMemberMonthlyGrant(p) > 0)
  const allEligibleGranted =
    eligibleMembers.length > 0 &&
    eligibleMembers.every((p) => isMemberGrantedThisMonth(p))

  return (
    <div className="treasury-admin-section">
      {/* ĐẦU TRANG QUẢN LÝ NGÂN KHỐ */}
      <header className="accgrant-header">
        <div className="accgrant-header-top">
          <h1 className="accgrant-title">Hộ Bộ Quốc Khố · Quản Lý Ngân Khố</h1>
          <div className="accgrant-filter-inline">
            <button type="button" className="accgrant-mini-btn" onClick={loadTreasuryData}>
              ↻ Làm mới sổ bộ
            </button>
          </div>
        </div>

        <p className="accgrant-subtitle">
          Điều phối ngân lượng thành viên, phân bổ xu thuế cho Hoàng Đế & Kho dự trữ Admin, phát bổng lộc hàng tháng và giám sát Bảng Phú Hộ
        </p>

        <div className="accgrant-ornament-rule" aria-hidden="true">
          <span className="accgrant-ornament-diamond" />
          <span className="accgrant-ornament-line" />
          <span className="accgrant-ornament-diamond" />
        </div>
      </header>

      {feedbackMsg && (
        <div
          className={`accgrant-alert ${
            feedbackMsg.type === 'success' ? 'accgrant-alert--success' : 'accgrant-alert--error'
          }`}
          style={{ marginBottom: '18px' }}
        >
          {feedbackMsg.text}
        </div>
      )}

      {/* =========================================================
          MỤC 01: CHUYỂN TIỀN CHO THÀNH VIÊN (CHUYỂN ĐẾN & LẤY TỪ TÀI KHOẢN ĐÃ CÓ) + TẶNG VẬT PHẨM TÚI ĐỒ
          ========================================================= */}
      {activeBranch === 'chuyen-thu-tien' && (
        <div className="accgrant-content-stack">
          {/* KHỐI 1A: CHUYỂN TIỀN ĐẾN HOẶC LẤY TIỀN TỪ TÀI KHOẢN ĐÃ CÓ */}
          <div className="accgrant-scroll-card">
            <div className="accgrant-rod accgrant-rod--top" aria-hidden="true">
              <span className="accgrant-rod-cap" />
              <span className="accgrant-rod-bar" />
              <span className="accgrant-rod-cap" />
            </div>

            <div className="accgrant-card-body">
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--tl" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--tr" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--bl" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--br" />

              <div className="accgrant-card-heading">
                <span className="accgrant-card-kicker">Mục 01.A · Điều Phối Kim Ngân Từng Bước</span>
                <h2 className="accgrant-card-title">
                  Chuyển Tiền Đến Tài Khoản Hoặc Lấy Tiền Từ Tài Khoản Đã Có
                </h2>
              </div>

              {/* HƯỚNG DẪN 3 BƯỚC TRỰC QUAN */}
              <div className="treasury-steps-banner">
                <div className="treasury-step-chip">
                  <strong>Bước 01:</strong> Chọn tài khoản thành viên đã có
                </div>
                <span className="treasury-step-arrow">➔</span>
                <div className="treasury-step-chip">
                  <strong>Bước 02:</strong> Chọn <em>Chuyển tiền đến (+)</em> hoặc <em>Lấy tiền ra (−)</em> & nhập số lượng
                </div>
                <span className="treasury-step-arrow">➔</span>
                <div className="treasury-step-chip">
                  <strong>Bước 03:</strong> Xác nhận phê chuẩn cập nhật ngay vào Ngân Khố
                </div>
              </div>

              <form className="accgrant-form-grid" onSubmit={handleAdjustMemberMoney}>
                <label className="accgrant-field">
                  <span className="accgrant-label">Bước 01 · Chọn Tài Khoản Thành Viên Đã Có *</span>
                  <div className="accgrant-select-wrap">
                    <select
                      className="accgrant-select"
                      value={selectedUsername}
                      onChange={(e) => setSelectedUsername(e.target.value)}
                    >
                      {profiles.map((p) => (
                        <option key={p.id} value={p.username}>
                          {p.display_name || p.username} (@{p.username}) — Hiện có: {(Number(p.silver_balance) || 0).toLocaleString()} lượng bạc
                        </option>
                      ))}
                    </select>
                    <span className="accgrant-select-chevron" aria-hidden="true">▾</span>
                  </div>
                </label>

                <label className="accgrant-field">
                  <span className="accgrant-label">Bước 02 · Hình Thức Điều Phối *</span>
                  <div className="treasury-dual-toggle">
                    <button
                      type="button"
                      className={`treasury-toggle-btn ${adjustAction === 'give' ? 'treasury-toggle-btn--active-give' : ''}`}
                      onClick={() => setAdjustAction('give')}
                    >
                      + Chuyển Tiền Đến Tài Khoản
                    </button>
                    <button
                      type="button"
                      className={`treasury-toggle-btn ${adjustAction === 'take' ? 'treasury-toggle-btn--active-take' : ''}`}
                      onClick={() => setAdjustAction('take')}
                    >
                      − Lấy Tiền Từ Tài Khoản
                    </button>
                  </div>
                </label>

                <label className="accgrant-field">
                  <span className="accgrant-label">Loại Tiền Tệ</span>
                  <input
                    type="text"
                    className="accgrant-input"
                    value="Ngân Lượng (Lượng Bạc)"
                    readOnly
                    disabled
                  />
                </label>

                <label className="accgrant-field">
                  <span className="accgrant-label">
                    Số Lượng {adjustAction === 'give' ? 'Chuyển Đến (+)' : 'Lấy Ra (−)'} *
                  </span>
                  <input
                    type="number"
                    min="1"
                    className="accgrant-input"
                    placeholder="Ví dụ: 1000, 5000..."
                    value={adjustAmount}
                    onChange={(e) => setAdjustAmount(e.target.value)}
                    required
                  />
                </label>

                <label className="accgrant-field" style={{ gridColumn: '1 / -1' }}>
                  <span className="accgrant-label">Lời Châu Phê / Lý Do Điều Phối (Hiển thị trong Lịch Sử Ngân Khố)</span>
                  <input
                    type="text"
                    className="accgrant-input"
                    placeholder={
                      adjustAction === 'give'
                        ? 'Ví dụ: Thưởng hoàn thành bài role xuất sắc, ngự ban lễ vật...'
                        : 'Ví dụ: Khấu trừ phạt drop bài role quá 72 tiếng (-350 lượng), thu hồi ngân khố...'
                    }
                    value={adjustReason}
                    onChange={(e) => setAdjustReason(e.target.value)}
                  />
                </label>

                {currentSelectedProfile && (
                  <div className="treasury-preview-strip" style={{ gridColumn: '1 / -1' }}>
                    <span>
                      Tài khoản: <strong>{currentSelectedProfile.display_name || currentSelectedProfile.username}</strong> ({getShortRoleName(currentSelectedProfile.role, currentSelectedProfile)})
                    </span>
                    <span>
                      Số dư hiện tại:{' '}
                      <strong>
                        {(Number(currentSelectedProfile.silver_balance) || 0).toLocaleString()} Lượng bạc
                      </strong>
                    </span>
                    {adjustAmount && parseInt(adjustAmount, 10) > 0 && (
                      <span>
                        Số dư sau khi {adjustAction === 'give' ? 'chuyển đến' : 'lấy ra'}:{' '}
                        <strong className="treasury-highlight-gold">
                          {Math.max(
                            0,
                            (Number(currentSelectedProfile.silver_balance) || 0) +
                              (adjustAction === 'give' ? parseInt(adjustAmount, 10) : -parseInt(adjustAmount, 10))
                          ).toLocaleString()} Lượng bạc
                        </strong>
                      </span>
                    )}
                  </div>
                )}

                <div className="accgrant-form-actions">
                  <button type="submit" className="accgrant-submit-btn" disabled={submitting}>
                    {submitting
                      ? 'Đang thực thi lệnh...'
                      : adjustAction === 'give'
                      ? '✦ Bước 03 · Xác Nhận Chuyển Tiền Đến Thành Viên'
                      : '✦ Bước 03 · Xác Nhận Lấy Tiền Từ Tài Khoản Thành Viên'}
                  </button>
                </div>
              </form>
            </div>

            <div className="accgrant-rod accgrant-rod--bottom" aria-hidden="true">
              <span className="accgrant-rod-cap" />
              <span className="accgrant-rod-bar" />
              <span className="accgrant-rod-cap" />
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MỤC 02: NHẬN PHÍ XU THUẾ (TỰ ĐỘNG ĐỀ XUẤT CHIA CHO HOÀNG ĐẾ & DỰ TRỮ KHO ADMIN)
          ========================================================= */}
      {activeBranch === 'nhan-phi-xu-thue' && (
        <div className="accgrant-content-stack">
          <div className="accgrant-scroll-card">
            <div className="accgrant-rod accgrant-rod--top" aria-hidden="true">
              <span className="accgrant-rod-cap" />
              <span className="accgrant-rod-bar" />
              <span className="accgrant-rod-cap" />
            </div>

            <div className="accgrant-card-body">
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--tl" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--tr" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--bl" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--br" />

              <div className="accgrant-card-heading">
                <span className="accgrant-card-kicker">Mục 02 · Quản Đốc Thuế Vụ Triều Đình</span>
                <h2 className="accgrant-card-title">
                  Nhận Phí Xu Thuế · Thống Kê Xu Thuế Dân Đã Nộp Thực Tế
                </h2>
              </div>

              {/* CHỈ HIỂN THỊ 1 Ô DUY NHẤT: TỔNG XU THUẾ THỰC TẾ ĐÃ THU */}
              <div className="treasury-tax-cards-grid" style={{ gridTemplateColumns: '1fr' }}>
                <div className="treasury-tax-stat-card">
                  <span className="treasury-stat-kicker">✦ TỔNG XU THUẾ THỰC TẾ ĐÃ THU KỲ NÀY</span>
                  <strong className="treasury-stat-number" style={{ fontSize: '28px' }}>
                    {actuallyCollectedTaxTotal.toLocaleString()} lượng
                  </strong>
                  <span className="treasury-stat-note">
                    Tổng hợp từ {paidMembersCount} / {taxPayingMembers.length} thần dân đã thực sự hoàn tất nộp thuế kỳ này (Chỉ ghi nhận số thuế dân thật sự đã đóng, không hiển thị số thuế bắt buộc đóng).
                  </span>

                  {/* SAU KHI CÓ BẠC THÌ SẼ CÓ NÚT GỬI TOÀN BỘ VÀO THUẾ DÂN */}
                  {actuallyCollectedTaxTotal > 0 && (
                    <div style={{ marginTop: '16px', display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                      {pendingTaxToDeposit > 0 ? (
                        <button
                          type="button"
                          className="accgrant-submit-btn"
                          style={{
                            height: '42px',
                            padding: '0 22px',
                            fontWeight: 'bold',
                            fontSize: '13.5px',
                            background: 'linear-gradient(135deg, #a33b47 0%, #751a24 100%)',
                            borderColor: '#ffd9aa',
                            boxShadow: '0 4px 14px rgba(163, 59, 71, 0.45)',
                            cursor: submitting ? 'wait' : 'pointer',
                          }}
                          onClick={handleDepositAllCollectedTaxToVault}
                          disabled={submitting}
                        >
                          {submitting
                            ? 'Đang gửi vào Quỹ Thuế Dân...'
                            : `✦ Gửi Toàn Bộ Vào Thuế Dân (+${pendingTaxToDeposit.toLocaleString()} Lượng)`}
                        </button>
                      ) : (
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '8px 16px',
                            borderRadius: '6px',
                            background: 'rgba(45, 120, 65, 0.25)',
                            border: '1px solid #7bc68e',
                            color: '#9fe5b0',
                            fontSize: '13px',
                            fontWeight: 'bold',
                          }}
                        >
                          <span>✓ Đã gửi toàn bộ {alreadyDepositedTaxTotal.toLocaleString()} lượng thuế kỳ này vào Quỹ Thuế Dân</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* BẢNG CHI TIẾT THEO DÕI THUẾ THÀNH VIÊN */}
              <div className="treasury-table-wrap" style={{ marginTop: '24px' }}>
                <table className="treasury-table">
                  <thead>
                    <tr>
                      <th>Tài Khoản</th>
                      <th>Danh Xưng</th>
                      <th>Thân Phận</th>
                      <th>Số Dư Hiện Tại</th>
                      <th>Định Mức Quy Định</th>
                      <th>Trạng Thái Nộp Thuế Kỳ Này</th>
                    </tr>
                  </thead>
                  <tbody>
                    {taxPayingMembers.map((m) => {
                      const meta = getRoleMeta(m.role, m)
                      const baseTax = Number(m.baseTaxAmount ?? meta.taxAmount) || 0
                      const taxStat = getMemberTaxStatus(m, baseTax)
                      const dueAmount = baseTax * (taxStat.multiplier || 1)
                      return (
                        <tr key={m.id}>
                          <td><strong>@{m.username}</strong></td>
                          <td>{m.display_name || m.username}</td>
                          <td>{getShortRoleName(m.role, m)}</td>
                          <td>{(Number(m.silver_balance) || 0).toLocaleString()} lượng</td>
                          <td>
                            <span className="treasury-highlight-gold">
                              {dueAmount.toLocaleString()} lượng
                            </span>
                            {taxStat.multiplier > 1 && (
                              <div style={{ fontSize: '11.5px', color: '#ff9ea8' }}>
                                (Gốc {baseTax.toLocaleString()} × {taxStat.multiplier})
                              </div>
                            )}
                          </td>
                          <td>
                            <div className="treasury-tax-badge">
                              <span className={`treasury-tax-pill ${taxStat.pillClass}`}>
                                {taxStat.label}
                              </span>
                              {taxStat.subText && (
                                <span className="treasury-tax-subtext">{taxStat.subText}</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="accgrant-rod accgrant-rod--bottom" aria-hidden="true">
              <span className="accgrant-rod-cap" />
              <span className="accgrant-rod-bar" />
              <span className="accgrant-rod-cap" />
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MỤC 03: QUỸ THUẾ DÂN (TÍCH LŨY TỪ THUẾ DÂN & PHÊ DUYỆT ĐƠN RÚT HOÀNG ĐẾ)
          ========================================================= */}
      {activeBranch === 'thue-dan' && (
        <div className="accgrant-content-stack">
          {/* KHỐI 3A: SỐ DƯ QUỸ THUẾ DÂN HIỆN CÓ & THÔNG TIN HOÀNG ĐẾ TIẾP NHẬN */}
          <div className="accgrant-scroll-card">
            <div className="accgrant-rod accgrant-rod--top" aria-hidden="true">
              <span className="accgrant-rod-cap" />
              <span className="accgrant-rod-bar" />
              <span className="accgrant-rod-cap" />
            </div>

            <div className="accgrant-card-body">
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--tl" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--tr" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--bl" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--br" />

              <div className="accgrant-card-heading">
                <span className="accgrant-card-kicker">Mục 03 · Thống Quản Quốc Khố & Quỹ Thuế Dân</span>
                <h2 className="accgrant-card-title">
                  Quỹ Thuế Dân Triều Đình · Tiếp Nhận Đơn Rút Của Hoàng Đế
                </h2>
              </div>

              {/* 3 THẺ THỐNG KÊ QUỸ THUẾ DÂN */}
              <div className="treasury-tax-cards-grid">
                <div className="treasury-tax-stat-card treasury-tax-stat-card--reserve">
                  <span className="treasury-stat-kicker">01 · TỔNG QUỸ THUẾ DÂN HIỆN CÓ</span>
                  <strong className="treasury-stat-number" style={{ color: '#ffe6a3', fontSize: '26px' }}>
                    {taxVaultBalance.toLocaleString()} lượng
                  </strong>
                  <span className="treasury-stat-note">
                    Tích lũy từ tiền thuế thực tế của thần dân đã nộp. Quỹ chỉ có tác dụng chuyển tiền giải ngân khi Hoàng Đế làm đơn xin rút.
                  </span>
                </div>

                <div className="treasury-tax-stat-card">
                  <span className="treasury-stat-kicker">02 · ĐƠN ĐANG CHỜ PHÊ DUYỆT</span>
                  <strong className="treasury-stat-number" style={{ color: '#ffcf99' }}>
                    {withdrawalPetitions.filter((p) => p.status === 'pending').length} đơn
                  </strong>
                  <span className="treasury-stat-note">
                    Hệ thống đã tự động khấu trừ khỏi Quỹ Thuế Dân, chờ Admin duyệt để chuyển vào tài khoản Hoàng Đế
                  </span>
                </div>

                <div className="treasury-tax-stat-card treasury-tax-stat-card--emperor">
                  <span className="treasury-stat-kicker">03 · TÀI KHOẢN HOÀNG ĐẾ TIẾP NHẬN</span>
                  <strong className="treasury-stat-number">
                    {emperorProfile ? `@${emperorProfile.username}` : 'Chưa có Hoàng Đế'}
                  </strong>
                  <span className="treasury-stat-note">
                    {emperorProfile
                      ? `Số dư hiện tại: ${(Number(emperorProfile.silver_balance) || 0).toLocaleString()} lượng`
                      : 'Hãy cấp tài khoản thân phận Vua / Hoàng Đế'}
                  </span>
                </div>
              </div>
            </div>

            <div className="accgrant-rod accgrant-rod--bottom" aria-hidden="true">
              <span className="accgrant-rod-cap" />
              <span className="accgrant-rod-bar" />
              <span className="accgrant-rod-cap" />
            </div>
          </div>

          {/* KHỐI 3B: BẢNG DUYỆT ĐƠN RÚT THUẾ DÂN CỦA HOÀNG ĐẾ */}
          <div className="accgrant-scroll-card">
            <div className="accgrant-rod accgrant-rod--top" aria-hidden="true">
              <span className="accgrant-rod-cap" />
              <span className="accgrant-rod-bar" />
              <span className="accgrant-rod-cap" />
            </div>

            <div className="accgrant-card-body">
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--tl" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--tr" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--bl" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--br" />

              <div className="accgrant-card-heading">
                <span className="accgrant-card-kicker">Sổ Bộ Tấu Trình · Phê Chuẩn Ngân Khố</span>
                <h2 className="accgrant-card-title">
                  Danh Sách Đơn Xin Trích Rút Thuế Dân Của Hoàng Đế
                </h2>
              </div>

              {withdrawalPetitions.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '36px 16px', color: '#fce2c4', fontStyle: 'italic' }}>
                  Chưa có đơn xin trích rút thuế dân nào từ Hoàng Đế. Khi Hoàng Đế làm đơn trong hồ sơ cá nhân, đơn sẽ hiển thị ngay tại đây.
                </div>
              ) : (
                <div className="treasury-table-wrap">
                  <table className="treasury-table">
                    <thead>
                      <tr>
                        <th>Thời Gian Tấu Trình</th>
                        <th>Hoàng Đế Dâng Đơn</th>
                        <th>Số Tiền Xin Rút</th>
                        <th>Lý Do Trình Bày</th>
                        <th>Trạng Thái</th>
                        <th style={{ textAlign: 'right' }}>Thao Tác Phê Chuẩn</th>
                      </tr>
                    </thead>
                    <tbody>
                      {withdrawalPetitions.map((pet) => {
                        let petAmount = 0
                        let petReason = pet.summary || ''
                        let petEmpUser = pet.author_name || 'Hoàng Đế'
                        try {
                          const parsed = JSON.parse(pet.content)
                          if (parsed.amount) petAmount = Number(parsed.amount)
                          if (parsed.reason) petReason = parsed.reason
                          if (parsed.emperor_username) petEmpUser = parsed.emperor_username
                        } catch {
                          const m = pet.title.match(/(\d+[\d.,]*)/)
                          if (m) petAmount = parseInt(m[1].replace(/[.,]/g, ''), 10)
                        }

                        const isPending = pet.status === 'pending'
                        const isApproved = pet.status === 'approved'
                        const isRejected = pet.status === 'rejected'
                        const isProcessing = processingPetitionId === pet.id

                        return (
                          <tr key={pet.id}>
                            <td style={{ fontSize: '13px', color: '#fce2c4' }}>
                              {pet.created_at ? new Date(pet.created_at).toLocaleString('vi-VN') : '--'}
                            </td>
                            <td>
                              <strong>@{petEmpUser}</strong>
                              <div style={{ fontSize: '12px', color: '#e5b2b8' }}>{pet.author_name}</div>
                            </td>
                            <td>
                              <strong className="treasury-highlight-gold" style={{ fontSize: '15px' }}>
                                +{petAmount.toLocaleString()} lượng
                              </strong>
                            </td>
                            <td style={{ maxWidth: '280px', lineHeight: '1.45', fontSize: '13.5px' }}>
                              “{petReason || 'Không ghi lý do'}”
                            </td>
                            <td>
                              {isPending && (
                                <span className="treasury-petition-badge treasury-petition-badge--pending">
                                  ⏳ Chờ Phê Chuẩn (Đã trừ quỹ)
                                </span>
                              )}
                              {isApproved && (
                                <span className="treasury-petition-badge treasury-petition-badge--approved">
                                  ✓ Đã Phê Chuẩn (Đã chuyển tiền)
                                </span>
                              )}
                              {isRejected && (
                                <span className="treasury-petition-badge treasury-petition-badge--rejected">
                                  ✕ Đã Bác Bỏ (Đã hoàn quỹ)
                                </span>
                              )}
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              {isPending ? (
                                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                                  <button
                                    type="button"
                                    className="accgrant-mini-btn"
                                    style={{ background: '#2e5d3b', borderColor: '#7fd897', color: '#eafff0' }}
                                    onClick={() => handleApproveWithdrawalPetition(pet)}
                                    disabled={isProcessing}
                                  >
                                    {isProcessing ? 'Đang duyệt...' : '✓ Phê Chuẩn (Chuyển Tiền)'}
                                  </button>
                                  <button
                                    type="button"
                                    className="accgrant-mini-btn"
                                    style={{ background: '#5d2e3b', borderColor: '#d87f8f', color: '#ffeaea' }}
                                    onClick={() => handleRejectWithdrawalPetition(pet)}
                                    disabled={isProcessing}
                                  >
                                    {isProcessing ? 'Đang hủy...' : '✕ Bác Bỏ (Hoàn Quỹ)'}
                                  </button>
                                </div>
                              ) : (
                                <span style={{ fontSize: '12.5px', color: '#c49ca2' }}>
                                  Đã xử lý xong
                                </span>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="accgrant-rod accgrant-rod--bottom" aria-hidden="true">
              <span className="accgrant-rod-cap" />
              <span className="accgrant-rod-bar" />
              <span className="accgrant-rod-cap" />
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MỤC 04: NƠI CUNG CẤP TIỀN THEO THÁNG (PHÁT BỔNG LỘC THÁNG)
          ========================================================= */}
      {activeBranch === 'cap-tien-thang' && (
        <div className="accgrant-content-stack">
          <div className="accgrant-scroll-card">
            <div className="accgrant-rod accgrant-rod--top" aria-hidden="true">
              <span className="accgrant-rod-cap" />
              <span className="accgrant-rod-bar" />
              <span className="accgrant-rod-cap" />
            </div>

            <div className="accgrant-card-body">
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--tl" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--tr" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--bl" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--br" />

              <div className="accgrant-card-heading">
                <span className="accgrant-card-kicker">Mục 03 · Phát Lộc Định Kỳ Theo Quy Chế Kinh Tế</span>
                <h2 className="accgrant-card-title">
                  Nơi Cung Cấp Tiền Theo Tháng Cho Thành Viên
                </h2>
              </div>

              <div className="treasury-steps-banner">
                <div className="treasury-step-chip">
                  <strong>Hoàng Đế:</strong> +20.000 lượng/tháng
                </div>
                <div className="treasury-step-chip">
                  <strong>Hoàng Thất:</strong> +10.000 lượng/tháng
                </div>
                <div className="treasury-step-chip">
                  <strong>Quan Lại:</strong> +5.000 lượng/tháng
                </div>
                <div className="treasury-step-chip">
                  <strong>Thế Gia:</strong> +5.000 lượng / tháng
                </div>
                <div className="treasury-step-chip">
                  <strong>Quan Lại Thế Gia:</strong> +7.000 lượng/tháng (5.000 + 2.000 thưởng quan)
                </div>
                <div className="treasury-step-chip">
                  <strong>Dân Thường:</strong> +2.500 lượng/tháng
                </div>
              </div>

              {/* NÚT CẤP ĐỒNG LOẠT HOẶC ĐỒNG HỒ ĐẾM NGƯỢC KHI ĐÃ CẤP XONG */}
              {allEligibleGranted ? (
                <div className="treasury-countdown-box">
                  <div className="treasury-countdown-info">
                    <span className="treasury-countdown-title">
                      ✓ ĐÃ HOÀN TẤT PHÁT BỔNG LỘC THÁNG ({currentMonthKey})
                    </span>
                    <span className="treasury-countdown-desc">
                      Quy chế kinh tế quy định mỗi thành viên chỉ cấp bổng lộc một lần trong kỳ. Nút cấp phát đã được ẩn đi, đồng hồ đang đếm ngược đến kỳ sau để tiếp tục nhận.
                    </span>
                  </div>
                  <div className="treasury-countdown-clock" title="Thời gian đếm ngược tới ngày 01 tháng kế tiếp">
                    ◷ {formatMonthlyCountdown(countdownSecondsLeft)}
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '16px',
                    flexWrap: 'wrap',
                    gap: '12px',
                  }}
                >
                  <div className="treasury-countdown-mini-info">
                    <span
                      style={{
                        color: '#ffe6a3',
                        fontSize: '0.86rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      ◷ Kỳ phát lộc tháng ({currentMonthKey}) · Đếm ngược kỳ kế tiếp:
                      <strong style={{ color: '#fff', letterSpacing: '0.04em' }}>
                        {formatMonthlyCountdown(countdownSecondsLeft)}
                      </strong>
                    </span>
                  </div>

                  <button
                    type="button"
                    className="accgrant-submit-btn"
                    onClick={handleGrantMonthlyToAll}
                    disabled={submitting}
                  >
                    {submitting
                      ? 'Đang phát bổng lộc toàn triều...'
                      : '✦ Phát Tiền Theo Tháng Đồng Loạt Cho Tất Cả Thành Viên'}
                  </button>
                </div>
              )}

              <div className="treasury-table-wrap">
                <table className="treasury-table">
                  <thead>
                    <tr>
                      <th>Tài Khoản</th>
                      <th>Danh Xưng</th>
                      <th>Thân Phận</th>
                      <th>Số Dư Hiện Tại</th>
                      <th>Định Mức Tháng</th>
                      <th style={{ textAlign: 'right' }}>Cấp Phát Từng Bước</th>
                    </tr>
                  </thead>
                  <tbody>
                    {profiles.map((p) => {
                      const grantAmt = getMemberMonthlyGrant(p)
                      const isGranted = isMemberGrantedThisMonth(p)
                      return (
                        <tr key={p.id}>
                          <td><strong>@{p.username}</strong></td>
                          <td>{p.display_name || p.username}</td>
                          <td>
                            {getShortRoleName(p.role, p)}
                          </td>
                          <td>{(Number(p.silver_balance) || 0).toLocaleString()} lượng</td>
                          <td>
                            <strong className="treasury-highlight-gold">+{grantAmt.toLocaleString()} lượng</strong>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            {grantAmt > 0 && (
                              isGranted ? (
                                <span
                                  className="treasury-granted-pill"
                                  title={`Tài khoản đã nhận bổng lộc kỳ này. Đợi đếm ngược hết ${formatMonthlyCountdown(
                                    countdownSecondsLeft
                                  )} để tiếp tục nhận kỳ sau.`}
                                >
                                  ✓ ĐÃ CẤP KỲ NÀY
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  className="accgrant-mini-btn"
                                  onClick={() => handleGrantMonthlyToSingle(p)}
                                  disabled={submitting}
                                >
                                  + Cấp {grantAmt.toLocaleString()} lượng
                                </button>
                              )
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="accgrant-rod accgrant-rod--bottom" aria-hidden="true">
              <span className="accgrant-rod-cap" />
              <span className="accgrant-rod-bar" />
              <span className="accgrant-rod-cap" />
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MỤC 04: LỊCH SỬ HOẠT ĐỘNG NGÂN KHỐ USER & XẾP HẠNG 4 PHÚ HỘ (BẢNG PHONG THẦN I)
          ========================================================= */}
      {activeBranch === 'lich-su-phu-ho' && (
        <div className="accgrant-content-stack">
          {/* KHỐI 4A: XẾP HẠNG 4 NGƯỜI CÓ SỐ TIỀN NHIỀU NHẤT -> BẢNG PHONG THẦN I (PHÚ GIẢ ĐỊCH QUỐC) */}
          <div className="accgrant-scroll-card">
            <div className="accgrant-rod accgrant-rod--top" aria-hidden="true">
              <span className="accgrant-rod-cap" />
              <span className="accgrant-rod-bar" />
              <span className="accgrant-rod-cap" />
            </div>

            <div className="accgrant-card-body">
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--tl" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--tr" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--bl" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--br" />

              <div className="accgrant-card-heading">
                <span className="accgrant-card-kicker">Bảng Phong Thần I · Nhã Phong Đài</span>
                <h2 className="accgrant-card-title">
                  Phú Giả Địch Quốc · Xếp Hạng 4 Người Có Số Tiền Nhiều Nhất
                </h2>
              </div>

              <div className="treasury-top4-grid">
                {topFourRichest.map((u, idx) => {
                  const rankTitles = ['ĐỆ NHẤT CỰ PHÚ', 'ĐỆ NHỊ CỰ PHÚ', 'ĐỆ TAM CỰ PHÚ', 'ĐỆ TỨ CỰ PHÚ']
                  return (
                    <div key={u.id || idx} className="treasury-top4-card">
                      <span className="treasury-top4-rank">{rankTitles[idx]}</span>
                      <h3 className="treasury-top4-name">{u.display_name || u.username}</h3>
                      <span className="treasury-top4-role">@{u.username} · {getShortRoleName(u.role, u)}</span>
                      <div className="treasury-top4-wealth">
                        <strong>{(Number(u.silver_balance) || 0).toLocaleString()} lượng bạc</strong>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
                <button
                  type="button"
                  className="accgrant-submit-btn"
                  onClick={handleSyncTopFourToPhongThan}
                  disabled={submitting}
                >
                  {submitting
                    ? 'Đang sắc phong lên Bảng Phong Thần I...'
                    : '✦ Vinh Danh & Đồng Bộ Top 4 Lên Bảng Phong Thần I (Phú Giả Địch Quốc)'}
                </button>
              </div>
            </div>

            <div className="accgrant-rod accgrant-rod--bottom" aria-hidden="true">
              <span className="accgrant-rod-cap" />
              <span className="accgrant-rod-bar" />
              <span className="accgrant-rod-cap" />
            </div>
          </div>

          {/* KHỐI 4B: BẢNG KÊ KHAI LỊCH SỬ HOẠT ĐỘNG NGÂN KHỐ CỦA USER */}
          <div className="accgrant-scroll-card">
            <div className="accgrant-rod accgrant-rod--top" aria-hidden="true">
              <span className="accgrant-rod-cap" />
              <span className="accgrant-rod-bar" />
              <span className="accgrant-rod-cap" />
            </div>

            <div className="accgrant-card-body">
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--tl" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--tr" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--bl" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--br" />

              <div className="accgrant-card-heading">
                <span className="accgrant-card-kicker">Sổ Bộ Giám Sát Giao Thương</span>
                <h2 className="accgrant-card-title">
                  Bảng Kê Khai Lịch Sử Hoạt Động Ngân Khố Ở Trang User ({filteredLogs.length})
                </h2>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <input
                  type="text"
                  className="accgrant-input"
                  placeholder="Tìm kiếm theo tài khoản, danh xưng, chuyển tiền, đóng thuế, nhận bổng lộc..."
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                />
              </div>

              <div className="treasury-table-wrap">
                <table className="treasury-table">
                  <thead>
                    <tr>
                      <th>Thời Gian</th>
                      <th>Thành Viên</th>
                      <th>Thân Phận</th>
                      <th>Nội Dung Kê Khai (Chuyển tiền / Mua bán / Thuế / Túi đồ)</th>
                      <th>Biến Động</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: '20px' }}>
                          Đang tải bảng kê khai ngân khố...
                        </td>
                      </tr>
                    ) : filteredLogs.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: '20px' }}>
                          Chưa có bản ghi giao dịch ngân khố nào khớp bộ lọc.
                        </td>
                      </tr>
                    ) : (
                      filteredLogs.map((log) => {
                        const { fullStr } = formatActivityDateTime(log.created_at)
                        const { cleanText } = parseActivityAndBagPayload(log.action_detail)
                        return (
                          <tr key={log.id}>
                            <td style={{ whiteSpace: 'nowrap', fontSize: '12.5px', color: '#e5b2b8' }}>{fullStr}</td>
                            <td>
                              <strong>{log.display_name || log.username}</strong>
                              <div style={{ fontSize: '11.5px', color: '#cfa09a' }}>@{log.username}</div>
                            </td>
                            <td>{log.role_title || log.role_id}</td>
                            <td style={{ lineHeight: 1.55 }}>{cleanText}</td>
                            <td style={{ whiteSpace: 'nowrap' }}>
                              <strong className="treasury-highlight-gold">{log.amount_change || '—'}</strong>
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="accgrant-rod accgrant-rod--bottom" aria-hidden="true">
              <span className="accgrant-rod-cap" />
              <span className="accgrant-rod-bar" />
              <span className="accgrant-rod-cap" />
            </div>
          </div>

          {/* KHỐI 4C: SỔ GIAO DỊCH QUỐC KHỐ CHÍNH THỨC (treasury_logs) */}
          <div className="accgrant-scroll-card">
            <div className="accgrant-rod accgrant-rod--top" aria-hidden="true">
              <span className="accgrant-rod-cap" />
              <span className="accgrant-rod-bar" />
              <span className="accgrant-rod-cap" />
            </div>

            <div className="accgrant-card-body">
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--tl" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--tr" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--bl" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--br" />

              <div className="accgrant-card-heading">
                <span className="accgrant-card-kicker">Kiểm Toán Quốc Khố · Transaction Ledger</span>
                <h2 className="accgrant-card-title">
                  Sổ Giao Dịch Quốc Khố Chính Thức ({officialTreasuryLogs.length})
                </h2>
              </div>

              <div className="treasury-table-wrap">
                <table className="treasury-table">
                  <thead>
                    <tr>
                      <th>Thời Gian</th>
                      <th>Nhân Vật / Thân Phận</th>
                      <th>Loại Giao Dịch</th>
                      <th>Biến Động</th>
                      <th>Số Dư Sau</th>
                      <th>Ghi Chú</th>
                    </tr>
                  </thead>
                  <tbody>
                    {officialTreasuryLogs.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: '20px' }}>
                          Chưa có bản ghi giao dịch Quốc Khố nào.
                        </td>
                      </tr>
                    ) : (
                      officialTreasuryLogs.map((tLog) => {
                        const { fullStr } = formatActivityDateTime(tLog.created_at)
                        const amtNum = Number(tLog.amount) || 0
                        return (
                          <tr key={tLog.id}>
                            <td style={{ whiteSpace: 'nowrap', fontSize: '12.5px', color: '#e5b2b8' }}>{fullStr}</td>
                            <td>
                              <strong>@{tLog.actor_username}</strong>
                              <div style={{ fontSize: '11.5px', color: '#cfa09a' }}>{tLog.actor_role}</div>
                            </td>
                            <td>{formatTreasuryActionLabel(tLog.action_type)}</td>
                            <td style={{ whiteSpace: 'nowrap' }}>
                              <strong style={{ color: amtNum >= 0 ? '#9fe5b0' : '#ff9ea8' }}>
                                {amtNum >= 0 ? `+${amtNum.toLocaleString()}` : amtNum.toLocaleString()} lượng
                              </strong>
                            </td>
                            <td style={{ whiteSpace: 'nowrap' }}>
                              {(Number(tLog.balance_after) || 0).toLocaleString()} lượng
                            </td>
                            <td style={{ lineHeight: 1.5 }}>{sanitizePublicTreasuryNote(tLog)}</td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="accgrant-rod accgrant-rod--bottom" aria-hidden="true">
              <span className="accgrant-rod-cap" />
              <span className="accgrant-rod-bar" />
              <span className="accgrant-rod-cap" />
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MỤC 06: GIÁM SÁT TƯ KHỐ THẾ GIA (CHẾ ĐỘ CHỈ ĐỌC CHO ADMIN)
          ========================================================= */}
      {activeBranch === 'tu-kho-the-gia' && (
        <div className="accgrant-content-stack">
          <div className="accgrant-scroll-card">
            <div className="accgrant-rod accgrant-rod--top" aria-hidden="true">
              <span className="accgrant-rod-cap" />
              <span className="accgrant-rod-bar" />
              <span className="accgrant-rod-cap" />
            </div>

            <div className="accgrant-card-body">
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--tl" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--tr" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--bl" />
              <AncientCornerOrnament className="accgrant-corner accgrant-corner--br" />

              <div className="accgrant-card-heading">
                <span className="accgrant-card-kicker">
                  Mục 06 · Chỉ Đọc — Admin Kiểm Tra Tài Chính Gia Tộc
                </span>
                <h2 className="accgrant-card-title">
                  Giám Sát Tư Khố Các Thế Gia ({clans.length} Gia Tộc · Chế Độ Chỉ Đọc)
                </h2>
              </div>

              <div
                style={{
                  marginBottom: '16px',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: '1px solid #d4b47c',
                  background: 'rgba(54, 82, 62, 0.35)',
                  color: '#ffe6a3',
                  fontSize: '0.86rem',
                }}
              >
                <strong>✦ CHẾ ĐỘ CHỈ ĐỌC (READ-ONLY):</strong> Đài Quản Trị xem toàn bộ số dư và lịch sử giao dịch Tư khố của mọi gia tộc để kiểm tra đối soát; không có quyền nộp hay rút tiền khỏi Tư khố thay gia tộc.
              </div>

              <div className="treasury-tax-cards-grid" style={{ marginBottom: '20px' }}>
                {clans.map((c) => (
                  <div key={c.id} className="treasury-tax-stat-card">
                    <span className="treasury-stat-kicker">
                      {c.name} {c.is_royal ? '· Hoàng Tộc' : '· Thế Gia'}
                    </span>
                    <strong className="treasury-stat-number">
                      {Number(c.treasury_balance || 0).toLocaleString()} lượng
                    </strong>
                    <span className="treasury-stat-note">
                      Gia chủ: <strong>{c.head_display_name || 'Chưa bổ nhiệm'}</strong> · Thành viên: {c.member_count || 0}
                    </span>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap' }}>
                <label className="accgrant-label" htmlFor="admin-clan-log-filter" style={{ margin: 0 }}>
                  Lọc theo Thế Gia:
                </label>
                <div className="accgrant-select-wrap accgrant-select-wrap--compact">
                  <select
                    id="admin-clan-log-filter"
                    className="accgrant-select"
                    value={selectedClanFilter}
                    onChange={(e) => setSelectedClanFilter(e.target.value)}
                  >
                    <option value="all">Tất cả {clans.length} thế gia</option>
                    {clans.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({Number(c.treasury_balance || 0).toLocaleString()} lượng)
                      </option>
                    ))}
                  </select>
                  <span className="accgrant-select-chevron" aria-hidden="true">▾</span>
                </div>
              </div>

              <div className="treasury-table-wrap">
                <table className="treasury-table">
                  <thead>
                    <tr>
                      <th>Thời Gian</th>
                      <th>Thế Gia</th>
                      <th>Người Thao Tác</th>
                      <th>Hành Động &amp; Mục Đích Chi</th>
                      <th>Đối Tượng Nhận</th>
                      <th>Biến Động</th>
                      <th>Số Dư Tư Khố Sau</th>
                      <th>Ghi Chú</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const visibleClanLogs =
                        selectedClanFilter === 'all'
                          ? clanTreasuryLogs
                          : clanTreasuryLogs.filter((l) => l.clan_id === selectedClanFilter)
                      if (visibleClanLogs.length === 0) {
                        return (
                          <tr>
                            <td colSpan={8} style={{ textAlign: 'center', padding: '20px' }}>
                              Chưa có giao dịch Tư khố nào khớp bộ lọc.
                            </td>
                          </tr>
                        )
                      }
                      return visibleClanLogs.map((log) => {
                        const { fullStr } = formatActivityDateTime(log.created_at)
                        const isDeposit = log.action_type === 'deposit'
                        const amt = Number(log.amount) || 0
                        const purposeText = isDeposit
                          ? 'Nộp bạc vào Tư khố'
                          : log.spend_purpose === 'tra_gia_no'
                          ? 'Rút chi: Trả gia nô trong gia đình'
                          : log.spend_purpose === 'cap_con_cai'
                          ? 'Rút chi: Cấp cho con cái thế gia'
                          : 'Rút chi Tư khố'
                        return (
                          <tr key={log.id}>
                            <td style={{ whiteSpace: 'nowrap', fontSize: '12.5px', color: '#e5b2b8' }}>{fullStr}</td>
                            <td><strong>{log.clan_name || log.clan_id}</strong></td>
                            <td>
                              <strong>{log.actor_display_name || log.actor_username}</strong>
                              <div style={{ fontSize: '11.5px', color: '#cfa09a' }}>@{log.actor_username}</div>
                            </td>
                            <td>{purposeText}</td>
                            <td>
                              {log.target_username ? (
                                <span>
                                  {log.target_display_name || log.target_username} (@{log.target_username})
                                </span>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td style={{ whiteSpace: 'nowrap' }}>
                              <strong style={{ color: isDeposit ? '#9fe5b0' : '#ff9ea8' }}>
                                {isDeposit ? `+${amt.toLocaleString()}` : `-${amt.toLocaleString()}`} lượng
                              </strong>
                            </td>
                            <td style={{ whiteSpace: 'nowrap' }}>
                              {(Number(log.balance_after) || 0).toLocaleString()} lượng
                            </td>
                            <td style={{ lineHeight: 1.5 }}>{log.note || '—'}</td>
                          </tr>
                        )
                      })
                    })()}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="accgrant-rod accgrant-rod--bottom" aria-hidden="true">
              <span className="accgrant-rod-cap" />
              <span className="accgrant-rod-bar" />
              <span className="accgrant-rod-cap" />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
