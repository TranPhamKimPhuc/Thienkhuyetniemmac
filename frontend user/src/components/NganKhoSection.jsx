import { useEffect, useState } from 'react'
import { apiRequest } from '../services/api'
import { recordUserActivity, USER_ACTIVITY_CATEGORIES } from '../services/userActivity'
import './NganKhoSection.css'

const CHO_DIEN_FEE_RATE = 0.3 // 30% phí chợ thường nộp vào Quốc Khố
const LAND_CYCLE_SECONDS = 7 * 24 * 3600 // Chu kỳ 7 ngày (1 tuần)
const DEFAULT_TIMEZONE = 'Asia/Ho_Chi_Minh'

function getMonthKeyInTimezone(tz = DEFAULT_TIMEZONE, date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
    }).formatToParts(date)
    const y = parts.find((p) => p.type === 'year')?.value
    const m = parts.find((p) => p.type === 'month')?.value
    if (y && m) return `${y}-${m}`
  } catch {
    // fallback
  }
  const d = new Date(date.getTime() + 7 * 3600 * 1000)
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

function getDayInTimezone(tz = DEFAULT_TIMEZONE, date = new Date()) {
  try {
    return Number(new Intl.DateTimeFormat('en-CA', { timeZone: tz, day: '2-digit' }).format(date)) || 1
  } catch {
    return new Date(date.getTime() + 7 * 3600 * 1000).getUTCDate()
  }
}

function formatHanVietCountdown(totalSecs) {
  const s = Math.max(0, Math.floor(totalSecs))
  const days = Math.floor(s / 86400)
  const hours = Math.floor((s % 86400) / 3600)
  const mins = Math.floor((s % 3600) / 60)
  const secs = s % 60
  const hh = String(hours).padStart(2, '0')
  const mm = String(mins).padStart(2, '0')
  const ss = String(secs).padStart(2, '0')
  return days > 0 ? `${days} nhật ${hh}:${mm}:${ss}` : `${hh}:${mm}:${ss}`
}

function getSecondsLeftInCurrentMonth() {
  const vnOffsetMs = 7 * 3600 * 1000
  const vnNow = new Date(Date.now() + vnOffsetMs)
  const nextMonthFirstDayMs =
    Date.UTC(vnNow.getUTCFullYear(), vnNow.getUTCMonth() + 1, 1, 0, 0, 0, 0) - vnOffsetMs
  return Math.max(0, Math.floor((nextMonthFirstDayMs - Date.now()) / 1000))
}

function getSecondsLeftInTaxOpenWindow(openDays = 14) {
  const vnOffsetMs = 7 * 3600 * 1000
  const vnNow = new Date(Date.now() + vnOffsetMs)
  const windowEndMs =
    Date.UTC(vnNow.getUTCFullYear(), vnNow.getUTCMonth(), openDays + 1, 0, 0, 0, 0) - vnOffsetMs
  return Math.max(0, Math.floor((windowEndMs - Date.now()) / 1000))
}

/* Hoa văn góc khung cổ phong đồng bộ với Hồ Sơ & Phong Thần */
function AncientCornerFiligree({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M1.5 22.5V4.5C1.5 2.84 2.84 1.5 4.5 1.5H22.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M5 17V7C5 5.9 5.9 5 7 5H17"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeOpacity="0.7"
        strokeLinecap="round"
      />
      <rect
        x="3.5"
        y="3.5"
        width="3"
        height="3"
        transform="rotate(45 5 5)"
        fill="currentColor"
      />
    </svg>
  )
}

/* Bộ hình ảnh minh họa Cổ Vật SVG để hiển thị theo ô nhỏ có tên bên dưới trong Túi Đồ */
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
    return <img src={imageUrl} alt="" className="ngankho-bag-thumb-img" />
  }
  switch (iconId) {
    case 'da-minh-chau':
      return (
        <svg viewBox="0 0 64 64" className="ngankho-bag-svg" fill="none">
          <circle cx="32" cy="30" r="18" fill="url(#userPearlGrad)" stroke="#fce2c4" strokeWidth="1.6" />
          <circle cx="26" cy="24" r="5" fill="rgba(255,255,255,0.65)" />
          <path d="M16 48C22 44 42 44 48 48L44 54H20L16 48Z" fill="#854c55" stroke="#fce2c4" strokeWidth="1.3" />
          <defs>
            <radialGradient id="userPearlGrad" cx="0.35" cy="0.3" r="0.7">
              <stop offset="0%" stopColor="#fffdf7" />
              <stop offset="55%" stopColor="#f5d5b8" />
              <stop offset="100%" stopColor="#9c5c67" />
            </radialGradient>
          </defs>
        </svg>
      )
    case 'co-cam':
      return (
        <svg viewBox="0 0 64 64" className="ngankho-bag-svg" fill="none">
          <rect x="10" y="22" width="44" height="20" rx="5" fill="#63333a" stroke="#fce2c4" strokeWidth="1.6" />
          <line x1="14" y1="27" x2="50" y2="27" stroke="#fce2c4" strokeWidth="1" />
          <line x1="14" y1="32" x2="50" y2="32" stroke="#fce2c4" strokeWidth="1" />
          <line x1="14" y1="37" x2="50" y2="37" stroke="#fce2c4" strokeWidth="1" />
          <circle cx="44" cy="32" r="3" fill="#fce2c4" />
        </svg>
      )
    case 'bao-kiem':
      return (
        <svg viewBox="0 0 64 64" className="ngankho-bag-svg" fill="none">
          <path d="M48 12L52 16L26 42L22 38L48 12Z" fill="#fce2c4" stroke="#dfa49c" strokeWidth="1.3" />
          <path d="M18 34L30 46" stroke="#fce2c4" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M14 50L22 42" stroke="#854c55" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="13" cy="51" r="2.5" fill="#fce2c4" />
        </svg>
      )
    case 'binh-ngoc':
      return (
        <svg viewBox="0 0 64 64" className="ngankho-bag-svg" fill="none">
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
        <svg viewBox="0 0 64 64" className="ngankho-bag-svg" fill="none">
          <line x1="14" y1="50" x2="46" y2="18" stroke="#fce2c4" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="46" cy="18" r="6" fill="#9c5460" stroke="#fce2c4" strokeWidth="1.5" />
          <path d="M46 24V36M51 22V32" stroke="#fce2c4" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="46" cy="38" r="1.8" fill="#fce2c4" />
          <circle cx="51" cy="34" r="1.6" fill="#fce2c4" />
        </svg>
      )
    case 'quat-truc':
      return (
        <svg viewBox="0 0 64 64" className="ngankho-bag-svg" fill="none">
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
        <svg viewBox="0 0 64 64" className="ngankho-bag-svg" fill="none">
          <rect x="19" y="10" width="26" height="44" rx="4" fill="#854c55" stroke="#fce2c4" strokeWidth="1.8" />
          <rect x="23" y="14" width="18" height="36" rx="2" stroke="rgba(252,226,196,0.5)" strokeWidth="1" />
          <circle cx="32" cy="32" r="5" stroke="#fce2c4" strokeWidth="1.4" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 64 64" className="ngankho-bag-svg" fill="none">
          <circle cx="32" cy="30" r="17" fill="#63333a" stroke="#fce2c4" strokeWidth="1.8" />
          <circle cx="32" cy="30" r="6" fill="#241116" stroke="#fce2c4" strokeWidth="1.4" />
          <path d="M32 47V57M29 55L32 58L35 55" stroke="#e9c59a" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )
  }
}

function parseLogBagPayload(rawDetail = '') {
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

function isPublicTransferLog(log = {}) {
  const detail = String(log.action_detail || '').trim()
  if (!detail || /tư\s*khố/i.test(detail)) return false
  if (log.category !== 'trao-doi-tien-bac') return false
  return /^Chuyển\s+[\d.,]+\s+lượng/i.test(detail)
}

/* =========================================================
   QUY CHẾ KINH TẾ - I. THÂN PHẬN VÀ THU NHẬP
   ========================================================= */
export const ROLE_FINANCIAL_RULES = {
  'hoang-de': {
    id: 'hoang-de',
    order: '00',
    title: 'Vua (Hoàng Đế)',
    initialSilver: 50000,
    monthlySalary: 20000,
    monthlyIncomeText: '20.000 lượng / tháng',
    taxAmount: 5000,
    taxNote: 'Tô thuế định kỳ 5.000 lượng / tháng',
    landAcres: 100,
    landLabel: '100 mẫu hoàng gia',
    weeklyLandYield: 1000,
    isEmperor: true,
    desc: 'Vua (Hoàng Đế): Khởi tạo 50.000 lượng · Nguyệt bổng 20.000 lượng/tháng · Tô thuế 5.000 lượng/tháng · Đất 100 mẫu (+1.000 lượng/tuần) · Quản lý Quỹ Thuế Dân.',
  },
  'hoang-that': {
    id: 'hoang-that',
    order: '01',
    title: 'Hoàng Thất',
    initialSilver: 20000,
    monthlySalary: 10000,
    monthlyIncomeText: '10.000 lượng / tháng',
    taxAmount: 3500,
    taxNote: 'Thuế nhà nước 3.500 lượng (đã gồm phí nuôi binh & nô gia)',
    landAcres: 50,
    landLabel: '50 mẫu hoàng tộc',
    weeklyLandYield: 500,
    desc: 'Hoàng thất: Khởi tạo 20.000 lượng · Thu nhập tháng 10.000 lượng · Thuế nhà nước 3.500 lượng (đã gồm phí nuôi binh và phí nô gia) · Đất 50 mẫu (+500 lượng/tuần).',
  },
  'quan-trieu-dinh': {
    id: 'quan-trieu-dinh',
    order: '02',
    title: 'Quan Lại (Không thuộc Thế gia)',
    initialSilver: 10000,
    monthlySalary: 5000,
    monthlyIncomeText: '5.000 lượng / tháng',
    taxAmount: 1500,
    taxNote: 'Tô thuế định kỳ 1.500 lượng / tháng',
    landAcres: 20,
    landLabel: '20 mẫu quan điền',
    weeklyLandYield: 200,
    desc: 'Quan lại (không thuộc thế gia): Khởi tạo 10.000 lượng · Thu nhập tháng 5.000 lượng · Tô thuế 1.500 lượng · Đất 20 mẫu (+200 lượng/tuần).',
  },
  'the-gia': {
    id: 'the-gia',
    order: '03',
    title: 'Thế Gia và Quan Lại',
    initialSilver: 10000,
    extraOfficialChildAccount: 5000,
    monthlySalary: 5000,
    monthlyIncomeText: '5.000 lượng / tháng',
    taxAmount: 1500,
    taxNote: 'Tô thuế định kỳ 1.500 lượng / tháng',
    landAcres: 20,
    landLabel: '20 mẫu tư điền thế gia',
    weeklyLandYield: 200,
    desc: 'Thế gia và Quan lại: Khởi tạo 10.000 lượng (gia đình có con làm quan thêm tài khoản riêng 5.000 lượng) · Thu nhập tháng 5.000 lượng · Tô thuế 1.500 lượng · Đất 20 mẫu (+200 lượng/tuần).',
  },
  'the-gia-quan-lai': {
    id: 'the-gia-quan-lai',
    order: '03b',
    title: 'Quan Lại Thuộc Thế Gia',
    initialSilver: 10000,
    extraOfficialChildAccount: 5000,
    monthlySalary: 5000,
    officialMonthlyBonus: 2000,
    monthlyIncomeText: '5.000 lượng (+2.000 lượng thưởng quan lại)',
    taxAmount: 1500,
    taxNote: 'Tô thuế định kỳ 1.500 lượng / tháng',
    landAcres: 20,
    landLabel: '20 mẫu tư điền thế gia',
    weeklyLandYield: 200,
    desc: 'Quan lại thuộc thế gia: Khởi tạo 10.000 lượng (gia đình có con làm quan thêm tài khoản riêng 5.000 lượng) · Thu nhập tháng 5.000 lượng (+2.000 lượng thưởng quan lại) · Tô thuế 1.500 lượng · Đất 20 mẫu (+200 lượng/tuần).',
  },
  'nguoi-dan': {
    id: 'nguoi-dan',
    order: '04',
    title: 'Dân Buôn / Dân Thường',
    initialSilver: 5000,
    monthlySalary: 2500,
    monthlyIncomeText: '2.500 lượng / tháng',
    taxAmount: 300,
    taxNote: 'Tô thuế định kỳ 300 lượng / tháng',
    landAcres: 2,
    landLabel: '2 mẫu dân điền',
    weeklyLandYield: 20,
    desc: 'Dân buôn / Dân thường: Khởi tạo 5.000 lượng · Thu nhập tháng 2.500 lượng · Tô thuế 300 lượng · Đất 2 mẫu (+20 lượng/tuần).',
  },
}

/* Vật phẩm lạ mẫu trên Chợ Điền cho người chơi sưu tập (mỗi món có iconId tương ứng để lưu vào Túi Đồ) */
const DEFAULT_CHO_DIEN_ITEMS = [
  {
    id: 'cd-1',
    name: 'Dạ Minh Châu Tây Vực',
    iconId: 'da-minh-chau',
    seller: 'Thương Hội Lạc Dương',
    price: 2000,
    desc: 'Châu ngọc phát sáng trong đêm thu thập từ đoàn thương buôn Tây Vực, vật phẩm quý hiếm cho giới sưu tầm.',
    rarity: 'Kỳ Bảo Hiếm Có',
  },
  {
    id: 'cd-2',
    name: 'Cổ Cầm Tiêu Vĩ Thiên Niên',
    iconId: 'co-cam',
    seller: 'Thanh Vân Sơn Trang',
    price: 1500,
    desc: 'Đàn cổ làm từ gỗ ngô đồng ngàn năm, âm sắc thanh thoát trầm hùng bậc nhất kinh kỳ.',
    rarity: 'Trân Phẩm Văn Nhân',
  },
  {
    id: 'cd-3',
    name: 'Bình Ngọc Bích Dương Chi',
    iconId: 'binh-ngoc',
    seller: 'Đông Thị Cổ Ngoạn Các',
    price: 800,
    desc: 'Bình ngọc trắng mịn không tì vết, chạm khắc vân mây triều trước.',
    rarity: 'Đồ Lạ Sưu Tập',
  },
  {
    id: 'cd-4',
    name: 'Huyết Ngọc Bội Song Ngư',
    iconId: 'ngoc-boi',
    seller: 'Kỳ Trân Dị Bảo Các',
    price: 1200,
    desc: 'Ngọc bội sắc đỏ tự nhiên khắc hình song ngư tương truyền mang lại đại cát.',
    rarity: 'Cổ Vật Bí Truyền',
  },
]

export function isEmperorUser(u) {
  if (!u) return false
  const role = String(u.role?.id || u.role || u.profile?.role || '').toLowerCase()
  if (role === 'hoang-de') return true
  if (role === 'hoang-that') {
    const rank = String(u.rank_title || u.profile?.rank_title || '').toLowerCase()
    if (/thiên tử|hoàng đế|cửu ngũ/.test(rank)) return true
  }
  return false
}

export default function NganKhoSection({
  loggedInUser,
  activeSubTab = 'transfer',
  onUpdateProfile,
  onBackHome,
  onGoToHoSo,
}) {
  const isRegistered = Boolean(loggedInUser && !loggedInUser.role?.isGuest && loggedInUser.username)
  const roleId = loggedInUser?.profile?.role || loggedInUser?.role?.id || 'nguoi-dan'
  const isEmperor = isEmperorUser(loggedInUser)

  // Cấu hình kinh tế đồng bộ từ backend (/api/treasury/config)
  const [economyConfig, setEconomyConfig] = useState(null)
  const activeRoleRules = economyConfig?.roleFinancialRules || ROLE_FINANCIAL_RULES
  const activePenaltyRules = economyConfig?.taxPenaltyRules || {
    normalMultiplier: 1,
    overdueOnceMultiplier: 2,
    overdueThreeTimesMultiplier: 3,
    timezone: DEFAULT_TIMEZONE,
  }
  const activeMarketRules = economyConfig?.marketRules || {
    choDienFeeRate: CHO_DIEN_FEE_RATE,
  }

  const effectiveRoleId = isEmperor ? 'hoang-de' : roleId
  const finRule =
    activeRoleRules[effectiveRoleId] || activeRoleRules['nguoi-dan'] || ROLE_FINANCIAL_RULES['nguoi-dan']
  const fullMonthlyIncome =
    (Number(finRule.monthlySalary) || 0) + (Number(finRule.officialMonthlyBonus) || 0)

  const roleTitle = finRule.title
  const isRoyal = roleId === 'hoang-that' || isEmperor
  const registryLabel = isRoyal ? 'Hoàng Tịch' : 'Hộ Tịch'

  // Trạng thái cửa vào: 'terms' -> 'opening' -> 'exchange'
  const [gateStage, setGateStage] = useState(() => {
    try {
      const agreed = sessionStorage.getItem(`ngankho_terms_agreed_${loggedInUser?.username}`)
      return agreed === 'true' ? 'exchange' : 'terms'
    } catch {
      return 'terms'
    }
  })

  // Modal xem lại giấy khế ước
  const [showReviewTerms, setShowReviewTerms] = useState(false)

  // Điều khoản cam kết
  const [agreedNoHack, setAgreedNoHack] = useState(false)
  const [agreedNoSteal, setAgreedNoSteal] = useState(false)
  const [agreedObeyLaw, setAgreedObeyLaw] = useState(false)
  const [termsError, setTermsError] = useState('')

  // Số dư tài khoản (dùng số dư thực tế từ hồ sơ DB, không tự ý phát tiền khi số dư về 0)
  const [silverBalance, setSilverBalance] = useState(() => {
    const raw = loggedInUser?.profile?.silver_balance
    return raw !== null && raw !== undefined ? Math.max(0, Number(raw) || 0) : finRule.initialSilver
  })
  const [loadingBalance, setLoadingBalance] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  // Tư Khố Thế Gia
  const [clanTreasury, setClanTreasury] = useState(null)
  const [loadingClanTreasury, setLoadingClanTreasury] = useState(false)
  const [clanDepositAmount, setClanDepositAmount] = useState('')
  const [clanDepositNote, setClanDepositNote] = useState('')
  const [clanWithdrawPurpose, setClanWithdrawPurpose] = useState('tra_gia_no')
  const [clanWithdrawTargetId, setClanWithdrawTargetId] = useState('')
  const [clanWithdrawAmount, setClanWithdrawAmount] = useState('')
  const [clanWithdrawNote, setClanWithdrawNote] = useState('')
  const [clanFeedback, setClanFeedback] = useState(null)
  const [officialTreasuryLogs, setOfficialTreasuryLogs] = useState([])

  // Trạng thái thu hoạch Điền Sản tự động theo bộ đếm ngược
  const [landFeedback, setLandFeedback] = useState(null)
  const [landSecondsLeft, setLandSecondsLeft] = useState(() => {
    try {
      const key = `hsqlq_land_next_ts_${loggedInUser?.username}`
      const savedTs = Number(localStorage.getItem(key))
      if (savedTs && savedTs > Date.now()) {
        return Math.max(1, Math.round((savedTs - Date.now()) / 1000))
      }
      const firstTs = Date.now() + LAND_CYCLE_SECONDS * 1000
      if (loggedInUser?.username) {
        localStorage.setItem(key, String(firstTs))
      }
      return LAND_CYCLE_SECONDS
    } catch {
      return LAND_CYCLE_SECONDS
    }
  })

  // Kỳ đầu tháng hiện tại (YYYY-MM theo múi giờ chuẩn Asia/Ho_Chi_Minh)
  const tz = activePenaltyRules.timezone || DEFAULT_TIMEZONE
  const taxOpenDays = Number(activePenaltyRules.taxOpenDays) || 14
  const currentMonthKey = getMonthKeyInTimezone(tz)
  const currentDayInTz = getDayInTimezone(tz)
  const isInTaxOpenWindow = currentDayInTz >= 1 && currentDayInTz <= taxOpenDays
  const [monthSecondsLeft, setMonthSecondsLeft] = useState(() => getSecondsLeftInCurrentMonth())
  const [taxOpenSecondsLeft, setTaxOpenSecondsLeft] = useState(() =>
    getSecondsLeftInTaxOpenWindow(taxOpenDays)
  )

  // Trạng thái Xu Thuế đầu tháng đồng bộ từ DB (tax_records)
  const [taxRecord, setTaxRecord] = useState({
    status: 'unpaid',
    paidAt: null,
    paidMonthKey: '',
    monthKey: currentMonthKey,
    isOverdue: false,
    overdueCount: 0,
    multiplier: 1,
    baseTax: finRule.taxAmount,
    currentDueTax: finRule.taxAmount,
    paidAmount: 0,
  })

  const isTaxAlreadyPaidThisMonth =
    taxRecord.status === 'paid' && (taxRecord.monthKey || taxRecord.paidMonthKey) === currentMonthKey

  // Sổ tô thuế mở trong 2 tuần đầu mỗi tháng (ngày 01 - 14) hoặc khi còn nợ thuế kỳ trước
  const isTaxBoardVisible =
    !isTaxAlreadyPaidThisMonth && (isInTaxOpenWindow || taxRecord.isOverdue)
  const [taxFeedback, setTaxFeedback] = useState(null)
  const [monthlySalaryGrant, setMonthlySalaryGrant] = useState({ granted: false, amount: 0 })

  const overdueCount = Number(taxRecord.overdueCount) || 0
  const taxMultiplier =
    Number(taxRecord.multiplier) ||
    (overdueCount >= 3
      ? activePenaltyRules.overdueThreeTimesMultiplier || 3
      : overdueCount >= 1
      ? activePenaltyRules.overdueOnceMultiplier || 2
      : activePenaltyRules.normalMultiplier || 1)
  const currentDueTax = (Number(finRule.taxAmount) || 0) * taxMultiplier

  // Điều hướng bằng thanh nhỏ bên trái (BottomNav subItems):
  // 'transfer' | 'tax' | 'tax-vault' | 'clan-treasury' | 'history'
  const activeTab = activeSubTab || 'transfer'

  // Tab 01: Chuyển tiền & Đổi tiền
  const [recipientUsername, setRecipientUsername] = useState('')
  const [availableRecipients, setAvailableRecipients] = useState([])
  const [transferCurrency, setTransferCurrency] = useState('silver')
  const [transferAmount, setTransferAmount] = useState('')
  const [transferNote, setTransferNote] = useState('')
  const [transferFeedback, setTransferFeedback] = useState(null)

  // ĐẶC QUYỀN HOÀNG ĐẾ: QUỸ THUẾ DÂN & ĐƠN TRÍCH RÚT
  const [taxVaultBalance, setTaxVaultBalance] = useState(0)
  const [emperorPetitions, setEmperorPetitions] = useState([])
  const [vaultWithdrawAmount, setVaultWithdrawAmount] = useState('')
  const [vaultWithdrawReason, setVaultWithdrawReason] = useState('')
  const [vaultWithdrawSubmitting, setVaultWithdrawSubmitting] = useState(false)
  const [vaultWithdrawNotice, setVaultWithdrawNotice] = useState(null)

  const handleSubmitVaultWithdraw = async (e) => {
    e?.preventDefault?.()
    const amt = Math.max(0, parseInt(vaultWithdrawAmount, 10) || 0)
    if (amt <= 0) {
      setVaultWithdrawNotice({ type: 'error', text: 'Vui lòng nhập số lượng ngân lượng muốn rút hợp lệ (> 0).' })
      return
    }
    if (amt > taxVaultBalance) {
      setVaultWithdrawNotice({
        type: 'error',
        text: `Quỹ Thuế Dân hiện có ${taxVaultBalance.toLocaleString()} lượng, không đủ để trích rút ${amt.toLocaleString()} lượng!`,
      })
      return
    }
    if (!vaultWithdrawReason.trim()) {
      setVaultWithdrawNotice({ type: 'error', text: 'Vui lòng ghi rõ lý do trình bày để dâng tấu trình lên Đài Quản Trị.' })
      return
    }

    setVaultWithdrawSubmitting(true)
    setVaultWithdrawNotice(null)
    try {
      const res = await apiRequest('POST', '/treasury/vault/petition', {
        amount: amt,
        reason: vaultWithdrawReason.trim(),
      })
      setTaxVaultBalance(res.newVaultBalance)
      setVaultWithdrawAmount('')
      setVaultWithdrawReason('')
      setVaultWithdrawNotice({
        type: 'success',
        text: `Đã dâng tấu trình thành công! Hệ thống đã tự động khấu trừ -${amt.toLocaleString()} lượng khỏi Quỹ Thuế Dân. Đang chờ Đài Quản Trị phê chuẩn giải ngân vào tài khoản của bệ hạ.`,
      })
      await loadTreasuryAndClanData()
    } catch (err) {
      setVaultWithdrawNotice({ type: 'error', text: err.message || 'Không thể dâng đơn' })
    } finally {
      setVaultWithdrawSubmitting(false)
    }
  }


  // Tab 02: Chợ Điền (Phí 30% nộp Quốc Khố) & Chợ Đen / Chợ Đêm (0% phí, kèm bài role giao dịch)
  const [marketMode, setMarketMode] = useState('cho-dien')
  const [marketItems, setMarketItems] = useState(() => {
    try {
      const saved = localStorage.getItem('hsqlq_cho_dien_items')
      return saved ? JSON.parse(saved) : DEFAULT_CHO_DIEN_ITEMS
    } catch {
      return DEFAULT_CHO_DIEN_ITEMS
    }
  })
  const [newItemName, setNewItemName] = useState('')
  const [newItemIconId, setNewItemIconId] = useState('ngoc-boi')
  const [newItemPrice, setNewItemPrice] = useState('')
  const [newItemDesc, setNewItemDesc] = useState('')
  const [marketFeedback, setMarketFeedback] = useState(null)

  // Chợ Đêm (Giao dịch role bên ngoài - không mất phí duy trì)
  const [nightPartner, setNightPartner] = useState('')
  const [nightAmount, setNightAmount] = useState('')
  const [nightItemName, setNightItemName] = useState('')
  const [nightRoleText, setNightRoleText] = useState('')

  // Tab 04: Bảng Kê Khai Lịch Sử Hoạt Động Ngân Khố & Top 4 Phú Hộ (Bảng Phong Thần I · Phú Giả Địch Quốc)
  const [topFourRichest, setTopFourRichest] = useState([])
  const [treasuryHistoryLogs, setTreasuryHistoryLogs] = useState([])
  const [loadingHistory, setLoadingHistory] = useState(false)

  // Tab 05: Túi Đồ (Những gì User đã mua, được Admin tặng hoặc User tặng nhau kèm mô tả)
  const [bagItems, setBagItems] = useState([])
  const [selectedBagItem, setSelectedBagItem] = useState(null)
  const [giftToUsername, setGiftToUsername] = useState('')
  const [giftSelectedBagId, setGiftSelectedBagId] = useState('new-custom')
  const [giftNewItemName, setGiftNewItemName] = useState('Huyết Ngọc Bội Song Ngư')
  const [giftNewIconId, setGiftNewIconId] = useState('ngoc-boi')
  const [giftMessageBetweenUsers, setGiftMessageBetweenUsers] = useState('')
  const [bagFeedback, setBagFeedback] = useState(null)

  // Đồng bộ cấu hình kinh tế, số dư, sổ thuế, lương, Tư khố và lịch sử từ Backend
  const loadTreasuryAndClanData = async () => {
    if (!loggedInUser?.username) return
    setLoadingBalance(true)
    setLoadingHistory(true)
    setLoadingClanTreasury(true)
    try {
      const [cfgRes, overview] = await Promise.all([
        apiRequest('GET', '/treasury/config').catch(() => null),
        apiRequest('GET', '/treasury/overview'),
      ])

      if (cfgRes) {
        setEconomyConfig(cfgRes)
      }

      if (overview?.profile) {
        const fresh = overview.profile
        const nextSilver = Math.max(0, Number(fresh.silver_balance) || 0)
        setSilverBalance(nextSilver)
        onUpdateProfile?.(fresh)

        if (fresh.clan_id) {
          const clanData = await apiRequest('GET', '/clans/my-treasury').catch(() => null)
          setClanTreasury(clanData)
          if (clanData?.members?.length) {
            const firstTarget = clanData.members.find((m) => m.id !== fresh.id)
            if (firstTarget && !clanWithdrawTargetId) {
              setClanWithdrawTargetId(firstTarget.id)
            }
          }
        } else {
          setClanTreasury({ hasClan: false, clan: null, members: [], logs: [] })
        }
      }

      if (overview?.taxRecord) {
        setTaxRecord(overview.taxRecord)
      }
      if (overview?.monthlySalaryGrant) {
        setMonthlySalaryGrant(overview.monthlySalaryGrant)
      }
      if (overview?.isEmperor) {
        setTaxVaultBalance(Math.max(0, Number(overview.taxVaultBalance) || 0))
        setEmperorPetitions(Array.isArray(overview.emperorPetitions) ? overview.emperorPetitions : [])
      }
      if (Array.isArray(overview?.topFourRichest)) {
        setTopFourRichest(overview.topFourRichest)
      }
      if (Array.isArray(overview?.availableRecipients)) {
        setAvailableRecipients(overview.availableRecipients)
      }
      if (Array.isArray(overview?.treasuryLogs)) {
        setOfficialTreasuryLogs(overview.treasuryLogs)
      }

      const logsRes = overview?.userActivityLogs ?? overview?.activityLogs
      if (Array.isArray(logsRes)) {
        setTreasuryHistoryLogs(logsRes)

        const myUname = String(loggedInUser.username || '').toLowerCase()
        const extractedBag = []
        logsRes.forEach((row) => {
          const { bagItem } = parseLogBagPayload(row.action_detail)
          if (bagItem && bagItem.itemName) {
            const isRecipient = String(bagItem.recipientUsername || '').toLowerCase() === myUname
            const isSender = String(bagItem.senderUsername || '').toLowerCase() === myUname
            if (isRecipient || isSender) {
              extractedBag.push({
                ...bagItem,
                relation: isRecipient ? 'received' : 'sent',
              })
            }
          }
        })

        if (extractedBag.length === 0) {
          extractedBag.push({
            id: `init-token-${loggedInUser.username}`,
            itemName: `Lệnh Bài ${registryLabel} Khởi Tạo`,
            iconId: 'kim-lenh',
            imageUrl: '',
            senderUsername: 'Đài Quản Trị',
            senderDisplayName: 'Hộ Bộ & Lại Bộ Nha Môn',
            recipientUsername: loggedInUser.username,
            recipientDisplayName: loggedInUser.profile?.display_name || loggedInUser.username,
            sourceType: 'Ngự Ban Khi Nhập Tịch',
            description: `Tín vật xác nhận thân phận ${roleTitle} chính thức tại Quốc Khố.`,
            createdAt: new Date().toISOString(),
            relation: 'received',
          })
        }

        setBagItems(extractedBag)
        if (!selectedBagItem && extractedBag.length > 0) {
          setSelectedBagItem(extractedBag[0])
        }
      }
    } catch (err) {
      console.warn('[NganKho] Lỗi tải dữ liệu ngân khố:', err.message)
    } finally {
      setLoadingBalance(false)
      setLoadingHistory(false)
      setLoadingClanTreasury(false)
    }
  }

  const refreshBalances = () => loadTreasuryAndClanData()
  const loadHistoryTopFourAndBag = () => loadTreasuryAndClanData()

  useEffect(() => {
    if (isRegistered) {
      loadTreasuryAndClanData()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loggedInUser?.username, isRegistered])

  useEffect(() => {
    if (isRegistered && activeTab === 'history') {
      loadTreasuryAndClanData()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab])

  // Lưu một vật phẩm mới vào Túi Đồ trên Supabase user_activity_logs
  const saveBagItemToSupabaseLog = async (bagPayload, humanSummary) => {
    await recordUserActivity({
      username: bagPayload.recipientUsername,
      displayName: bagPayload.recipientDisplayName,
      roleId: loggedInUser.role?.id,
      roleTitle: loggedInUser.role?.title,
      category: USER_ACTIVITY_CATEGORIES.STORAGE_USAGE.id,
      actionDetail: `${humanSummary} ||TUIDO||${JSON.stringify(bagPayload)}`,
      amountChange: '+1 Vật Phẩm Túi Đồ',
    })
  }

  // Chấp nhận điều khoản và Mở cửa
  const handleAcceptTermsAndOpenGate = (e) => {
    e.preventDefault()
    if (!agreedNoHack || !agreedNoSteal || !agreedObeyLaw) {
      setTermsError('Vui lòng điểm chỉ chấp thuận toàn bộ các điều luật nghiêm cấm của Hộ Bộ trước khi khai mở quốc khố.')
      return
    }

    setTermsError('')
    setGateStage('opening')

    try {
      sessionStorage.setItem(`ngankho_terms_agreed_${loggedInUser?.username}`, 'true')
    } catch {
      // ignore
    }

    setTimeout(() => {
      setGateStage('exchange')
    }, 1800)
  }

  // Thu lợi tức Điền Sản tự động khi bộ đếm ngược về 0 (gọi transaction backend)
  const handleAutoGrantLandYield = async () => {
    if (!finRule.weeklyLandYield || !loggedInUser?.username) return
    try {
      const res = await apiRequest('POST', '/treasury/land-yield')
      setSilverBalance(res.newSilverBalance)
      setLandFeedback({
        type: 'success',
        text: `✦ Điền sản mãn kỳ (00:00:00): Hệ thống đã tự động ban cấp +${(res.yieldAmount || finRule.weeklyLandYield).toLocaleString()} lượng hoa lợi từ ${finRule.landAcres} mẫu đất và bắt đầu đếm ngược kỳ kế tiếp.`,
      })
      loadTreasuryAndClanData()
    } catch (err) {
      setLandFeedback({ type: 'error', text: `Không thể nhận hoa lợi điền sản: ${err.message}` })
    }
  }

  // Bộ đếm thời gian Điền Sản chạy mỗi giây
  useEffect(() => {
    if (!isRegistered || !loggedInUser?.username) return undefined

    const timer = setInterval(() => {
      setLandSecondsLeft((prev) => {
        if (prev <= 1) {
          handleAutoGrantLandYield()
          const nextTargetTs = Date.now() + LAND_CYCLE_SECONDS * 1000
          try {
            localStorage.setItem(`hsqlq_land_next_ts_${loggedInUser.username}`, String(nextTargetTs))
          } catch {
            // ignore
          }
          return LAND_CYCLE_SECONDS
        }
        return prev - 1
      })

      setMonthSecondsLeft(getSecondsLeftInCurrentMonth())
      setTaxOpenSecondsLeft(getSecondsLeftInTaxOpenWindow(taxOpenDays))
    }, 1000)

    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRegistered, loggedInUser?.username, finRule.weeklyLandYield, taxOpenDays])

  // Nộp Xu Thuế đầu mỗi tháng (Áp dụng thống nhất cho TẤT CẢ thân phận bao gồm Hoàng Đế)
  const handlePayTax = async () => {
    const taxToPay = currentDueTax
    if (taxToPay <= 0) return

    if (silverBalance < taxToPay) {
      setTaxFeedback({
        type: 'error',
        text: `Số dư trong tài khoản không đủ để đóng xu thuế đầu tháng (${taxToPay.toLocaleString()} lượng · Hệ số x${taxMultiplier}). Hiện chỉ có ${silverBalance.toLocaleString()} lượng.`,
      })
      return
    }

    setIsProcessing(true)
    setTaxFeedback(null)
    try {
      const res = await apiRequest('POST', '/treasury/pay-tax')
      setSilverBalance(res.newSilverBalance)
      if (res.taxRecord) setTaxRecord(res.taxRecord)
      setMonthSecondsLeft(getSecondsLeftInCurrentMonth())
      setTaxFeedback({
        type: 'success',
        text: `Đã hoàn tất nộp ${res.paidAmount.toLocaleString()} lượng tô thuế sơ nguyệt (Hệ số x${res.multiplier}). Đã ghi nhận vào lịch sử giao dịch Quốc Khố và khóa sổ đến hạn kỳ sau.`,
      })
      await loadTreasuryAndClanData()
    } catch (err) {
      setTaxFeedback({ type: 'error', text: err.message || 'Không thể đóng thuế' })
    } finally {
      setIsProcessing(false)
    }
  }

  // Nộp tiền vào Tư Khố Thế Gia (thành viên đúng gia tộc hoặc gia chủ)
  const handleClanDeposit = async (e) => {
    e.preventDefault()
    if (!clanTreasury?.clan?.id) return
    const amountNum = parseInt(clanDepositAmount, 10)
    if (Number.isNaN(amountNum) || amountNum <= 0) {
      setClanFeedback({ type: 'error', text: 'Số lượng nộp vào Tư khố phải lớn hơn 0.' })
      return
    }
    if (amountNum > silverBalance) {
      setClanFeedback({
        type: 'error',
        text: `Số dư cá nhân (${silverBalance.toLocaleString()} lượng) không đủ để nộp ${amountNum.toLocaleString()} lượng.`,
      })
      return
    }

    setIsProcessing(true)
    setClanFeedback(null)
    try {
      const res = await apiRequest('POST', `/clans/${encodeURIComponent(clanTreasury.clan.id)}/treasury/deposit`, {
        amount: amountNum,
        note: clanDepositNote.trim(),
      })
      setSilverBalance(res.newSilverBalance)
      setClanDepositAmount('')
      setClanDepositNote('')
      setClanFeedback({
        type: 'success',
        text: `Đã nộp +${amountNum.toLocaleString()} lượng vào Tư Khố ${clanTreasury.clan.name}. Số dư Tư khố hiện tại: ${res.newClanBalance.toLocaleString()} lượng.`,
      })
      await loadTreasuryAndClanData()
    } catch (err) {
      setClanFeedback({ type: 'error', text: err.message || 'Không thể nộp vào Tư khố' })
    } finally {
      setIsProcessing(false)
    }
  }

  // Rút / Chi tiêu từ Tư Khố (CHỈ GIA CHỦ; chỉ chi Trả gia nô hoặc Cấp con cái trong đúng gia tộc)
  const handleClanWithdraw = async (e) => {
    e.preventDefault()
    if (!clanTreasury?.clan?.id) return
    const amountNum = parseInt(clanWithdrawAmount, 10)
    if (Number.isNaN(amountNum) || amountNum <= 0) {
      setClanFeedback({ type: 'error', text: 'Số lượng rút chi từ Tư khố phải lớn hơn 0.' })
      return
    }
    if (!clanWithdrawTargetId) {
      setClanFeedback({ type: 'error', text: 'Vui lòng chọn đối tượng nhận tiền trong gia tộc.' })
      return
    }
    if (amountNum > (clanTreasury.clan.treasury_balance || 0)) {
      setClanFeedback({
        type: 'error',
        text: `Số dư Tư khố hiện chỉ còn ${(clanTreasury.clan.treasury_balance || 0).toLocaleString()} lượng, không thể rút quá số dư!`,
      })
      return
    }

    setIsProcessing(true)
    setClanFeedback(null)
    try {
      const res = await apiRequest('POST', `/clans/${encodeURIComponent(clanTreasury.clan.id)}/treasury/withdraw`, {
        spend_purpose: clanWithdrawPurpose,
        target_profile_id: clanWithdrawTargetId,
        amount: amountNum,
        note: clanWithdrawNote.trim(),
      })
      setClanWithdrawAmount('')
      setClanWithdrawNote('')
      setClanFeedback({
        type: 'success',
        text: `Đã xuất Tư khố -${amountNum.toLocaleString()} lượng thành công! Số dư Tư khố còn lại: ${res.newClanBalance.toLocaleString()} lượng.`,
      })
      await loadTreasuryAndClanData()
    } catch (err) {
      setClanFeedback({ type: 'error', text: err.message || 'Không thể chi tiêu từ Tư khố' })
    } finally {
      setIsProcessing(false)
    }
  }

  // Chuyển tiền giữa các tài khoản (atomic backend transaction)
  const handleTransferCurrency = async (e) => {
    e.preventDefault()
    const targetUser = recipientUsername.trim()
    const amountNum = parseInt(transferAmount, 10)

    if (!targetUser) {
      setTransferFeedback({ type: 'error', text: 'Vui lòng chọn tài khoản / danh hiệu người nhận.' })
      return
    }
    if (targetUser.toLowerCase() === loggedInUser.username.toLowerCase()) {
      setTransferFeedback({ type: 'error', text: 'Không thể tự chuyển giao ngân lượng cho chính mình.' })
      return
    }
    if (Number.isNaN(amountNum) || amountNum <= 0) {
      setTransferFeedback({ type: 'error', text: 'Số lượng chuyển giao phải lớn hơn 0.' })
      return
    }
    if (amountNum > silverBalance) {
      setTransferFeedback({ type: 'error', text: `Ngân Lượng không đủ (hiện có: ${silverBalance.toLocaleString()} lượng).` })
      return
    }

    setIsProcessing(true)
    setTransferFeedback(null)
    try {
      const res = await apiRequest('POST', '/treasury/transfer', {
        recipient_username: targetUser,
        amount: amountNum,
        note: transferNote.trim(),
      })
      setSilverBalance(res.newSilverBalance)
      setRecipientUsername('')
      setTransferAmount('')
      setTransferNote('')
      setTransferFeedback({
        type: 'success',
        text: `Đã chuyển thành công ${amountNum.toLocaleString()} Ngân Lượng (Lượng bạc) cho "${res.recipient?.display_name || targetUser}".`,
      })
      await loadTreasuryAndClanData()
    } catch (err) {
      setTransferFeedback({ type: 'error', text: `Giao dịch chuyển giao thất bại: ${err.message}` })
    } finally {
      setIsProcessing(false)
    }
  }

  // Chợ Điền: Đăng bán món đồ lạ lên Chợ Thường
  const handlePostChoDienItem = (e) => {
    e.preventDefault()
    const cleanName = newItemName.trim()
    const priceNum = parseInt(newItemPrice, 10)
    const cleanDesc = newItemDesc.trim()

    if (!cleanName || Number.isNaN(priceNum) || priceNum <= 0) {
      setMarketFeedback({ type: 'error', text: 'Vui lòng nhập tên món đồ lạ và giá bán hợp lệ (> 0 lượng).' })
      return
    }

    const newItem = {
      id: `cd-${Date.now()}`,
      name: cleanName,
      iconId: newItemIconId,
      seller: loggedInUser.username,
      sellerDisplay: loggedInUser.profile?.display_name || loggedInUser.username,
      price: priceNum,
      desc: cleanDesc || 'Vật phẩm kỳ trân dị bảo đăng bán công khai tại Chợ Điền.',
      rarity: 'Vật Phẩm Sưu Tập',
    }

    const updated = [newItem, ...marketItems]
    setMarketItems(updated)
    try {
      localStorage.setItem('hsqlq_cho_dien_items', JSON.stringify(updated))
    } catch {
      // ignore
    }

    const fee30 = Math.round(priceNum * CHO_DIEN_FEE_RATE)
    const net70 = priceNum - fee30
    setNewItemName('')
    setNewItemPrice('')
    setNewItemDesc('')
    setMarketFeedback({
      type: 'success',
      text: `Đã đăng tin bán "${cleanName}" lên Chợ Điền với giá ${priceNum.toLocaleString()} lượng. Khi có người mua, hệ thống trích 30% phí (${fee30.toLocaleString()} lượng) nộp vào Quốc Khố, bạn thực nhận ${net70.toLocaleString()} lượng.`,
    })
  }

  // Chợ Điền: Mua món đồ lạ trên Chợ Thường (transaction backend)
  const handleBuyChoDienItem = async (item) => {
    if (silverBalance < item.price) {
      setMarketFeedback({
        type: 'error',
        text: `Ngân lượng không đủ để mua "${item.name}" (Cần ${item.price.toLocaleString()} lượng, hiện có ${silverBalance.toLocaleString()} lượng).`,
      })
      return
    }

    setIsProcessing(true)
    setMarketFeedback(null)
    try {
      const res = await apiRequest('POST', '/treasury/market/cho-dien', {
        name: item.name,
        seller: item.seller,
        sellerDisplay: item.sellerDisplay || item.seller,
        price: item.price,
        iconId: item.iconId || 'ngoc-boi',
        desc: item.desc || '',
      })
      setSilverBalance(res.newSilverBalance)
      setMarketFeedback({
        type: 'success',
        text: `Mua thành công "${item.name}" (${item.price.toLocaleString()} lượng)! Hệ thống đã trích 30% phí (${res.feeToTreasury.toLocaleString()} lượng) nộp Quốc Khố.`,
      })
      await loadTreasuryAndClanData()
    } catch (err) {
      setMarketFeedback({ type: 'error', text: `Lỗi giao dịch Chợ Điền: ${err.message}` })
    } finally {
      setIsProcessing(false)
    }
  }

  // Chợ Đen / Chợ Đêm: Giao dịch role bên ngoài (transaction backend)
  const handleNightMarketTrade = async (e) => {
    e.preventDefault()
    const targetUser = nightPartner.trim()
    const amountNum = parseInt(nightAmount, 10)
    const cleanItem = nightItemName.trim()
    const cleanRoleText = nightRoleText.trim()

    if (!targetUser || !cleanItem || Number.isNaN(amountNum) || amountNum <= 0) {
      setMarketFeedback({
        type: 'error',
        text: 'Vui lòng nhập đầy đủ Tài khoản đối tác, Tên món đồ giao dịch ngầm và Số lượng (> 0).',
      })
      return
    }
    if (cleanRoleText.length < 15) {
      setMarketFeedback({
        type: 'error',
        text: 'Theo Quy Chế Chợ Đen (Chợ Đêm): Giao dịch không đăng tin trên web được miễn 100% phí duy trì nhưng bắt buộc phải đính kèm một bài role ngắn mô tả quá trình giao dịch.',
      })
      return
    }
    if (amountNum > silverBalance) {
      setMarketFeedback({
        type: 'error',
        text: `Ngân lượng không đủ để chuyển khoản Chợ Đêm (Cần ${amountNum.toLocaleString()} lượng, hiện có ${silverBalance.toLocaleString()} lượng).`,
      })
      return
    }

    setIsProcessing(true)
    setMarketFeedback(null)
    try {
      const res = await apiRequest('POST', '/treasury/market/night-trade', {
        partner_username: targetUser,
        item_name: cleanItem,
        amount: amountNum,
        role_text: cleanRoleText,
      })
      setSilverBalance(res.newSilverBalance)
      setNightPartner('')
      setNightAmount('')
      setNightItemName('')
      setNightRoleText('')
      setMarketFeedback({
        type: 'success',
        text: `Giao dịch Chợ Đêm thành công! Đã chuyển ${amountNum.toLocaleString()} lượng cho "${res.recipientName}" (Phí 0%).`,
      })
      await loadTreasuryAndClanData()
    } catch (err) {
      setMarketFeedback({ type: 'error', text: `Giao dịch Chợ Đêm thất bại: ${err.message}` })
    } finally {
      setIsProcessing(false)
    }
  }

  // Tab 05: User tặng vật phẩm cho User khác kèm mô tả để hai người gửi & nhận đều xem được chi tiết
  const handleUserGiftItemToUser = async (e) => {
    e.preventDefault()
    const targetUser = giftToUsername.trim()
    const cleanMsg = giftMessageBetweenUsers.trim()

    if (!targetUser) {
      setBagFeedback({ type: 'error', text: 'Vui lòng nhập tài khoản thành viên nhận quà tặng.' })
      return
    }
    if (targetUser.toLowerCase() === loggedInUser.username.toLowerCase()) {
      setBagFeedback({ type: 'error', text: 'Không thể tự gửi tặng vật phẩm cho chính mình.' })
      return
    }
    if (!cleanMsg) {
      setBagFeedback({
        type: 'error',
        text: 'Vui lòng đề mô tả / lời nhắn gửi tặng để cả hai người gửi và nhận có thể xem chi tiết.',
      })
      return
    }

    const existingItem =
      giftSelectedBagId !== 'new-custom' ? bagItems.find((b) => b.id === giftSelectedBagId) : null
    const finalItemName = existingItem ? existingItem.itemName : giftNewItemName.trim()
    const finalIconId = existingItem ? existingItem.iconId || 'ngoc-boi' : giftNewIconId

    if (!finalItemName) {
      setBagFeedback({ type: 'error', text: 'Vui lòng chọn hoặc nhập tên vật phẩm gửi tặng.' })
      return
    }

    setIsProcessing(true)
    setBagFeedback(null)

    try {
      const targetRows = await supabaseFetch('profiles', {
        method: 'GET',
        query: `username=ilike.${encodeURIComponent(targetUser)}&select=*`,
      })

      if (!Array.isArray(targetRows) || targetRows.length === 0) {
        setBagFeedback({ type: 'error', text: `Không tìm thấy tài khoản "${targetUser}" trong sổ tịch.` })
        setIsProcessing(false)
        return
      }

      const recipient = targetRows[0]
      const giftPayload = {
        id: `bag-gift-${Date.now()}`,
        itemName: finalItemName,
        iconId: finalIconId,
        imageUrl: existingItem?.imageUrl || '',
        senderUsername: loggedInUser.username,
        senderDisplayName: loggedInUser.profile?.display_name || loggedInUser.username,
        recipientUsername: recipient.username,
        recipientDisplayName: recipient.display_name || recipient.username,
        sourceType: 'Tín Vật Tặng Nhau Giữa Thành Viên',
        description: cleanMsg,
        createdAt: new Date().toISOString(),
      }

      await saveBagItemToSupabaseLog(
        giftPayload,
        `[Tặng Vật Phẩm Túi Đồ] "${loggedInUser.profile?.display_name || loggedInUser.username}" (@${
          loggedInUser.username
        }) tặng "${finalItemName}" cho "${recipient.display_name || recipient.username}" (@${
          recipient.username
        }). Mô tả giữa hai người: "${cleanMsg}"`
      )

      setGiftToUsername('')
      setGiftMessageBetweenUsers('')
      setBagFeedback({
        type: 'success',
        text: `Đã gửi tặng bảo vật "${finalItemName}" kèm lời đề tặng tới Túi Đồ của "${
          recipient.display_name || recipient.username
        }"! Cả hai người đều có thể bấm vào ô vật phẩm để xem chi tiết lời nhắn.`,
      })
      await loadHistoryTopFourAndBag()
    } catch (err) {
      setBagFeedback({ type: 'error', text: `Không thể gửi tặng vật phẩm: ${err.message}` })
    } finally {
      setIsProcessing(false)
    }
  }

  // =========================================================
  // 1. NẾU LÀ TÀI KHOẢN KHÁCH / CHƯA ĐĂNG NHẬP: ĐUỔI KHÁCH
  // =========================================================
  if (!isRegistered) {
    return (
      <article className="ngankho-trespass-card">
        <div className="ngankho-card-top-rod" aria-hidden="true">
          <span className="ngankho-card-rod-cap" />
          <span className="ngankho-card-rod-bar" />
          <span className="ngankho-card-rod-cap" />
        </div>

        <div className="ngankho-card-body">
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--tl" />
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--tr" />
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--bl" />
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--br" />

          <div className="ngankho-seal-stamp" aria-hidden="true">
            <span>CẤM BƯỚC</span>
          </div>

          <header className="ngankho-trespass-header">
            <span className="ngankho-trespass-kicker">✦ TRIỀU ĐÌNH TRỌNG ĐỊA · QUỐC KHỐ CẤM ĐỊA ✦</span>
            <h1 className="ngankho-trespass-title">Khách Quan Chớ Bước Vọng Động · Xin Mời Mau Rời Gót!</h1>
            <p className="ngankho-trespass-sub">Hộ Bộ Nha Môn Nghiêm Lệnh · Lữ Khách Phương Xa Miễn Phép Vào</p>
          </header>

          <div className="ngankho-scroll-divider" aria-hidden="true">
            <span className="ngankho-divider-diamond" />
            <span className="ngankho-divider-line" />
            <span className="ngankho-divider-diamond" />
          </div>

          <div className="ngankho-trespass-proclamation">
            <p className="ngankho-trespass-p">
              <strong>Kính cáo lữ khách:</strong> Nơi đây chính là <strong>Thâm Cung Kim Ngân Quốc Khố</strong>, chốn thâm nghiêm cất giữ báu vật xã tắc, kim ngân châu báu và sổ bổng lộc triều đình. Phàm là người bước vào đây bắt buộc phải có <strong>Hộ Tịch</strong> hoặc <strong>Hoàng Tịch</strong> đã lập ấn tín chính thức.
            </p>
            <p className="ngankho-trespass-p">
              Khách quan thân là lữ khách vân du phương xa ghé thăm chốn kinh kỳ, chỉ được phép dạo bước ngắm cảnh sơn thủy, thưởng lãm hoa đào nơi phố thị. Cớ sao dám tự ý bén mảng đến cửa ngõ ngân khố?
            </p>
            <p className="ngankho-trespass-p ngankho-trespass-warning">
              <em>Thị vệ mang đao đã rút kiếm cảnh giới! Xin khách quan hãy mau mau lui gót ra ngoài dạo phố Đông Thị thưởng trà, chớ để quan quân hộ vệ tống giam vào thiên lao Đại Lý Tự thẩm vấn tội rình mò ngân khố!</em>
            </p>
          </div>

          <div className="ngankho-trespass-actions">
            <button type="button" className="ngankho-btn-retreat" onClick={onBackHome}>
              ↩ Nghe Lời Thị Vệ · Mau Mau Lui Bước Ra Ngoài
            </button>
            <button type="button" className="ngankho-btn-login" onClick={onGoToHoSo}>
              ✦ Đến Khung Hồ Sơ Nhập Cư Lập Ấn Tín
            </button>
          </div>
        </div>

        <div className="ngankho-card-bottom-rod" aria-hidden="true">
          <span className="ngankho-card-rod-cap" />
          <span className="ngankho-card-rod-bar" />
          <span className="ngankho-card-rod-cap" />
        </div>
      </article>
    )
  }

  // =========================================================
  // 2. NẾU LÀ NGƯỜI CÓ HỘ TỊCH, HOÀNG TỊCH:
  //    BƯỚC 1: XEM & ĐIỂM CHỈ GIẤY KHẾ ƯỚC
  //    BƯỚC 2: HIỆU ỨNG MỞ CỬA CUNG ĐIỆN VÀO NƠI TRAO ĐỔI
  // =========================================================
  if (gateStage === 'terms' || gateStage === 'opening') {
    return (
      <div className="ngankho-gate-container">
        {gateStage === 'opening' && (
          <div className="ngankho-palace-doors ngankho-palace-doors--opening">
            <div className="ngankho-door ngankho-door--left">
              <div className="ngankho-door-knocker">
                <span className="ngankho-knocker-ring" />
                <span className="ngankho-knocker-boss">HỘ</span>
              </div>
              <div className="ngankho-door-studs" />
            </div>

            <div className="ngankho-door ngankho-door--right">
              <div className="ngankho-door-knocker">
                <span className="ngankho-knocker-ring" />
                <span className="ngankho-knocker-boss">BỘ</span>
              </div>
              <div className="ngankho-door-studs" />
            </div>

            <div className="ngankho-golden-glow" aria-hidden="true">
              <div className="ngankho-glow-ray" />
              <span className="ngankho-opening-banner">✦ KHAI MÔN QUỐC KHỐ · NGHÊNH ĐÓN QUÝ KHÁCH ✦</span>
            </div>
          </div>
        )}

        {gateStage === 'terms' && (
          <article className="ngankho-pact-card">
            <div className="ngankho-card-top-rod" aria-hidden="true">
              <span className="ngankho-card-rod-cap" />
              <span className="ngankho-card-rod-bar" />
              <span className="ngankho-card-rod-cap" />
            </div>

            <header className="ngankho-pact-header">
              <div className="ngankho-royal-badge">
                <span>✦ HỘ BỘ NHA MÔN NGHÊNH TIẾP ✦</span>
              </div>
              <h1 className="ngankho-pact-title">
                Kính Cẩn Kính Mời {roleTitle} Bước Vào Ngân Khố
              </h1>
              <p className="ngankho-pact-sub">
                Ấn tín {registryLabel}: <strong>{loggedInUser.profile?.display_name || loggedInUser.username}</strong> ({loggedInUser.username})
              </p>
            </header>

            <div className="ngankho-scroll-divider" aria-hidden="true">
              <span className="ngankho-divider-diamond" />
              <span className="ngankho-divider-line" />
              <span className="ngankho-divider-diamond" />
            </div>

            <div className="ngankho-pact-body">
              <p className="ngankho-pact-welcome">
                Hộ Bộ nha môn kính nghênh quý vị bước vào Quốc Khố triều đình. Quy chế kinh tế áp dụng cho thân phận của quý vị: <strong>{finRule.desc}</strong>
              </p>

              <div className="ngankho-rules-scroll">
                <h3 className="ngankho-rules-heading">✦ THIẾT LUẬT NGHIÊM CẤM & QUY CHẾ KINH TẾ QUỐC KHỐ</h3>
                <ul className="ngankho-rules-list">
                  <li>
                    <strong>01 · TUYỆT ĐỐI KHÔNG DÙNG TÀ THUẬT (HACK / BUG / TRICK):</strong> Nghiêm cấm mọi hành vi lợi dụng lỗi hệ thống, can thiệp mã nguồn, sử dụng công cụ gian lận để làm sai lệch sổ bộ kim ngân hoặc nhân bản tiền tệ.
                  </li>
                  <li>
                    <strong>02 · TUYỆT ĐỐI KHÔNG CÓ HÀNH VI TRỘM CẮP:</strong> Nghiêm cấm trộm cắp bổng lộc, chiếm đoạt ngân lượng phi pháp của người khác hoặc tẩu tán tài sản công quỹ quốc khố.
                  </li>
                  <li>
                    <strong>03 · MINH BẠCH VÀ CHỊU SỰ GIÁM SÁT:</strong> Mọi lệnh chuyển tiền, quy đổi kim ngân hoặc nộp thuế đầu tháng đều được lưu vết vào Bảng Kê Khai Lịch Sử Ngân Khố.
                  </li>
                  <li>
                    <strong>04 · THIẾT LUẬT XU THUẾ ĐẦU THÁNG (MỞ 2 TUẦN · PHẠT X2, X3):</strong> Sổ tô thuế khai mở trong 2 tuần đầu mỗi tháng (ngày 01 – {String(taxOpenDays).padStart(2, '0')}). Nếu nộp trễ hoặc thiếu, tháng sau thuế tự động <em>nhân đôi (x2)</em>, trễ lần ba sẽ <em>nhân ba (x3)</em> và báo thẳng lên Admin.
                  </li>
                </ul>
              </div>

              <form className="ngankho-terms-form" onSubmit={handleAcceptTermsAndOpenGate}>
                <div className="ngankho-checkboxes-group">
                  <label className="ngankho-checkbox-item">
                    <input
                      type="checkbox"
                      checked={agreedNoHack}
                      onChange={(e) => setAgreedNoHack(e.target.checked)}
                    />
                    <span>Cam kết tuyệt đối <strong>KHÔNG DÙNG HACK / TRICK / BUG</strong> thao túng ngân khố.</span>
                  </label>

                  <label className="ngankho-checkbox-item">
                    <input
                      type="checkbox"
                      checked={agreedNoSteal}
                      onChange={(e) => setAgreedNoSteal(e.target.checked)}
                    />
                    <span>Cam kết <strong>KHÔNG TRỘM CẮP</strong>, chiếm đoạt ngân lượng tài sản của chốn kinh kỳ.</span>
                  </label>

                  <label className="ngankho-checkbox-item">
                    <input
                      type="checkbox"
                      checked={agreedObeyLaw}
                      onChange={(e) => setAgreedObeyLaw(e.target.checked)}
                    />
                    <span>Đồng thuận nộp Xu Thuế đầu mỗi tháng (trễ phạt x2, x3) và tuân thủ quốc pháp.</span>
                  </label>
                </div>

                {termsError && <div className="ngankho-terms-error">{termsError}</div>}

                <div className="ngankho-pact-actions">
                  <button type="submit" className="ngankho-btn-open-gate">
                    ✦ ĐIỂM CHỈ KHẾ ƯỚC · MỞ CỬA BƯỚC VÀO NƠI TRAO ĐỔI ✦
                  </button>
                </div>
              </form>
            </div>

            <div className="ngankho-card-bottom-rod" aria-hidden="true">
              <span className="ngankho-card-rod-cap" />
              <span className="ngankho-card-rod-bar" />
              <span className="ngankho-card-rod-cap" />
            </div>
          </article>
        )}
      </div>
    )
  }

  // =========================================================
  // 3. BƯỚC 3: SẢNH NGÂN KHỐ ĐỒNG BỘ PHONG CÁCH CỔ PHONG
  // =========================================================
  return (
    <article className="ngankho-exchange-hub">
      <header className="guscroll-open-header">
        <div className="ngankho-hub-status-bar">
          <span className="ngankho-hub-badge">✦ QUỐC KHỐ HOÀNG GIA · HỘ BỘ QUẢN ĐỐC ✦</span>
          <button
            type="button"
            className="ngankho-hub-terms-link"
            onClick={() => setShowReviewTerms(true)}
            title="Xem lại Khế ước thiết luật triều đình"
          >
            ✦ Xem lại Giấy Khế Ước
          </button>
        </div>

        <h1 className="guscroll-open-title">Sảnh Giao Dịch & Quản Đốc Ngân Khố</h1>
        <p className="guscroll-open-sub">
          {registryLabel}: <strong>{loggedInUser.profile?.display_name || loggedInUser.username}</strong> ({roleTitle}) · Hộ Bộ Nha Môn phụng chỉ
        </p>
      </header>

      <div className="guscroll-open-rule" aria-hidden="true">
        <span className="guscroll-open-rule-diamond" />
        <span className="guscroll-open-rule-line" />
      </div>

      {/* Ô TỔNG QUAN BO VIỀN TRÒN GỌN GÀNG · VĂN PHONG HÁN VIỆT CỔ PHONG */}
      <div
        className={`ngankho-vault-overview ${
          isEmperor || clanTreasury?.hasClan ? 'ngankho-vault-overview--auto' : 'ngankho-vault-overview--three'
        }`}
      >
        {/* MỤC 1: BẠCH NGÂN BỔNG LỘC */}
        <div className="ngankho-vault-slot ngankho-vault-slot--silver">
          <div className="ngankho-slot-top">
            <span className="ngankho-slot-badge">壹 · BẠCH NGÂN BỔNG LỘC</span>
            <button
              type="button"
              className="ngankho-refresh-mini"
              onClick={refreshBalances}
              disabled={loadingBalance}
              title="Đồng bộ sổ bạch ngân"
            >
              ↻
            </button>
          </div>
          <div className="ngankho-slot-main">
            <strong className="ngankho-slot-val">{silverBalance.toLocaleString()} Lượng</strong>
            <span className="ngankho-slot-desc">
              Khởi tịch: {finRule.initialSilver.toLocaleString()} · Nguyệt bổng:{' '}
              {fullMonthlyIncome > 0 ? `${fullMonthlyIncome.toLocaleString()} lượng/tháng` : 'Không có'}
              {monthlySalaryGrant?.granted ? ' · ✓ Đã nhận tháng này' : ''}
            </span>
          </div>
          {fullMonthlyIncome > 0 && (
            <div
              className="ngankho-slot-countdown-bar"
              title="Đếm ngược thời gian tới kỳ phát bổng lộc đầu tháng tiếp theo từ Hộ Bộ"
            >
              <span className="ngankho-countdown-icon">◷</span>
              <span className="ngankho-countdown-label">Kỳ bổng kế tiếp:</span>
              <strong className="ngankho-countdown-val">{formatHanVietCountdown(monthSecondsLeft)}</strong>
            </div>
          )}
        </div>

        {/* MỤC 2: ĐIỀN SẢN HOA LỢI */}
        <div className="ngankho-vault-slot ngankho-vault-slot--land">
          <div className="ngankho-slot-top">
            <span className="ngankho-slot-badge">贰 · ĐIỀN SẢN ({finRule.landAcres} MẪU)</span>
            <span className="ngankho-slot-subbadge">HOA LỢI</span>
          </div>
          <div className="ngankho-slot-main">
            <strong className="ngankho-slot-val ngankho-slot-val--land">
              +{finRule.weeklyLandYield.toLocaleString()} Lượng
            </strong>
            <span className="ngankho-slot-desc">
              Mãn kỳ tự ban hoa lợi · Cứ quy không tự lập chu kỳ kế
            </span>
          </div>
          <div
            className="ngankho-slot-countdown-bar"
            title="Khi đếm ngược về 00:00:00 sẽ tự động cấp tiền rồi tiếp tục đếm ngược kỳ kế tiếp"
          >
            <span className="ngankho-countdown-icon">◷</span>
            <span className="ngankho-countdown-label">Tự sinh hoa lợi sau:</span>
            <strong className="ngankho-countdown-val">{formatHanVietCountdown(landSecondsLeft)}</strong>
          </div>
        </div>

        {/* MỤC 3: QUỐC KHỐ TÔ THUẾ (BAO GỒM CẢ HOÀNG ĐẾ: 5.000 LƯỢNG/THÁNG) */}
        <div className="ngankho-vault-slot ngankho-vault-slot--tax">
          <div className="ngankho-slot-top">
            <span className="ngankho-slot-badge">叁 · QUỐC KHỐ TÔ THUẾ</span>
            {isTaxBoardVisible ? (
              <span className="ngankho-tax-status-pill ngankho-tax-status-pill--due">
                ✦ TỚI KỲ THU THUẾ
              </span>
            ) : isTaxAlreadyPaidThisMonth ? (
              <span className="ngankho-tax-status-pill ngankho-tax-status-pill--empty">
                ✓ ĐÃ HOÀN TẤT
              </span>
            ) : (
              <span className="ngankho-tax-status-pill ngankho-tax-status-pill--empty">
                CHƯA MỞ SỔ
              </span>
            )}
          </div>
          {isTaxBoardVisible ? (
            <>
              <div className="ngankho-slot-main">
                <strong className="ngankho-slot-val ngankho-slot-val--tax">
                  {currentDueTax.toLocaleString()} Lượng
                </strong>
                <span className="ngankho-slot-desc">
                  Mở trong 2 tuần (ngày 01–{String(taxOpenDays).padStart(2, '0')}) · Hệ số x{taxMultiplier}
                </span>
              </div>
              <div className="ngankho-slot-countdown-bar ngankho-slot-countdown-bar--due">
                <span className="ngankho-countdown-icon">◷</span>
                <span className="ngankho-countdown-label">Hạn nộp (2 tuần) còn:</span>
                <strong className="ngankho-countdown-val">
                  {formatHanVietCountdown(isInTaxOpenWindow ? taxOpenSecondsLeft : monthSecondsLeft)}
                </strong>
              </div>
            </>
          ) : isTaxAlreadyPaidThisMonth ? (
            <>
              <div className="ngankho-slot-main">
                <strong className="ngankho-slot-val ngankho-slot-val--empty">—</strong>
                <span className="ngankho-slot-desc">
                  Đã nộp xong kỳ này ({(taxRecord.paidAmount || currentDueTax).toLocaleString()} lượng) · Khóa đến hạn kỳ sau
                </span>
              </div>
              <div className="ngankho-slot-countdown-bar">
                <span className="ngankho-countdown-icon">◷</span>
                <span className="ngankho-countdown-label">Mở sổ kỳ sau:</span>
                <strong className="ngankho-countdown-val">{formatHanVietCountdown(monthSecondsLeft)}</strong>
              </div>
            </>
          ) : (
            <>
              <div className="ngankho-slot-main">
                <strong className="ngankho-slot-val ngankho-slot-val--empty">—</strong>
                <span className="ngankho-slot-desc">
                  Mở 2 tuần đầu mỗi tháng (ngày 01–{String(taxOpenDays).padStart(2, '0')}) · Hiện đã đóng sổ
                </span>
              </div>
              <div className="ngankho-slot-countdown-bar">
                <span className="ngankho-countdown-icon">◷</span>
                <span className="ngankho-countdown-label">Mở sổ đầu tháng:</span>
                <strong className="ngankho-countdown-val">{formatHanVietCountdown(monthSecondsLeft)}</strong>
              </div>
            </>
          )}
        </div>

        {/* MỤC 4 (HOÀNG ĐẾ): QUỸ THUẾ DÂN TRIỀU ĐÌNH */}
        {isEmperor && (
          <div className="ngankho-vault-slot ngankho-vault-slot--tax" style={{ borderColor: '#ffe6a3' }}>
            <div className="ngankho-slot-top">
              <span className="ngankho-slot-badge" style={{ color: '#ffe6a3' }}>肆 · QUỸ THUẾ DÂN TRIỀU ĐÌNH</span>
              <span className="ngankho-tax-status-pill ngankho-tax-status-pill--due" style={{ background: '#784428', color: '#ffe6a3', borderColor: '#ffd9aa' }}>
                ✦ ĐẶC QUYỀN VUA
              </span>
            </div>
            <div className="ngankho-slot-main">
              <strong className="ngankho-slot-val ngankho-slot-val--tax" style={{ color: '#ffe6a3' }}>
                {taxVaultBalance.toLocaleString()} Lượng
              </strong>
              <span className="ngankho-slot-desc">
                Thuế dân tích lũy toàn cõi · Mở mục &quot;Quỹ Thuế Dân&quot; để làm đơn rút
              </span>
            </div>
            <div className="ngankho-slot-countdown-bar">
              <span className="ngankho-countdown-icon">✦</span>
              <span className="ngankho-countdown-label">Kho chung:</span>
              <strong className="ngankho-countdown-val">Chờ tấu trình Hoàng Đế</strong>
            </div>
          </div>
        )}

        {/* MỤC TƯ KHỐ THẾ GIA (HIỂN THỊ KHI THÀNH VIÊN THUỘC GIA TỘC) */}
        {clanTreasury?.hasClan && clanTreasury.clan && (() => {
          const headMember = (clanTreasury.members || []).find((m) => m.is_clan_head)
          const headLabel =
            clanTreasury.clan.head_display_name ||
            clanTreasury.clan.head_username ||
            headMember?.display_name ||
            headMember?.username ||
            'Chưa chỉ định'
          return (
            <div className="ngankho-vault-slot ngankho-vault-slot--clan">
              <div className="ngankho-slot-top">
                <span className="ngankho-slot-badge">
                  族 · TƯ KHỐ {clanTreasury.clan.name.toUpperCase()}
                </span>
                <span
                  className={`ngankho-tax-status-pill ${
                    clanTreasury.canWithdraw ? 'ngankho-tax-status-pill--paid' : 'ngankho-tax-status-pill--empty'
                  }`}
                >
                  {clanTreasury.canWithdraw ? '✦ GIA CHỦ' : 'THÀNH VIÊN'}
                </span>
              </div>
              <div className="ngankho-slot-main">
                <strong className="ngankho-slot-val ngankho-slot-val--clan">
                  {(Number(clanTreasury.clan.treasury_balance) || 0).toLocaleString()} Lượng
                </strong>
                <span className="ngankho-slot-desc">
                  {clanTreasury.clan.is_royal ? 'Hoàng Tộc · ' : ''}
                  Gia chủ: {headLabel}
                </span>
              </div>
              <div className="ngankho-slot-countdown-bar">
                <span className="ngankho-countdown-icon">族</span>
                <span className="ngankho-countdown-label">Thao tác:</span>
                <strong className="ngankho-countdown-val">Chọn mục Tư Khố</strong>
              </div>
            </div>
          )
        })()}
      </div>

      {landFeedback && (
        <div
          className={`ngankho-alert ${landFeedback.type === 'success' ? 'ngankho-alert--success' : 'ngankho-alert--error'}`}
          style={{ marginBottom: '18px' }}
        >
          {landFeedback.text}
        </div>
      )}

      {/* =========================================================
          TAB 01: CHUYỂN TIỀN GIỮA CÁC TÀI KHOẢN & ĐỔI KIM - NGÂN
          ========================================================= */}
      {activeTab === 'transfer' && (
        <div className="ngankho-action-panel">
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--tl" />
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--tr" />
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--bl" />
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--br" />

          <div className="ngankho-panel-desc">
            <span className="ngankho-section-kicker">✦ MỤC 01 · GIAO HOÁN NGÂN LƯỢNG</span>
            <h3 className="ngankho-rules-heading">Chuyển Tiền Giữa Các Tài Khoản</h3>
            <p>
              Chuyển lượng trực tiếp giữa các tài khoản có danh tịch trong kinh thành. Mọi giao dịch chuyển khoản đều được ghi vào Bảng Kê Khai Lịch Sử Ngân Khố.
            </p>
          </div>

          <form className="ngankho-form" onSubmit={handleTransferCurrency}>
            <div className="ngankho-form-grid">
              <label className="ngankho-field">
                <span className="ngankho-field-label">Tài Khoản / Danh Xưng Người Muốn Chuyển Đến *</span>
                <select
                  className="ngankho-select"
                  value={recipientUsername}
                  onChange={(e) => setRecipientUsername(e.target.value)}
                  required
                >
                  <option value="">
                    -- Chọn người nhận ({availableRecipients.length} tài khoản có thể chuyển đến) --
                  </option>
                  {availableRecipients.map((target) => {
                    const effR = isEmperorUser(target) ? 'hoang-de' : target.role
                    const rule =
                      activeRoleRules[effR] || activeRoleRules['nguoi-dan'] || ROLE_FINANCIAL_RULES['nguoi-dan']
                    const nameStr = target.display_name
                      ? `${target.display_name} (@${target.username})`
                      : target.username
                    return (
                      <option key={target.id || target.username} value={target.username}>
                        {nameStr} · [{rule.title || target.rank_title || 'Thần Dân'}]
                      </option>
                    )
                  })}
                </select>
              </label>

              <label className="ngankho-field">
                <span className="ngankho-field-label">Loại Tiền Tệ Chuyển Khoản</span>
                <input
                  type="text"
                  className="ngankho-input"
                  value={`Ngân Lượng (Lượng bạc) · Hiện có: ${silverBalance.toLocaleString()} lượng`}
                  readOnly
                  disabled
                />
              </label>

              <label className="ngankho-field">
                <span className="ngankho-field-label">Số Lượng Chuyển Giao *</span>
                <input
                  type="number"
                  min="1"
                  className="ngankho-input"
                  placeholder="Nhập số lượng..."
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                  required
                />
              </label>

              <label className="ngankho-field">
                <span className="ngankho-field-label">Ghi Chú Chuyển Khoản / Lời Nhắn</span>
                <input
                  type="text"
                  className="ngankho-input"
                  placeholder="Ví dụ: Chuyển lượng thưởng yến tiệc, tặng lễ vật..."
                  value={transferNote}
                  onChange={(e) => setTransferNote(e.target.value)}
                />
              </label>
            </div>

            {transferFeedback && (
              <div className={`ngankho-alert ${transferFeedback.type === 'success' ? 'ngankho-alert--success' : 'ngankho-alert--error'}`}>
                {transferFeedback.text}
              </div>
            )}

            <div className="ngankho-form-btn-row">
              <button type="submit" className="ngankho-submit-btn" disabled={isProcessing}>
                {isProcessing ? 'Đang thực hiện chuyển tiền...' : '✦ Xác Nhận Chuyển Lượng'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================
          TAB 02: XU THUẾ ĐẦU THÁNG (LUỒNG THỐNG NHẤT CHO TẤT CẢ, BAO GỒM HOÀNG ĐẾ)
          ========================================================= */}
      {activeTab === 'tax' && (
        <div className="ngankho-action-panel">
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--tl" />
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--tr" />
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--bl" />
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--br" />

          {!isTaxBoardVisible ? (
            <div className="ngankho-tax-empty-slate">
              <span className="ngankho-section-kicker">✦ QUỐC KHỐ TÔ THUẾ · SỔ BỘ SƠ NGUYỆT</span>
              <h3 className="ngankho-tax-empty-title">— Sổ Tô Thuế Hiện Đang Để Trống —</h3>
              <p className="ngankho-tax-empty-desc">
                {isTaxAlreadyPaidThisMonth ? (
                  <>
                    Ngươi đã hoàn tất nộp tô thuế kỳ này ({(taxRecord.paidAmount || finRule.taxAmount).toLocaleString()} lượng). Sổ tô thuế đã được <strong>khóa niêm phong</strong> cho đến hạn kỳ sau.
                  </>
                ) : (
                  <>
                    Bảng tô thuế tự động khai mở trong <strong>2 tuần đầu mỗi tháng (ngày 01 – {String(taxOpenDays).padStart(2, '0')})</strong>. Khi ngoài hạn mở sổ hoặc đã nộp xong, toàn bộ thông tin trên sổ thuế được khóa và để trống thanh tịnh.
                  </>
                )}
              </p>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
                <div>
                  <span className="ngankho-section-kicker">
                    ✦ MỤC 02 · QUỐC PHÁP TÔ THUẾ SƠ NGUYỆT ({currentMonthKey})
                  </span>
                  <h3 className="ngankho-rules-heading" style={{ margin: 0 }}>
                    Kỳ Thu Tô Thuế · Mở Sổ 2 Tuần Đầu Tháng (01–{String(taxOpenDays).padStart(2, '0')})
                  </h3>
                </div>
              </div>

              <div className="ngankho-citizen-tax-view">
                <div className="ngankho-citizen-tax-status-box">
                  <div className="ngankho-tax-status-row">
                    <div>
                      <span className="ngankho-field-label">
                        Thân phận: <strong>{finRule.title}</strong> · Mở sổ từ ngày 01 đến hết ngày {String(taxOpenDays).padStart(2, '0')} hàng tháng
                      </span>
                      <h4 className="ngankho-tax-due-title">
                        Xu thuế phải nộp kỳ này:{' '}
                        <span className="ngankho-tax-highlight">
                          {currentDueTax.toLocaleString()} lượng
                        </span>{' '}
                        <span className="ngankho-overdue-badge" style={{ marginLeft: '6px' }}>
                          Hệ số x{taxMultiplier}
                        </span>
                      </h4>
                      <p className="ngankho-tax-dest-note">
                        Thuế gốc: <strong>{finRule.taxAmount.toLocaleString()} lượng/tháng</strong>.{' '}
                        {overdueCount === 0
                          ? 'Bạn đang trong hạn đóng thuế đầu tháng (Hệ số x1 bình thường).'
                          : `Kỳ trước chưa đóng thuế nên kỳ này tự động PHẠT NHÂN x${taxMultiplier}. Sau khi hoàn tất đóng phạt kỳ này, kỳ sau sẽ đóng thuế bình thường x1.`}
                      </p>
                    </div>

                    <div className="ngankho-tax-action-btns">
                      <button
                        type="button"
                        className="ngankho-submit-btn ngankho-submit-btn--tax"
                        onClick={handlePayTax}
                        disabled={isProcessing}
                      >
                        {isProcessing
                          ? 'Đang nộp xu thuế...'
                          : `✦ Nộp Xu Thuế Đầu Tháng (${currentDueTax.toLocaleString()} Lượng)`}
                      </button>
                    </div>
                  </div>

                  {taxFeedback && (
                    <div className={`ngankho-alert ${taxFeedback.type === 'success' ? 'ngankho-alert--success' : 'ngankho-alert--error'}`} style={{ marginTop: '14px' }}>
                      {taxFeedback.text}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* =========================================================
          TAB QUỸ THUẾ DÂN (CHỈ DÀNH CHO HOÀNG ĐẾ LÀM ĐƠN RÚT QUỸ THUẾ DÂN)
          ========================================================= */}
      {activeTab === 'tax-vault' && (
        <div className="ngankho-action-panel">
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--tl" />
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--tr" />
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--bl" />
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--br" />

          {!isEmperor ? (
            <div className="ngankho-tax-empty-slate">
              <span className="ngankho-section-kicker">✦ QUỸ THUẾ DÂN TRIỀU ĐÌNH</span>
              <h3 className="ngankho-tax-empty-title">— Khu Vực Dành Riêng Cho Hoàng Đế —</h3>
              <p className="ngankho-tax-empty-desc">
                Chỉ Thiên Tử (Hoàng Đế) mới có quyền xem và dâng đơn xin trích rút từ Quỹ Thuế Dân.
              </p>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
                <div>
                  <span className="ngankho-section-kicker">
                    ✦ ĐẶC QUYỀN THIÊN TỬ · THỐNG QUẢN QUỐC KHỐ
                  </span>
                  <h3 className="ngankho-rules-heading" style={{ margin: 0 }}>
                    Quỹ Thuế Dân Triều Đình &amp; Làm Đơn Trích Rút
                  </h3>
                </div>
              </div>

              <div className="ngankho-emperor-tax-view">
                <div className="ngankho-citizen-tax-status-box" style={{ borderColor: 'rgba(255, 217, 145, 0.7)' }}>
                  <div className="ngankho-tax-status-row" style={{ flexWrap: 'wrap', gap: '16px' }}>
                    <div style={{ flex: '1 1 300px' }}>
                      <span className="ngankho-field-label">Chế độ tài chính: <strong style={{ color: '#ffe6a3' }}>Thiên Tử · Quản Lý Quỹ Thuế Dân</strong></span>
                      <h4 className="ngankho-tax-due-title" style={{ marginTop: '6px' }}>
                        Số Dư Quỹ Thuế Dân Hiện Có:{' '}
                        <span className="ngankho-tax-highlight" style={{ fontSize: '26px' }}>
                          {taxVaultBalance.toLocaleString()} lượng
                        </span>
                      </h4>
                      <p className="ngankho-tax-dest-note" style={{ marginTop: '8px', lineHeight: '1.5' }}>
                        Toàn bộ số tiền thuế thực thu được Admin chuyển vào đây. Khi cần chi tiêu quốc gia, Bệ Hạ làm đơn tấu trình bên dưới, hệ thống sẽ <strong>tự động trừ ngay</strong> vào Quỹ Thuế Dân. Sau khi Đài Quản Trị phê duyệt, ngân lượng sẽ chuyển thẳng vào tài khoản của Bệ Hạ. (Lưu ý: Hoàng Đế vẫn nhận nguyệt bổng 20.000 lượng và đóng tô thuế 5.000 lượng tại mục Xu Thuế Đầu Tháng).
                      </p>
                    </div>

                    <div className="ngankho-tax-action-btns">
                      <div className="ngankho-paid-badge" style={{ background: '#784428', color: '#ffe6a3', borderColor: '#ffd9aa' }}>
                        ✓ ĐẶC QUYỀN TRÍCH RÚT THUẾ DÂN
                      </div>
                    </div>
                  </div>

                  {vaultWithdrawNotice && (
                    <div className={`ngankho-alert ${vaultWithdrawNotice.type === 'success' ? 'ngankho-alert--success' : 'ngankho-alert--error'}`} style={{ marginTop: '14px' }}>
                      {vaultWithdrawNotice.text}
                    </div>
                  )}

                  <form onSubmit={handleSubmitVaultWithdraw} style={{ marginTop: '20px', borderTop: '1px dashed rgba(255, 215, 140, 0.35)', paddingTop: '16px' }}>
                    <h4 style={{ margin: '0 0 12px', fontFamily: "'Noto Serif', serif", color: '#ffe6a3', fontSize: '15px' }}>
                      ✦ Dâng Tấu Trình Xin Trích Rút Thuế Dân
                    </h4>
                    <div className="ngankho-form-grid">
                      <label className="ngankho-field">
                        <span className="ngankho-field-label">Số Lượng Muốn Rút (Lượng bạc) *</span>
                        <input
                          type="number"
                          min="1"
                          max={taxVaultBalance}
                          className="ngankho-input"
                          placeholder={`Tối đa: ${taxVaultBalance.toLocaleString()} lượng...`}
                          value={vaultWithdrawAmount}
                          onChange={(e) => setVaultWithdrawAmount(e.target.value)}
                          required
                          disabled={vaultWithdrawSubmitting}
                        />
                      </label>

                      <label className="ngankho-field">
                        <span className="ngankho-field-label">Trình Bày Lý Do Rút Tiền *</span>
                        <input
                          type="text"
                          className="ngankho-input"
                          placeholder="Ghi rõ lý do chi tiêu quốc sự, ban thưởng quân sĩ..."
                          value={vaultWithdrawReason}
                          onChange={(e) => setVaultWithdrawReason(e.target.value)}
                          required
                          disabled={vaultWithdrawSubmitting}
                        />
                      </label>
                    </div>

                    <div className="ngankho-form-btn-row" style={{ marginTop: '14px' }}>
                      <button
                        type="submit"
                        className="ngankho-submit-btn"
                        disabled={vaultWithdrawSubmitting || !vaultWithdrawAmount || !vaultWithdrawReason.trim()}
                      >
                        {vaultWithdrawSubmitting
                          ? 'Đang dâng đơn & tự động khấu trừ...'
                          : `✦ Dâng Đơn Trích Rút (-${(parseInt(vaultWithdrawAmount, 10) || 0).toLocaleString()} lượng)`}
                      </button>
                    </div>
                  </form>

                  {emperorPetitions.length > 0 && (
                    <div style={{ marginTop: '22px', borderTop: '1px dashed rgba(255, 215, 140, 0.35)', paddingTop: '16px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                        <span style={{ fontFamily: "'Noto Serif', serif", color: '#ffe6a3', fontWeight: '700', fontSize: '13.5px' }}>
                          ✦ Sổ Bộ Đơn Tấu Trình Của Bệ Hạ ({emperorPetitions.length} đơn)
                        </span>
                      </div>
                      <div className="ngankho-table-wrap">
                        <table className="ngankho-table">
                          <thead>
                            <tr>
                              <th>Thời Gian</th>
                              <th>Số Tiền Xin Rút</th>
                              <th>Lý Do Trình Bày</th>
                              <th style={{ textAlign: 'right' }}>Trạng Thái Phê Chuẩn</th>
                            </tr>
                          </thead>
                          <tbody>
                            {emperorPetitions.map((pet) => {
                              let amt = 0
                              let reason = pet.summary || ''
                              try {
                                const parsed = JSON.parse(pet.content)
                                if (parsed.amount) amt = parsed.amount
                                if (parsed.reason) reason = parsed.reason
                              } catch {
                                const m = pet.title.match(/(\d+[\d.,]*)/)
                                if (m) amt = parseInt(m[1].replace(/[.,]/g, ''), 10)
                              }
                              return (
                                <tr key={pet.id}>
                                  <td style={{ fontSize: '12.5px', color: '#fce2c4' }}>
                                    {pet.created_at ? new Date(pet.created_at).toLocaleString('vi-VN') : '--'}
                                  </td>
                                  <td>
                                    <strong style={{ color: '#ffe6a3', fontSize: '14.5px' }}>
                                      +{amt.toLocaleString()} lượng
                                    </strong>
                                  </td>
                                  <td style={{ maxWidth: '280px', lineHeight: '1.45', fontSize: '13px' }}>
                                    “{reason || 'Không ghi lý do'}”
                                  </td>
                                  <td style={{ textAlign: 'right' }}>
                                    {pet.status === 'pending' && (
                                      <span className="treasury-petition-badge treasury-petition-badge--pending">
                                        ⏳ Chờ Phê Chuẩn (Đã trừ quỹ)
                                      </span>
                                    )}
                                    {pet.status === 'approved' && (
                                      <span className="treasury-petition-badge treasury-petition-badge--approved">
                                        ✓ Đã Phê Chuẩn (Tiền đã vào tài khoản)
                                      </span>
                                    )}
                                    {pet.status === 'rejected' && (
                                      <span className="treasury-petition-badge treasury-petition-badge--rejected">
                                        ✕ Đã Bị Bác Bỏ (Đã hoàn lại quỹ)
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* =========================================================
          TAB TƯ KHỐ THẾ GIA (CHỈ HIỂN THỊ CHO THÀNH VIÊN ĐÚNG GIA TỘC)
          ========================================================= */}
      {activeTab === 'clan-treasury' && (
        <div className="ngankho-action-panel">
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--tl" />
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--tr" />
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--bl" />
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--br" />

          {loadingClanTreasury ? (
            <div className="ngankho-tax-empty-slate">
              <p className="ngankho-tax-empty-desc">Đang mở sổ Tư Khố thế gia...</p>
            </div>
          ) : !clanTreasury?.hasClan || !clanTreasury.clan ? (
            <div className="ngankho-tax-empty-slate">
              <span className="ngankho-section-kicker">✦ TƯ KHỐ THẾ GIA</span>
              <h3 className="ngankho-tax-empty-title">— Chưa Thuộc Thế Gia Nào —</h3>
              <p className="ngankho-tax-empty-desc">
                Tài khoản của bạn hiện không thuộc thế gia nào, nên không thể xem hoặc thao tác Tư khố của các gia tộc.
              </p>
            </div>
          ) : (
            <>
              <div className="ngankho-clan-header-box">
                <div>
                  <span className="ngankho-section-kicker">
                    {clanTreasury.clan.is_royal ? '✦ TƯ KHỐ HOÀNG TỘC' : '✦ TƯ KHỐ THẾ GIA'}
                  </span>
                  <h3 className="ngankho-rules-heading" style={{ margin: '4px 0 6px' }}>
                    Tư Khố {clanTreasury.clan.name}
                  </h3>
                  <p className="ngankho-tax-dest-note" style={{ margin: 0 }}>
                    Gia chủ đương nhiệm:{' '}
                    <strong style={{ color: '#ffe6a3' }}>
                      {(() => {
                        const hm = (clanTreasury.members || []).find((m) => m.is_clan_head)
                        const hName = clanTreasury.clan.head_display_name || hm?.display_name
                        const hUser = clanTreasury.clan.head_username || hm?.username
                        if (hName && hUser && hName !== hUser) return `${hName} (@${hUser})`
                        return hName || hUser || 'Chưa chỉ định'
                      })()}
                    </strong>{' '}
                    · Thành viên trong gia: <strong>{clanTreasury.members?.length || 0}</strong> · Quyền của bạn:{' '}
                    <strong style={{ color: clanTreasury.canWithdraw ? '#9fe5b0' : '#fce2c4' }}>
                      {clanTreasury.canWithdraw ? 'Gia Chủ (Được nộp & rút chi)' : 'Thành Viên (Chỉ được nộp vào)'}
                    </strong>
                  </p>
                </div>
                <div className="ngankho-clan-balance-pill">
                  <span>Số dư Tư Khố</span>
                  <strong>{(Number(clanTreasury.clan.treasury_balance) || 0).toLocaleString()} Lượng</strong>
                </div>
              </div>

              {clanFeedback && (
                <div
                  className={`ngankho-alert ${clanFeedback.type === 'success' ? 'ngankho-alert--success' : 'ngankho-alert--error'}`}
                  style={{ marginBottom: '16px' }}
                >
                  {clanFeedback.text}
                </div>
              )}

              <div className="ngankho-clan-forms-grid">
                {/* KHỐI NỘP TIỀN VÀO TƯ KHỐ (MỌI THÀNH VIÊN ĐÚNG GIA) */}
                <form className="ngankho-clan-subcard" onSubmit={handleClanDeposit}>
                  <h4 className="ngankho-clan-subcard-title">✦ Nộp Ngân Lượng Vào Tư Khố</h4>
                  <p className="ngankho-clan-subcard-desc">
                    Mọi thành viên của {clanTreasury.clan.name} đều có thể trích từ ngân lượng cá nhân ({silverBalance.toLocaleString()} lượng) để góp vào Tư khố gia tộc.
                  </p>

                  <label className="ngankho-field">
                    <span className="ngankho-field-label">Số Lượng Nộp Vào *</span>
                    <input
                      type="number"
                      min="1"
                      max={silverBalance}
                      className="ngankho-input"
                      placeholder="Nhập số lượng..."
                      value={clanDepositAmount}
                      onChange={(e) => setClanDepositAmount(e.target.value)}
                      required
                    />
                  </label>

                  <label className="ngankho-field" style={{ marginTop: '10px' }}>
                    <span className="ngankho-field-label">Ghi Chú Đóng Góp</span>
                    <input
                      type="text"
                      className="ngankho-input"
                      placeholder="Ví dụ: Góp quỹ gia tộc tháng này..."
                      value={clanDepositNote}
                      onChange={(e) => setClanDepositNote(e.target.value)}
                    />
                  </label>

                  <div className="ngankho-form-btn-row" style={{ marginTop: '14px' }}>
                    <button type="submit" className="ngankho-submit-btn" disabled={isProcessing}>
                      {isProcessing ? 'Đang xử lý...' : `✦ Nộp Vào Tư Khố ${clanTreasury.clan.name}`}
                    </button>
                  </div>
                </form>

                {/* KHỐI RÚT / CHI TIÊU TỪ TƯ KHỐ (CHỈ GIA CHỦ) */}
                <div className="ngankho-clan-subcard">
                  <h4 className="ngankho-clan-subcard-title">✦ Chi Tiêu Từ Tư Khố (Quyền Gia Chủ)</h4>
                  {!clanTreasury.canWithdraw ? (
                    <div className="ngankho-clan-locked-note">
                      <strong>Quyền hạn bị giới hạn:</strong> Chỉ <strong>Gia Chủ</strong> của {clanTreasury.clan.name} mới được rút tiền khỏi Tư khố (để trả gia nô trong gia đình hoặc cấp cho con cái thế gia). Thành viên khác chỉ được nộp vào.
                    </div>
                  ) : (
                    <form onSubmit={handleClanWithdraw}>
                      <p className="ngankho-clan-subcard-desc">
                        Tiền Tư khố chỉ được chi cho hai mục đích: trả gia nô trong gia đình hoặc cấp cho con cái thế gia thuộc đúng {clanTreasury.clan.name}.
                      </p>

                      <label className="ngankho-field">
                        <span className="ngankho-field-label">Loại Chi Tiêu *</span>
                        <select
                          className="ngankho-select"
                          value={clanWithdrawPurpose}
                          onChange={(e) => setClanWithdrawPurpose(e.target.value)}
                          required
                        >
                          {(clanTreasury.spendPurposes || []).map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="ngankho-field" style={{ marginTop: '10px' }}>
                        <span className="ngankho-field-label">Đối Tượng Nhận (Thuộc {clanTreasury.clan.name}) *</span>
                        <select
                          className="ngankho-select"
                          value={clanWithdrawTargetId}
                          onChange={(e) => setClanWithdrawTargetId(e.target.value)}
                          required
                        >
                          <option value="">-- Chọn thành viên nhận trong gia tộc --</option>
                          {(clanTreasury.members || [])
                            .filter((m) => m.id !== loggedInUser.profile?.id)
                            .map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.display_name || m.username} (@{m.username}) · [{(activeRoleRules[m.role]?.title || m.role)}]
                              </option>
                            ))}
                        </select>
                      </label>

                      <label className="ngankho-field" style={{ marginTop: '10px' }}>
                        <span className="ngankho-field-label">Số Lượng Chi (Tối đa: {(clanTreasury.clan.treasury_balance || 0).toLocaleString()}) *</span>
                        <input
                          type="number"
                          min="1"
                          max={clanTreasury.clan.treasury_balance || 0}
                          className="ngankho-input"
                          placeholder="Nhập số lượng rút..."
                          value={clanWithdrawAmount}
                          onChange={(e) => setClanWithdrawAmount(e.target.value)}
                          required
                        />
                      </label>

                      <label className="ngankho-field" style={{ marginTop: '10px' }}>
                        <span className="ngankho-field-label">Ghi Chú Khoản Chi</span>
                        <input
                          type="text"
                          className="ngankho-input"
                          placeholder="Ví dụ: Phát tiền tiêu vặt tháng cho đích tử / Trả công gia nô..."
                          value={clanWithdrawNote}
                          onChange={(e) => setClanWithdrawNote(e.target.value)}
                        />
                      </label>

                      <div className="ngankho-form-btn-row" style={{ marginTop: '14px' }}>
                        <button
                          type="submit"
                          className="ngankho-submit-btn ngankho-submit-btn--tax"
                          disabled={isProcessing || (clanTreasury.members || []).filter((m) => m.id !== loggedInUser.profile?.id).length === 0}
                        >
                          {isProcessing ? 'Đang giải ngân...' : '✦ Xác Nhận Chi Từ Tư Khố'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>

              {/* LỊCH SỬ GIAO DỊCH TƯ KHỐ RIÊNG CỦA GIA TỘC */}
              <div className="ngankho-overdue-list-card" style={{ marginTop: '22px' }}>
                <div className="ngankho-overdue-head">
                  <span className="ngankho-overdue-title" style={{ color: '#fce2c4' }}>
                    ✦ Lịch Sử Giao Dịch Tư Khố {clanTreasury.clan.name} ({clanTreasury.logs?.length || 0})
                  </span>
                  <span className="ngankho-overdue-badge" style={{ borderColor: '#fce2c4', color: '#fce2c4' }}>
                    SỔ RIÊNG GIA TỘC
                  </span>
                </div>

                <div className="ngankho-overdue-table-wrap">
                  <table className="ngankho-overdue-table">
                    <thead>
                      <tr>
                        <th>Thời Gian</th>
                        <th>Người Thực Hiện</th>
                        <th>Loại Giao Dịch &amp; Mục Đích</th>
                        <th>Ghi Chú</th>
                        <th style={{ textAlign: 'right' }}>Số Tiền</th>
                        <th style={{ textAlign: 'right' }}>Số Dư Sau GD</th>
                      </tr>
                    </thead>
                    <tbody>
                      {!clanTreasury.logs || clanTreasury.logs.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', padding: '18px' }}>
                            Tư khố {clanTreasury.clan.name} chưa có giao dịch nào.
                          </td>
                        </tr>
                      ) : (
                        clanTreasury.logs.map((log) => {
                          const isDeposit = log.action_type === 'deposit'
                          const purposeLabel =
                            log.spend_purpose === 'tra_gia_no'
                              ? 'Trả gia nô trong gia đình'
                              : log.spend_purpose === 'cap_con_cai'
                              ? 'Cấp cho con cái thế gia'
                              : 'Nộp quỹ gia tộc'
                          return (
                            <tr key={log.id}>
                              <td style={{ whiteSpace: 'nowrap', fontSize: '12px', color: '#e5b2b8' }}>
                                {log.created_at ? new Date(log.created_at).toLocaleString('vi-VN') : '--'}
                              </td>
                              <td>
                                <strong>{log.actor_display_name || log.actor_username}</strong>
                                <div style={{ fontSize: '11.5px', color: '#cfa09a' }}>@{log.actor_username}</div>
                              </td>
                              <td>
                                <span className={`treasury-petition-badge ${isDeposit ? 'treasury-petition-badge--approved' : 'treasury-petition-badge--pending'}`}>
                                  {isDeposit ? '+ Nộp vào Tư Khố' : `− Chi: ${purposeLabel}`}
                                </span>
                                {!isDeposit && log.target_username && (
                                  <div style={{ fontSize: '12px', color: '#ffe6a3', marginTop: '4px' }}>
                                    Người nhận: {log.target_display_name || log.target_username} (@{log.target_username})
                                  </div>
                                )}
                              </td>
                              <td style={{ lineHeight: 1.45 }}>{log.note || '—'}</td>
                              <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                                <strong style={{ color: isDeposit ? '#9fe5b0' : '#ffb8c0' }}>
                                  {isDeposit ? `+${log.amount.toLocaleString()}` : `-${log.amount.toLocaleString()}`} lượng
                                </strong>
                              </td>
                              <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                                <strong>{log.balance_after.toLocaleString()} lượng</strong>
                              </td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* =========================================================
          TAB 04: LỊCH SỬ HOẠT ĐỘNG NGÂN KHỐ & XẾP LƯỢT 4 PHÚ HỘ (BẢNG PHONG THẦN I · PHÚ GIẢ ĐỊCH QUỐC)
          ========================================================= */}
      {activeTab === 'history' && (
        <div className="ngankho-action-panel">
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--tl" />
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--tr" />
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--bl" />
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--br" />

          {/* KHỐI XẾP LƯỢT 4 NGƯỜI CÓ SỐ TIỀN NHIỀU NHẤT -> HIỆN LÊN BẢNG PHONG THẦN I */}
          <div className="ngankho-panel-desc">
            <span className="ngankho-section-kicker">✦ BẢNG PHONG THẦN I · NHÃ PHONG ĐÀI</span>
            <h3 className="ngankho-rules-heading">Phú Giả Địch Quốc · Xếp Lượt 4 Người Có Số Tiền Nhiều Nhất</h3>
            <p>
              4 tài khoản có số lượng ngân lượng cao nhất trong Quốc Khố được tự động xếp hạng và vinh danh trực tiếp lên <strong>Bảng Phong Thần I · Mục Phú Giả Địch Quốc</strong>.
            </p>
          </div>

          <div className="ngankho-top4-wealth-grid">
            {topFourRichest.map((u, idx) => {
              const titles = ['ĐỆ NHẤT CỰ PHÚ', 'ĐỆ NHỊ CỰ PHÚ', 'ĐỆ TAM CỰ PHÚ', 'ĐỆ TỨ CỰ PHÚ']
              const effR = isEmperorUser(u) ? 'hoang-de' : u.role
              const rRule =
                activeRoleRules[effR] || activeRoleRules['nguoi-dan'] || ROLE_FINANCIAL_RULES['nguoi-dan']
              return (
                <div key={u.id || idx} className="ngankho-top4-card">
                  <AncientCornerFiligree className="ngankho-corner ngankho-corner--tl" />
                  <AncientCornerFiligree className="ngankho-corner ngankho-corner--tr" />
                  <AncientCornerFiligree className="ngankho-corner ngankho-corner--bl" />
                  <AncientCornerFiligree className="ngankho-corner ngankho-corner--br" />

                  <span className="ngankho-top4-rank">{titles[idx]}</span>
                  <h4 className="ngankho-top4-name">{u.display_name || u.username}</h4>
                  <span className="ngankho-top4-role">@{u.username} · {rRule.title}</span>
                  <div className="ngankho-top4-balance">
                    <strong>{(Number(u.silver_balance) || 0).toLocaleString()} lượng bạc</strong>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="ngankho-scroll-divider" style={{ margin: '26px 0 20px' }} aria-hidden="true">
            <span className="ngankho-divider-diamond" />
            <span className="ngankho-divider-line" />
            <span className="ngankho-divider-diamond" />
          </div>

          {/* BẢNG KÊ KHAI LỊCH SỬ CHUYỂN & GỬI TIỀN */}
          {(() => {
            const visibleTransferLogs = treasuryHistoryLogs.filter(isPublicTransferLog)
            return (
          <div className="ngankho-overdue-list-card" style={{ marginTop: 0 }}>
            <div className="ngankho-overdue-head">
              <span className="ngankho-overdue-title" style={{ color: '#fce2c4' }}>
                ✦ Bảng Kê Khai Lịch Sử Chuyển &amp; Gửi Tiền ({visibleTransferLogs.length})
              </span>
              <span className="ngankho-overdue-badge" style={{ borderColor: '#fce2c4', color: '#fce2c4' }}>
                CHÂU BẢN HỘ BỘ
              </span>
            </div>

            <div className="ngankho-overdue-table-wrap">
              <table className="ngankho-overdue-table">
                <thead>
                  <tr>
                    <th>Thời Gian</th>
                    <th>Thành Viên</th>
                    <th>Thân Phận</th>
                    <th>Chi Tiết Chuyển / Gửi Tiền</th>
                    <th style={{ textAlign: 'right' }}>Biến Động</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingHistory ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '18px' }}>
                        Đang khai mở sổ bộ lịch sử chuyển tiền...
                      </td>
                    </tr>
                  ) : visibleTransferLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '18px' }}>
                        Chưa có giao dịch chuyển / gửi tiền nào được ghi nhận.
                      </td>
                    </tr>
                  ) : (
                    visibleTransferLogs.map((log) => {
                      const { cleanText } = parseLogBagPayload(log.action_detail)
                      const dateStr = log.created_at
                        ? new Date(log.created_at).toLocaleString('vi-VN')
                        : 'Vừa xong'
                      const cleanUname = String(log.username || '').replace(/^@+/, '')
                      return (
                        <tr key={log.id}>
                          <td style={{ whiteSpace: 'nowrap', fontSize: '12px', color: '#e5b2b8' }}>{dateStr}</td>
                          <td>
                            <strong>{log.display_name || cleanUname}</strong>
                            <div style={{ fontSize: '11.5px', color: '#cfa09a' }}>@{cleanUname}</div>
                          </td>
                          <td><span className="ngankho-overdue-role">{log.role_title || log.role_id}</span></td>
                          <td style={{ lineHeight: 1.5 }}>{cleanText}</td>
                          <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <span className="ngankho-overdue-amount">{log.amount_change || '—'}</span>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
            )
          })()}

          {/* SỔ BỘ GIAO DỊCH QUỐC KHỐ CHÍNH THỨC (TREASURY_LOGS) */}
          <div className="ngankho-overdue-list-card" style={{ marginTop: '20px' }}>
            <div className="ngankho-overdue-head">
              <span className="ngankho-overdue-title" style={{ color: '#ffe6a3' }}>
                ✦ Sổ Giao Dịch Quốc Khố Chính Thức Của Bạn ({officialTreasuryLogs.length})
              </span>
              <span className="ngankho-overdue-badge" style={{ borderColor: '#ffe6a3', color: '#ffe6a3' }}>
                TREASURY LEDGER
              </span>
            </div>

            <div className="ngankho-overdue-table-wrap">
              <table className="ngankho-overdue-table">
                <thead>
                  <tr>
                    <th>Thời Gian</th>
                    <th>Loại Giao Dịch</th>
                    <th>Ghi Chú</th>
                    <th style={{ textAlign: 'right' }}>Biến Động</th>
                    <th style={{ textAlign: 'right' }}>Số Dư Sau GD</th>
                  </tr>
                </thead>
                <tbody>
                  {officialTreasuryLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '16px' }}>
                        Chưa có giao dịch Quốc Khố chính thức nào cho tài khoản này.
                      </td>
                    </tr>
                  ) : (
                    officialTreasuryLogs.map((tlog) => {
                      const amt = Number(tlog.amount) || 0
                      return (
                        <tr key={tlog.id}>
                          <td style={{ whiteSpace: 'nowrap', fontSize: '12px', color: '#e5b2b8' }}>
                            {tlog.created_at ? new Date(tlog.created_at).toLocaleString('vi-VN') : '--'}
                          </td>
                          <td>
                            <span className="ngankho-overdue-role">{formatTreasuryActionLabel(tlog.action_type)}</span>
                          </td>
                          <td style={{ lineHeight: 1.5 }}>{sanitizePublicTreasuryNote(tlog)}</td>
                          <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <strong style={{ color: amt >= 0 ? '#9fe5b0' : '#ffb8c0' }}>
                              {amt >= 0 ? `+${amt.toLocaleString()}` : amt.toLocaleString()} lượng
                            </strong>
                          </td>
                          <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                            {tlog.balance_after !== null && tlog.balance_after !== undefined
                              ? `${Number(tlog.balance_after).toLocaleString()} lượng`
                              : '—'}
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XEM LẠI GIẤY KHẾ ƯỚC THIẾT LUẬT */}
      {showReviewTerms && (
        <div className="ngankho-review-modal-backdrop" onClick={() => setShowReviewTerms(false)}>
          <div className="ngankho-review-modal-content" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="ngankho-review-close-btn"
              onClick={() => setShowReviewTerms(false)}
              aria-label="Đóng giấy khế ước"
            >
              ✕
            </button>
            <h2 className="ngankho-review-modal-title">✦ Giấy Khế Ước & Quy Chế Kinh Tế Quốc Khố</h2>
            <p className="ngankho-review-modal-sub">
              Bản khế ước triều đình đã điểm chỉ của thành viên <strong>{loggedInUser.profile?.display_name || loggedInUser.username}</strong> ({registryLabel})
            </p>
            <div className="ngankho-rules-scroll">
              <ul className="ngankho-rules-list">
                <li>
                  <strong>01 · ĐỊNH MỨC THÂN PHẬN & ĐIỀN SẢN:</strong> {finRule.desc}
                </li>
                <li>
                  <strong>02 · XU THUẾ ĐẦU THÁNG:</strong> Nộp vào đầu mỗi tháng. Trễ/thiếu tháng sau tự động nhân đôi (x2), trễ lần ba tự động nhân ba (x3).
                </li>
                <li>
                  <strong>03 · BẢNG PHÚ HỘ:</strong> 4 người có số tiền nhiều nhất sẽ hiện lên Bảng Phong Thần I (Phú Giả Địch Quốc).
                </li>
              </ul>
            </div>
            <div style={{ textAlign: 'center', marginTop: '18px' }}>
              <button
                type="button"
                className="ngankho-submit-btn"
                onClick={() => setShowReviewTerms(false)}
              >
                Đã Rõ Thiết Luật · Trở Lại Sảnh Ngân Khố
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  )
}
