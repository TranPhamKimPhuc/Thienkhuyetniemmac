import { useEffect, useState } from 'react'
import { supabaseFetch } from '../services/supabase'
import { recordUserActivity, USER_ACTIVITY_CATEGORIES } from '../services/userActivity'
import {
  fetchTaxVaultBalance,
  saveTaxVaultBalance,
  fetchEmperorPetitions,
  submitWithdrawalPetition,
} from '../services/taxVault'
import './NganKhoSection.css'

const CHO_DIEN_FEE_RATE = 0.3 // 30% phí chợ thường nộp vào Quốc Khố
const LAND_CYCLE_SECONDS = 7 * 24 * 3600 // Chu kỳ 7 ngày (1 tuần)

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

function getSecondsLeftInCurrentMonth(username) {
  const now = new Date()
  const nextMonthFirstDay = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0, 0)
  return Math.max(0, Math.floor((nextMonthFirstDay.getTime() - now.getTime()) / 1000))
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

/* =========================================================
   QUY CHẾ KINH TẾ - I. THÂN PHẬN VÀ THU NHẬP
   ========================================================= */
export const ROLE_FINANCIAL_RULES = {
  'hoang-de': {
    id: 'hoang-de',
    order: '00',
    title: 'Vua (Hoàng Đế)',
    initialSilver: 50000,
    monthlySalary: 0,
    monthlyIncomeText: 'Theo mức thuế dân nộp về',
    taxAmount: 0,
    taxNote: 'Thiên Tử Miễn Nạp Tô Thuế · Toàn quyền thống quản Quốc Khố',
    landAcres: 100,
    landLabel: '100 mẫu hoàng gia',
    weeklyLandYield: 1000,
    isEmperor: true,
    desc: 'Vua: Khởi tạo 50.000 lượng · Hoàn toàn không cần đóng tô thuế · Đất 100 mẫu hoàng gia (+1.000 lượng/tuần) · Thuế dân nộp về Quốc Khố.',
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
  const username = String(u.username || '').toLowerCase()
  const displayName = String(u.display_name || '').toLowerCase()
  const rank = String(u.rank_title || u.profile?.rank_title || '').toLowerCase()
  return (
    role === 'hoang-de' ||
    username === 'hoangde' ||
    username.includes('hoang-de') ||
    username.includes('admin') ||
    displayName.includes('hoàng đế') ||
    displayName === 'hoangde' ||
    rank.includes('thiên tử') ||
    rank.includes('hoàng đế') ||
    rank.includes('cửu ngũ')
  )
}

export default function NganKhoSection({
  loggedInUser,
  activeSubTab = 'transfer',
  onUpdateProfile,
  onBackHome,
  onGoToHoSo,
}) {
  const isRegistered = Boolean(loggedInUser && !loggedInUser.role?.isGuest && loggedInUser.username)
  const roleId = loggedInUser?.role?.id || loggedInUser?.profile?.role || 'nguoi-dan'
  const isEmperor = isEmperorUser(loggedInUser)

  const finRule = isEmperor
    ? ROLE_FINANCIAL_RULES['hoang-de']
    : ROLE_FINANCIAL_RULES[roleId] || ROLE_FINANCIAL_RULES['nguoi-dan']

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

  // Số dư tài khoản (Khởi tạo ngay theo số dư hồ sơ hoặc định mức thân phận)
  const [silverBalance, setSilverBalance] = useState(() => {
    const raw = Number(loggedInUser?.profile?.silver_balance)
    return raw > 0 ? raw : finRule.initialSilver
  })
  const [loadingBalance, setLoadingBalance] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  // Trạng thái thu hoạch Điền Sản tự động theo bộ đếm ngược (về 0 tự động cấp tiền rồi đếm ngược lần nhận kế)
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

  // Kỳ đầu tháng hiện tại (YYYY-MM) & Bộ đếm ngược thời gian còn lại của tháng này
  const nowDate = new Date()
  const currentMonthKey = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, '0')}`
  const isFirstDayOfMonth = nowDate.getDate() === 1
  const [monthSecondsLeft, setMonthSecondsLeft] = useState(() =>
    getSecondsLeftInCurrentMonth(loggedInUser?.username)
  )

  // Trạng thái Xu Thuế đầu tháng & Cơ chế tự x2 nếu kỳ trước chưa đóng (khi đã đóng phạt thì lần sau đóng bình thường x1)
  const [taxRecord, setTaxRecord] = useState(() => {
    try {
      const raw = localStorage.getItem(`hsqlq_tax_record_${loggedInUser?.username}`)
      if (!raw) {
        return {
          status: 'unpaid',
          paidAt: null,
          paidMonthKey: '',
          isOverdue: false,
          overdueCount: 0,
          recordedMonth: currentMonthKey,
        }
      }
      const parsed = JSON.parse(raw)
      // Nếu đã chuyển sang tháng / kỳ mới
      if (parsed.recordedMonth && parsed.recordedMonth !== currentMonthKey) {
        // Nếu kỳ trước CHƯA đóng thuế -> kỳ này tự x2 lên (overdueCount = 1)
        if (parsed.status !== 'paid' || parsed.paidMonthKey !== parsed.recordedMonth) {
          const updated = {
            status: 'unpaid',
            paidAt: null,
            paidMonthKey: '',
            isOverdue: true,
            overdueCount: 1,
            recordedMonth: currentMonthKey,
          }
          localStorage.setItem(`hsqlq_tax_record_${loggedInUser?.username}`, JSON.stringify(updated))
          return updated
        } else {
          // Nếu kỳ trước ĐÃ đóng (kể cả đã nộp phạt x2) -> kỳ này bình thường không x2 (overdueCount = 0)
          const updated = {
            status: 'unpaid',
            paidAt: null,
            paidMonthKey: '',
            isOverdue: false,
            overdueCount: 0,
            recordedMonth: currentMonthKey,
          }
          localStorage.setItem(`hsqlq_tax_record_${loggedInUser?.username}`, JSON.stringify(updated))
          return updated
        }
      }
      return parsed
    } catch {
      return {
        status: 'unpaid',
        paidAt: null,
        paidMonthKey: '',
        isOverdue: false,
        overdueCount: 0,
        recordedMonth: currentMonthKey,
      }
    }
  })

  // Đã hoàn tất nạp tô thuế của kỳ này (chỉ đóng được 1 lần duy nhất trong kỳ)
  const isTaxAlreadyPaidThisMonth =
    taxRecord.status === 'paid' && taxRecord.paidMonthKey === currentMonthKey

  // Sau khi hết thời gian đếm ngược (về 0) hoặc tới ngày mùng 1 đầu tháng mới tự động mở bảng đóng;
  // Chỉ đóng được 1 lần thì sẽ khóa đến hạn kỳ sau, không tự mở đóng tiền từ phía user.
  const isTaxTimeExpired = monthSecondsLeft <= 0 || isFirstDayOfMonth
  const isTaxBoardVisible =
    !isTaxAlreadyPaidThisMonth && (isTaxTimeExpired || taxRecord.isOverdue)
  const [taxFeedback, setTaxFeedback] = useState(null)
  const [totalTaxCollected, setTotalTaxCollected] = useState(0)
  const [emperorTreasuryPaid, setEmperorTreasuryPaid] = useState(false)
  const [overdueCitizens, setOverdueCitizens] = useState([])

  // Tính hệ số phạt thuế: Đúng hạn = x1 | Trễ/thiếu tháng sau = x2 | Trễ lần 3 = x3
  const overdueCount = Number(taxRecord.overdueCount) || 0
  const taxMultiplier = overdueCount >= 3 ? 3 : overdueCount >= 1 ? 2 : 1
  const currentDueTax = finRule.taxAmount * taxMultiplier

  // Điều hướng bằng thanh nhỏ bên trái (BottomNav subItems):
  // 'transfer' | 'market' | 'tax' | 'history'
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

  useEffect(() => {
    if (!isEmperor) return
    let active = true
    async function loadVaultData() {
      try {
        const bal = await fetchTaxVaultBalance()
        const pets = await fetchEmperorPetitions(loggedInUser?.username)
        if (active) {
          setTaxVaultBalance(bal)
          setEmperorPetitions(pets)
        }
      } catch (err) {
        console.warn('[NganKhoSection] Lỗi tải quỹ thuế dân:', err.message)
      }
    }
    loadVaultData()
    return () => {
      active = false
    }
  }, [isEmperor, loggedInUser])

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
      const res = await submitWithdrawalPetition({
        emperorUsername: loggedInUser?.username || 'Hoàng Đế',
        emperorDisplayName: loggedInUser?.profile?.display_name || loggedInUser?.username || 'Hoàng Đế',
        amount: amt,
        reason: vaultWithdrawReason.trim(),
        authorId: loggedInUser?.profile?.id || null,
      })
      setTaxVaultBalance(res.newVaultBalance)
      const updatedPets = await fetchEmperorPetitions(loggedInUser?.username)
      setEmperorPetitions(updatedPets)
      setVaultWithdrawAmount('')
      setVaultWithdrawReason('')
      setVaultWithdrawNotice({
        type: 'success',
        text: `Đã dâng tấu trình thành công! Hệ thống đã tự động khấu trừ -${amt.toLocaleString()} lượng khỏi Quỹ Thuế Dân. Đang chờ Đài Quản Trị phê chuẩn giải ngân vào tài khoản của bệ hạ.`,
      })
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

  // Tải số dư & Tự động áp dụng ngân lượng khởi tạo theo Quy Chế Kinh Tế
  const refreshBalances = async () => {
    if (!loggedInUser?.username) return
    setLoadingBalance(true)
    try {
      const rows = await supabaseFetch('profiles', {
        method: 'GET',
        query: `username=ilike.${encodeURIComponent(loggedInUser.username)}&select=*`,
      })
      if (Array.isArray(rows) && rows.length > 0) {
        const fresh = rows[0]
        let freshSilver =
          fresh.silver_balance !== null && fresh.silver_balance !== undefined ? Number(fresh.silver_balance) : null

        if (freshSilver === null || freshSilver === 0) {
          freshSilver = finRule.initialSilver
          try {
            await supabaseFetch('profiles', {
              method: 'PATCH',
              query: `id=eq.${encodeURIComponent(fresh.id)}`,
              body: { silver_balance: freshSilver },
            })
          } catch {
            // ignore
          }
        }

        setSilverBalance(freshSilver > 0 ? freshSilver : finRule.initialSilver)
        if (fresh.silver_balance !== loggedInUser?.profile?.silver_balance) {
          onUpdateProfile?.({ ...fresh, silver_balance: freshSilver })
        }
      }
    } catch (err) {
      console.warn('[NganKho] Lỗi tải số dư:', err.message)
    } finally {
      setLoadingBalance(false)
    }
  }

  // Tải Bảng Xếp Hạng 4 Người Nhiều Tiền Nhất (Phú Giả Địch Quốc), Lịch Sử Ngân Khố và Túi Đồ từ Supabase
  const loadHistoryTopFourAndBag = async () => {
    if (!loggedInUser?.username) return
    setLoadingHistory(true)
    try {
      const [allProfiles, logsRes] = await Promise.all([
        supabaseFetch('profiles', {
          method: 'GET',
          query: 'role=not.in.(quan-tri-vien,kiem-duyet-vien)&select=id,username,display_name,role,silver_balance&order=silver_balance.desc&limit=30',
        }).catch(() => []),
        supabaseFetch('user_activity_logs', {
          method: 'GET',
          query: 'category=in.(trao-doi-tien-bac,mua-sam,luu-tru-su-dung)&select=*&order=created_at.desc&limit=100',
        }).catch(() => []),
      ])

      if (Array.isArray(allProfiles)) {
        const validCitizens = allProfiles.filter((u) => u.role !== 'khach-quan')
        const top4 = [...validCitizens]
          .sort((a, b) => (Number(b.silver_balance) || 0) - (Number(a.silver_balance) || 0))
          .slice(0, 4)
        setTopFourRichest(top4)

        // Danh sách tài khoản có thể chuyển tiền đến (loại trừ chính mình và ban quản trị)
        const myUname = String(loggedInUser?.username || '').toLowerCase()
        const transferCandidates = validCitizens.filter(
          (u) =>
            String(u.username || '').toLowerCase() !== myUname &&
            u.role !== 'quan-tri-vien' &&
            u.role !== 'kiem-duyet-vien'
        )
        setAvailableRecipients(transferCandidates)

        // Tính tổng tiền thuế thực tế từ các tài khoản công dân đã nộp/cần nộp
        const realTaxSum = validCitizens
          .filter(
            (u) =>
              !isEmperorUser(u) &&
              u.role !== 'hoang-de' &&
              u.role !== 'khach-quan' &&
              u.role !== 'quan-tri-vien' &&
              u.role !== 'kiem-duyet-vien'
          )
          .reduce((sum, u) => sum + (ROLE_FINANCIAL_RULES[u.role]?.taxAmount || 0), 0)
        setTotalTaxCollected(realTaxSum)

        if (isEmperor) {
          setOverdueCitizens([])
        }
      }

      if (Array.isArray(logsRes)) {
        setTreasuryHistoryLogs(logsRes)

        // Trích xuất các vật phẩm trong Túi Đồ của User (hoặc User đã gửi tặng để cả 2 bên cùng xem chi tiết)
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

        // Nếu tài khoản mới chưa có vật phẩm nào trong Túi Đồ thì kèm sẵn 1 Tín Vật Nhập Tịch mặc định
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
            description: `Tín vật xác nhận thân phận ${roleTitle} chính thức tại Quốc Khố. Thành viên có thể lưu trữ các vật phẩm mua từ Chợ Điền, nhận từ Admin hoặc tặng nhau tại đây.`,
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
      console.warn('[NganKho] Lỗi tải lịch sử & túi đồ:', err.message)
    } finally {
      setLoadingHistory(false)
    }
  }

  useEffect(() => {
    if (isRegistered) {
      refreshBalances()
      loadHistoryTopFourAndBag()
    }
    // Chỉ chạy khi đổi tài khoản đăng nhập (username), tránh vòng lặp vô hạn
  }, [loggedInUser?.username, isRegistered, isEmperor])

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

  // Thu lợi tức Điền Sản tự động khi bộ đếm ngược về 0 (cấp tiền rồi tiếp tục đếm ngược lần nhận kế)
  const handleAutoGrantLandYield = async () => {
    const yieldAmount = finRule.weeklyLandYield
    if (!yieldAmount || !loggedInUser?.username) return

    setSilverBalance((prevSilver) => {
      const nextSilver = prevSilver + yieldAmount
      const query = loggedInUser?.profile?.id
        ? `id=eq.${encodeURIComponent(loggedInUser.profile.id)}`
        : `username=ilike.${encodeURIComponent(loggedInUser.username)}`

      supabaseFetch('profiles', {
        method: 'PATCH',
        query,
        body: { silver_balance: nextSilver },
      }).catch(() => {})

      recordUserActivity({
        username: loggedInUser.username,
        displayName: loggedInUser.profile?.display_name || loggedInUser.username,
        roleId: loggedInUser.role?.id,
        roleTitle: loggedInUser.role?.title,
        category: USER_ACTIVITY_CATEGORIES.MONEY_EXCHANGE.id,
        actionDetail: `[Điền Sản Chu Kỳ] Bộ đếm điền sản về 0 · Tự động cấp +${yieldAmount} lượng từ ${finRule.landAcres} mẫu đất (${finRule.title})`,
        amountChange: `+${yieldAmount} Lượng`,
      }).catch(() => {})

      return nextSilver
    })

    setLandFeedback({
      type: 'success',
      text: `✦ Điền sản mãn kỳ (00:00:00): Hệ thống đã tự động ban cấp +${yieldAmount.toLocaleString()} lượng hoa lợi từ ${finRule.landAcres} mẫu đất và bắt đầu đếm ngược kỳ kế tiếp.`,
    })
  }

  // Bộ đếm thời gian Điền Sản chạy mỗi giây: Về 0 sẽ tự động cấp tiền rồi tiếp tục đếm ngược lần nhận kế
  useEffect(() => {
    if (!isRegistered || !loggedInUser?.username) return undefined

    const timer = setInterval(() => {
      setLandSecondsLeft((prev) => {
        if (prev <= 1) {
          // Về số 0: Cấp tiền ngay và đặt lại chu kỳ đếm ngược lần kế tiếp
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

      // Đếm ngược thời gian còn lại của tháng này tới kỳ thu tô thuế đầu tháng kế tiếp
      setMonthSecondsLeft((prev) => {
        if (prev <= 1) {
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [isRegistered, loggedInUser?.username, finRule.weeklyLandYield])

  // Vua nộp 1/3 thu nhập tháng vào Quốc Khố (2/3 còn lại tự chi tiêu gồm chi phí cung phi)
  const handleEmperorContributeOneThird = async () => {
    const oneThird = Math.round(totalTaxCollected / 3)
    const remainingTwoThirds = totalTaxCollected - oneThird
    if (silverBalance < oneThird) {
      setTaxFeedback({
        type: 'error',
        text: `Ngân lượng hiện có (${silverBalance.toLocaleString()} lượng) không đủ để trích nộp 1/3 thu nhập tháng (${oneThird.toLocaleString()} lượng) vào Quốc Khố.`,
      })
      return
    }

    setIsProcessing(true)
    setTaxFeedback(null)
    const newSilver = silverBalance - oneThird
    try {
      const query = loggedInUser?.profile?.id
        ? `id=eq.${encodeURIComponent(loggedInUser.profile.id)}`
        : `username=ilike.${encodeURIComponent(loggedInUser.username)}`

      await supabaseFetch('profiles', {
        method: 'PATCH',
        query,
        body: { silver_balance: newSilver },
      })

      // Nạp số tiền thuế thực tế đã thu từ thần dân vào Quỹ Thuế Dân Triều Đình
      try {
        const curVault = await fetchTaxVaultBalance()
        await saveTaxVaultBalance(curVault + taxToPay)
      } catch (vaultErr) {
        console.warn('[NganKhoSection] Lỗi cập nhật Quỹ Thuế Dân:', vaultErr.message)
      }

      setSilverBalance(newSilver)
      setEmperorTreasuryPaid(true)
      const newRecord = {
        status: 'paid',
        paidAt: new Date().toISOString(),
        paidMonthKey: currentMonthKey,
        isOverdue: false,
        overdueCount: 0,
        lastPaidAmount: oneThird,
        lastMultiplier: 1,
      }
      setTaxRecord(newRecord)
      localStorage.setItem(`hsqlq_tax_record_${loggedInUser?.username}`, JSON.stringify(newRecord))
      try {
        localStorage.removeItem('hsqlq_tax_test_seconds')
      } catch {
        // ignore
      }
      setMonthSecondsLeft(getSecondsLeftInCurrentMonth(loggedInUser?.username))
      setTaxFeedback({
        type: 'success',
        text: `Hoàng Đế đã hoàn tất trích nộp 1/3 thu nhập tháng (${oneThird.toLocaleString()} lượng) vào Quốc Khố. Sổ thuế đã được niêm phong khóa lại cho tới hạn kỳ sau. Phần còn lại 2/3 (${remainingTwoThirds.toLocaleString()} lượng) thuộc quyền Hoàng Đế tự chi tiêu, bao gồm chi phí cung phi.`,
      })

      await recordUserActivity({
        username: loggedInUser.username,
        displayName: loggedInUser.profile?.display_name || loggedInUser.username,
        roleId: loggedInUser.role?.id,
        roleTitle: loggedInUser.role?.title,
        category: USER_ACTIVITY_CATEGORIES.MONEY_EXCHANGE.id,
        actionDetail: `Vua trích nộp 1/3 thu nhập tháng (${oneThird.toLocaleString()} lượng) vào Quốc Khố; giữ 2/3 (${remainingTwoThirds.toLocaleString()} lượng) chi tiêu & chi phí cung phi`,
        amountChange: `-${oneThird} Lượng`,
      })
      loadHistoryTopFourAndBag()
    } catch (err) {
      setTaxFeedback({ type: 'error', text: `Lỗi trích nộp Quốc Khố: ${err.message}` })
    } finally {
      setIsProcessing(false)
    }
  }

  // Nộp Xu Thuế đầu mỗi tháng (áp dụng hệ số x1, x2 hoặc x3 nếu trễ/thiếu)
  const handlePayTax = async () => {
    const taxToPay = currentDueTax
    if (taxToPay <= 0 || isEmperor) return

    if (silverBalance < taxToPay) {
      setTaxFeedback({
        type: 'error',
        text: `Số lượng trong tài khoản không đủ để đóng xu thuế đầu tháng (${taxToPay.toLocaleString()} lượng - hệ số x${taxMultiplier}). Hiện chỉ có ${silverBalance.toLocaleString()} lượng.`,
      })
      return
    }

    setIsProcessing(true)
    setTaxFeedback(null)

    const newSilver = silverBalance - taxToPay
    try {
      const query = loggedInUser?.profile?.id
        ? `id=eq.${encodeURIComponent(loggedInUser.profile.id)}`
        : `username=ilike.${encodeURIComponent(loggedInUser.username)}`

      await supabaseFetch('profiles', {
        method: 'PATCH',
        query,
        body: { silver_balance: newSilver },
      })

      // Nạp số tiền thuế thực tế đã thu từ thần dân vào Quỹ Thuế Dân Triều Đình
      try {
        const curVault = await fetchTaxVaultBalance()
        await saveTaxVaultBalance(curVault + taxToPay)
      } catch (vaultErr) {
        console.warn('[NganKhoSection] Lỗi cập nhật Quỹ Thuế Dân:', vaultErr.message)
      }

      setSilverBalance(newSilver)
      const newRecord = {
        status: 'paid',
        paidAt: new Date().toISOString(),
        paidMonthKey: currentMonthKey,
        isOverdue: false,
        overdueCount: 0,
        lastPaidAmount: taxToPay,
        lastMultiplier: taxMultiplier,
        recordedMonth: currentMonthKey,
      }
      setTaxRecord(newRecord)
      localStorage.setItem(`hsqlq_tax_record_${loggedInUser?.username}`, JSON.stringify(newRecord))
      try {
        localStorage.removeItem('hsqlq_tax_test_seconds')
      } catch {
        // ignore
      }
      setMonthSecondsLeft(getSecondsLeftInCurrentMonth(loggedInUser?.username))

      setTaxFeedback({
        type: 'success',
        text: `Đã hoàn tất nộp ${taxToPay.toLocaleString()} lượng tô thuế sơ nguyệt (Hệ số x${taxMultiplier}). Sổ thuế đã được niêm phong khóa lại cho tới hạn kỳ sau.`,
      })

      await recordUserActivity({
        username: loggedInUser.username,
        displayName: loggedInUser.profile?.display_name || loggedInUser.username,
        roleId: loggedInUser.role?.id,
        roleTitle: loggedInUser.role?.title,
        category: USER_ACTIVITY_CATEGORIES.MONEY_EXCHANGE.id,
        actionDetail: `Hoàn tất đóng xu thuế đầu tháng ${taxToPay.toLocaleString()} lượng (Thuế gốc: ${finRule.taxAmount.toLocaleString()} lượng · Hệ số x${taxMultiplier})`,
        amountChange: `-${taxToPay} Lượng`,
      })

      try {
        await supabaseFetch('admin_activity_logs', {
          method: 'POST',
          body: {
            actor_username: loggedInUser.username,
            actor_role: loggedInUser.role?.id,
            actor_title: loggedInUser.role?.title,
            action_type: 'Duyệt tiền ngân khố',
            action_detail: `Thành viên "${loggedInUser.username}" (${finRule.title}) đã đóng ${taxToPay.toLocaleString()} lượng xu thuế đầu tháng (Hệ số x${taxMultiplier})`,
          },
        })
      } catch {
        // ignore
      }
      loadHistoryTopFourAndBag()
    } catch (err) {
      setTaxFeedback({ type: 'error', text: `Không thể đóng thuế: ${err.message}` })
    } finally {
      setIsProcessing(false)
    }
  }

  // Ghi nhận trễ/thiếu thuế (Chế tài: Tháng sau nhân đôi x2, trễ lần 3 nhân lên x3 & báo Admin)
  const handleSimulateOrReportOverdue = async () => {
    setIsProcessing(true)
    const nextOverdueCount = overdueCount === 0 ? 1 : overdueCount < 3 ? 3 : 3
    const nextMultiplier = nextOverdueCount >= 3 ? 3 : 2
    const nextTaxDue = finRule.taxAmount * nextMultiplier

    try {
      await supabaseFetch('admin_activity_logs', {
        method: 'POST',
        body: {
          actor_username: 'Hộ Bộ Cảnh Báo',
          actor_role: 'canh-bao-thue',
          actor_title: 'Hộ Bộ Nha Môn',
          action_type: 'Duyệt tiền ngân khố',
          action_detail: `CHẾ TÀI TRỄ/THIẾU XU THUẾ (Lần ${nextOverdueCount} -> Nhân x${nextMultiplier}): Tài khoản "${loggedInUser.username}" (${finRule.title}) nộp trễ/thiếu xu thuế đầu tháng. Mức thuế phải trả đã tự động nhân lên x${nextMultiplier} = ${nextTaxDue.toLocaleString()} lượng.`,
        },
      })
    } catch {
      // ignore
    }

    const updated = {
      status: 'unpaid',
      isOverdue: true,
      overdueCount: nextOverdueCount,
      reportedAt: new Date().toISOString(),
    }
    setTaxRecord(updated)
    localStorage.setItem(`hsqlq_tax_record_${loggedInUser?.username}`, JSON.stringify(updated))
    setTaxFeedback({
      type: 'error',
      text: `Đã ghi nhận nộp trễ/thiếu xu thuế (Lần ${nextOverdueCount}). Theo Quy Chế Kinh Tế, mức thuế phải trả đã tự động nhân lên x${nextMultiplier}: từ ${finRule.taxAmount.toLocaleString()} lượng lên ${nextTaxDue.toLocaleString()} lượng và báo cáo thẳng cho Admin.`,
    })
    setIsProcessing(false)
  }

  // Đặt lại trạng thái thuế về kỳ mới (x1)
  const handleResetTaxCycle = () => {
    const resetRec = { status: 'unpaid', paidAt: null, isOverdue: false, overdueCount: 0 }
    setTaxRecord(resetRec)
    localStorage.setItem(`hsqlq_tax_record_${loggedInUser?.username}`, JSON.stringify(resetRec))
    setTaxFeedback({
      type: 'success',
      text: 'Đã chuyển sang kỳ thu thuế đầu tháng mới (Mức thuế cơ bản x1).',
    })
  }

  // Chuyển tiền giữa các tài khoản
  const handleTransferCurrency = async (e) => {
    e.preventDefault()
    const targetUser = recipientUsername.trim()
    const amountNum = parseInt(transferAmount, 10)

    if (!targetUser) {
      setTransferFeedback({ type: 'error', text: 'Vui lòng nhập tài khoản / danh hiệu người nhận.' })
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
      const targetRows = await supabaseFetch('profiles', {
        method: 'GET',
        query: `username=ilike.${encodeURIComponent(targetUser)}&select=*`,
      })

      if (!Array.isArray(targetRows) || targetRows.length === 0) {
        setTransferFeedback({ type: 'error', text: `Không tìm thấy tài khoản "${targetUser}" trong sổ tịch triều đình.` })
        setIsProcessing(false)
        return
      }

      const recipient = targetRows[0]
      const curUnit = 'Ngân Lượng (Lượng bạc)'

      const myNewBalance = silverBalance - amountNum
      await supabaseFetch('profiles', {
        method: 'PATCH',
        query: loggedInUser.profile?.id
          ? `id=eq.${encodeURIComponent(loggedInUser.profile.id)}`
          : `username=ilike.${encodeURIComponent(loggedInUser.username)}`,
        body: { silver_balance: myNewBalance },
      })

      const recNewBalance = (Number(recipient.silver_balance) || 0) + amountNum
      await supabaseFetch('profiles', {
        method: 'PATCH',
        query: `id=eq.${encodeURIComponent(recipient.id)}`,
        body: { silver_balance: recNewBalance },
      })

      setSilverBalance(myNewBalance)

      setRecipientUsername('')
      setTransferAmount('')
      setTransferNote('')
      setTransferFeedback({
        type: 'success',
        text: `Đã chuyển thành công ${amountNum.toLocaleString()} ${curUnit} cho "${recipient.display_name || recipient.username}".`,
      })

      await recordUserActivity({
        username: loggedInUser.username,
        displayName: loggedInUser.profile?.display_name || loggedInUser.username,
        roleId: loggedInUser.role?.id,
        roleTitle: loggedInUser.role?.title,
        category: USER_ACTIVITY_CATEGORIES.MONEY_EXCHANGE.id,
        actionDetail: `Chuyển ${amountNum.toLocaleString()} lượng bạc cho "${recipient.display_name || recipient.username}" (@${targetUser}). Lời nhắn: ${transferNote || 'Không có'}`,
        amountChange: `-${amountNum.toLocaleString()} lượng bạc`,
      })
      loadHistoryTopFourAndBag()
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

  // Chợ Điền: Mua món đồ lạ trên Chợ Thường (Khấu trừ 30% phí nộp Quốc Khố & Tự động lưu vật phẩm vào Túi Đồ)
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

    const feeToTreasury = Math.round(item.price * CHO_DIEN_FEE_RATE)
    const sellerNetReceive = item.price - feeToTreasury
    const newSilver = silverBalance - item.price

    try {
      const query = loggedInUser?.profile?.id
        ? `id=eq.${encodeURIComponent(loggedInUser.profile.id)}`
        : `username=ilike.${encodeURIComponent(loggedInUser.username)}`

      await supabaseFetch('profiles', {
        method: 'PATCH',
        query,
        body: { silver_balance: newSilver },
      })

      try {
        const sellerRows = await supabaseFetch('profiles', {
          method: 'GET',
          query: `username=ilike.${encodeURIComponent(item.seller)}&select=id,silver_balance`,
        })
        if (Array.isArray(sellerRows) && sellerRows.length > 0 && item.seller !== loggedInUser.username) {
          const sellerRow = sellerRows[0]
          await supabaseFetch('profiles', {
            method: 'PATCH',
            query: `id=eq.${encodeURIComponent(sellerRow.id)}`,
            body: { silver_balance: (Number(sellerRow.silver_balance) || 0) + sellerNetReceive },
          })
        }
      } catch {
        // ignore if NPC seller
      }

      setSilverBalance(newSilver)
      setTotalTaxCollected((prev) => prev + feeToTreasury)

      // Lưu vật phẩm đã mua vào Túi Đồ của người mua
      const boughtBagItem = {
        id: `bag-buy-${Date.now()}`,
        itemName: item.name,
        iconId: item.iconId || 'ngoc-boi',
        imageUrl: '',
        senderUsername: item.seller,
        senderDisplayName: item.sellerDisplay || item.seller,
        recipientUsername: loggedInUser.username,
        recipientDisplayName: loggedInUser.profile?.display_name || loggedInUser.username,
        sourceType: `Mua Tại Chợ Điền (${item.price.toLocaleString()} lượng)`,
        description: `${item.desc} — Đã mua từ chủ sạp "${item.sellerDisplay || item.seller}" tại Chợ Điền với giá ${item.price.toLocaleString()} lượng (Phí Quốc Khố 30%: ${feeToTreasury.toLocaleString()} lượng).`,
        createdAt: new Date().toISOString(),
      }

      await saveBagItemToSupabaseLog(
        boughtBagItem,
        `[Chợ Điền - Phí 30%] Mua vật phẩm "${item.name}" giá ${item.price} lượng (Nộp Quốc Khố 30% = ${feeToTreasury} lượng, Người bán nhận 70% = ${sellerNetReceive} lượng) & lưu vào Túi Đồ`
      )

      setMarketFeedback({
        type: 'success',
        text: `Mua thành công "${item.name}" (${item.price.toLocaleString()} lượng)! Vật phẩm đã được lưu trữ vào mục "05 · Túi Đồ" của bạn. Hệ thống đã trích 30% phí (${feeToTreasury.toLocaleString()} lượng) nộp Quốc Khố.`,
      })

      await loadHistoryTopFourAndBag()
    } catch (err) {
      setMarketFeedback({ type: 'error', text: `Lỗi giao dịch Chợ Điền: ${err.message}` })
    } finally {
      setIsProcessing(false)
    }
  }

  // Chợ Đen / Chợ Đêm: Giao dịch role bên ngoài (0% phí duy trì, kèm bài role ngắn quá trình giao dịch & lưu vào Túi Đồ)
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
      const targetRows = await supabaseFetch('profiles', {
        method: 'GET',
        query: `username=ilike.${encodeURIComponent(targetUser)}&select=*`,
      })

      if (!Array.isArray(targetRows) || targetRows.length === 0) {
        setMarketFeedback({ type: 'error', text: `Không tìm thấy tài khoản đối tác "${targetUser}" trong sổ bộ.` })
        setIsProcessing(false)
        return
      }

      const recipient = targetRows[0]
      const myNewSilver = silverBalance - amountNum

      await supabaseFetch('profiles', {
        method: 'PATCH',
        query: loggedInUser.profile?.id
          ? `id=eq.${encodeURIComponent(loggedInUser.profile.id)}`
          : `username=ilike.${encodeURIComponent(loggedInUser.username)}`,
        body: { silver_balance: myNewSilver },
      })

      await supabaseFetch('profiles', {
        method: 'PATCH',
        query: `id=eq.${encodeURIComponent(recipient.id)}`,
        body: { silver_balance: (Number(recipient.silver_balance) || 0) + amountNum },
      })

      setSilverBalance(myNewSilver)

      const nightBagPayload = {
        id: `bag-night-${Date.now()}`,
        itemName: cleanItem,
        iconId: 'bao-kiem',
        imageUrl: '',
        senderUsername: recipient.username,
        senderDisplayName: recipient.display_name || recipient.username,
        recipientUsername: loggedInUser.username,
        recipientDisplayName: loggedInUser.profile?.display_name || loggedInUser.username,
        sourceType: `Giao Dịch Chợ Đêm (${amountNum.toLocaleString()} lượng · Phí 0%)`,
        description: `Bài role quá trình giao dịch giữa ${loggedInUser.profile?.display_name || loggedInUser.username} và ${
          recipient.display_name || recipient.username
        }: “${cleanRoleText}”`,
        createdAt: new Date().toISOString(),
      }

      await saveBagItemToSupabaseLog(
        nightBagPayload,
        `[Chợ Đêm / Chợ Đen - Phí 0%] Chuyển khoản ${amountNum} lượng cho "${recipient.username}" mua "${cleanItem}". Bài role giao dịch: "${cleanRoleText.slice(0, 120)}..."`
      )

      setNightPartner('')
      setNightAmount('')
      setNightItemName('')
      setNightRoleText('')

      setMarketFeedback({
        type: 'success',
        text: `Giao dịch Chợ Đêm thành công! Đã chuyển ${amountNum.toLocaleString()} lượng cho "${
          recipient.display_name || recipient.username
        }" (Phí 0%) và lưu "${cleanItem}" kèm bài role vào Túi Đồ.`,
      })
      await loadHistoryTopFourAndBag()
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
                    <strong>04 · THIẾT LUẬT XU THUẾ ĐẦU THÁNG (PHẠT X2, X3):</strong> Xu thuế nộp vào đầu mỗi tháng. Nếu nộp trễ hoặc thiếu, tháng sau thuế tự động <em>nhân đôi (x2)</em>, trễ lần ba sẽ <em>nhân ba (x3)</em> và báo thẳng lên Admin.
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

      {/* 2 HOẶC 3 Ô TỔNG QUAN BO VIỀN TRÒN GỌN GÀNG TRÊN 1 HÀNG · VĂN PHONG HÁN VIỆT CỔ PHONG */}
      <div className={`ngankho-vault-overview ${isEmperor ? 'ngankho-vault-overview--two' : 'ngankho-vault-overview--three'}`}>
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
              {finRule.monthlySalary > 0 ? `${finRule.monthlySalary.toLocaleString()} lượng` : 'Theo thuế dân'}
            </span>
          </div>
          {!isEmperor && finRule.monthlySalary > 0 && (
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

        {/* MỤC 3: QUỐC KHỐ TÔ THUẾ (ĐỐI VỚI HOÀNG ĐẾ LÀ QUỸ THUẾ DÂN TRIỀU ĐÌNH) */}
        {isEmperor ? (
          <div className="ngankho-vault-slot ngankho-vault-slot--tax" style={{ borderColor: '#ffe6a3' }}>
            <div className="ngankho-slot-top">
              <span className="ngankho-slot-badge" style={{ color: '#ffe6a3' }}>叁 · QUỸ THUẾ DÂN TRIỀU ĐÌNH</span>
              <span className="ngankho-tax-status-pill ngankho-tax-status-pill--due" style={{ background: '#784428', color: '#ffe6a3' }}>
                ✦ ĐẶC QUYỀN VUA
              </span>
            </div>
            <div className="ngankho-slot-main">
              <strong className="ngankho-slot-val ngankho-slot-val--tax" style={{ color: '#ffe6a3' }}>
                {taxVaultBalance.toLocaleString()} Lượng
              </strong>
              <span className="ngankho-slot-desc">
                Ngân lượng thuế dân tích lũy toàn cõi · Chọn mục &quot;Rút Thuế Dân&quot; để làm đơn rút
              </span>
            </div>
          </div>
        ) : (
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
                    Định ngạch sơ nguyệt · Hệ số x{taxMultiplier}
                  </span>
                </div>
                <div className="ngankho-slot-countdown-bar ngankho-slot-countdown-bar--due">
                  <span className="ngankho-countdown-icon">◷</span>
                  <span className="ngankho-countdown-label">Hạn nộp tô thuế còn:</span>
                  <strong className="ngankho-countdown-val">{formatHanVietCountdown(monthSecondsLeft)}</strong>
                </div>
              </>
            ) : isTaxAlreadyPaidThisMonth ? (
              <>
                <div className="ngankho-slot-main">
                  <strong className="ngankho-slot-val ngankho-slot-val--empty">—</strong>
                  <span className="ngankho-slot-desc">
                    Đã nộp xong kỳ này · Khóa đến hạn kỳ sau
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
                    Mỗi đầu nguyệt khai mở một lần · Hiện tại trống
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
        )}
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
                    const rule =
                      ROLE_FINANCIAL_RULES[target.role] || ROLE_FINANCIAL_RULES['nguoi-dan']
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
          TAB 02: XU THUẾ ĐẦU THÁNG (ĐỐI VỚI HOÀNG ĐẾ LÀ TAB RÚT THUẾ DÂN)
          ========================================================= */}
      {(activeTab === 'tax' || activeTab === 'tax-vault') && (
        <div className="ngankho-action-panel">
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--tl" />
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--tr" />
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--bl" />
          <AncientCornerFiligree className="ngankho-corner ngankho-corner--br" />

          {!isTaxBoardVisible && !isEmperor ? (
            /* KHI CHƯA TỚI HẠN HOẶC ĐÃ NỘP XONG: LUÔN KHÓA & ĐỂ TRỐNG THÔNG TIN */
            <div className="ngankho-tax-empty-slate">
              <span className="ngankho-section-kicker">✦ QUỐC KHỐ TÔ THUẾ · SỔ BỘ SƠ NGUYỆT</span>
              <h3 className="ngankho-tax-empty-title">— Sổ Tô Thuế Hiện Đang Để Trống —</h3>
              <p className="ngankho-tax-empty-desc">
                {isTaxAlreadyPaidThisMonth ? (
                  <>
                    Ngươi đã hoàn tất nộp tô thuế kỳ này ({taxRecord.lastPaidAmount?.toLocaleString() || finRule.taxAmount.toLocaleString()} lượng). Sổ tô thuế đã được <strong>khóa niêm phong</strong> cho đến hạn kỳ sau.
                  </>
                ) : (
                  <>
                    Bảng tô thuế chỉ tự động khai mở <strong>sau khi hết thời gian đếm ngược</strong> (vào mỗi đầu tháng). Khi chưa tới hạn hoặc đã nộp xong, toàn bộ thông tin trên sổ thuế luôn được khóa và để trống thanh tịnh.
                  </>
                )}
              </p>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
                <div>
                  <span className="ngankho-section-kicker">
                    {isEmperor ? '✦ ĐẶC QUYỀN THIÊN TỬ · THỐNG QUẢN QUỐC KHỐ' : '✦ MỤC 02 · QUỐC PHÁP TÔ THUẾ SƠ NGUYỆT'}
                  </span>
                  <h3 className="ngankho-rules-heading" style={{ margin: 0 }}>
                    {isEmperor ? 'Quỹ Thuế Dân Triều Đình & Làm Đơn Trích Rút' : 'Kỳ Thu Tô Thuế Đầu Nguyệt · Hộ Bộ Khai Sổ'}
                  </h3>
                </div>
              </div>

          {isEmperor ? (
            <div className="ngankho-emperor-tax-view">
              <div className="ngankho-citizen-tax-status-box" style={{ borderColor: 'rgba(255, 217, 145, 0.7)' }}>
                <div className="ngankho-tax-status-row" style={{ flexWrap: 'wrap', gap: '16px' }}>
                  <div style={{ flex: '1 1 300px' }}>
                    <span className="ngankho-field-label">Chế độ tài chính: <strong style={{ color: '#ffe6a3' }}>Thiên Tử · Thống Quản Quốc Khố</strong></span>
                    <h4 className="ngankho-tax-due-title" style={{ marginTop: '6px' }}>
                      Số Dư Quỹ Thuế Dân Hiện Có:{' '}
                      <span className="ngankho-tax-highlight" style={{ fontSize: '26px' }}>
                        {taxVaultBalance.toLocaleString()} lượng
                      </span>
                    </h4>
                    <p className="ngankho-tax-dest-note" style={{ marginTop: '8px', lineHeight: '1.5' }}>
                      Toàn bộ số tiền thuế dân và các khoản thặng dư triều đình tích lũy vào đây. Bệ Hạ hoàn toàn không phải đóng tô thuế. Khi cần chi tiêu quốc gia, Bệ Hạ làm đơn tấu trình bên dưới, hệ thống sẽ <strong>tự động trừ ngay</strong> vào Quỹ Thuế Dân. Sau khi Đài Quản Trị phê duyệt, ngân lượng sẽ chuyển thẳng vào tài khoản của Bệ Hạ.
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

                {/* FORM LÀM ĐƠN TRÍCH RÚT THUẾ DÂN CỦA VUA */}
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

                {/* SỔ BỘ CÁC ĐƠN ĐÃ DÂNG CỦA HOÀNG ĐẾ */}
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
          ) : (
            /* GIAO DIỆN NỘP XU THUẾ ĐẦU THÁNG CỦA THẦN DÂN (CÓ CƠ CHẾ X1 -> X2 -> X3) */
            <div className="ngankho-citizen-tax-view">
              <div className="ngankho-citizen-tax-status-box">
                <div className="ngankho-tax-status-row">
                  <div>
                    <span className="ngankho-field-label">
                      Thân phận: <strong>{finRule.title}</strong> · Nộp vào đầu mỗi tháng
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
                        : 'Kỳ trước chưa đóng thuế nên kỳ này tự động PHẠT NHÂN ĐÔI (x2). Sau khi hoàn tất đóng phạt kỳ này, kỳ sau sẽ đóng thuế bình thường không nhân x2.'}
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
          )}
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
              const rRule = ROLE_FINANCIAL_RULES[u.role] || ROLE_FINANCIAL_RULES['nguoi-dan']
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

          {/* BẢNG KÊ KHAI LỊCH SỬ HOẠT ĐỘNG NGÂN KHỐ */}
          <div className="ngankho-overdue-list-card" style={{ marginTop: 0 }}>
            <div className="ngankho-overdue-head">
              <span className="ngankho-overdue-title" style={{ color: '#fce2c4' }}>
                ✦ Bảng Kê Khai Lịch Sử Hoạt Động Ngân Khố (Chuyển Tiền · Mua Bán · Thuế Vụ)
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
                    <th>Chi Tiết Chuyển Tiền / Mua Bán / Giao Thương</th>
                    <th style={{ textAlign: 'right' }}>Biến Động</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingHistory ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '18px' }}>
                        Đang khai mở sổ bộ lịch sử ngân khố...
                      </td>
                    </tr>
                  ) : treasuryHistoryLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '18px' }}>
                        Chưa có giao dịch ngân khố nào được ghi nhận.
                      </td>
                    </tr>
                  ) : (
                    treasuryHistoryLogs.map((log) => {
                      const { cleanText } = parseLogBagPayload(log.action_detail)
                      const dateStr = log.created_at
                        ? new Date(log.created_at).toLocaleString('vi-VN')
                        : 'Vừa xong'
                      return (
                        <tr key={log.id}>
                          <td style={{ whiteSpace: 'nowrap', fontSize: '12px', color: '#e5b2b8' }}>{dateStr}</td>
                          <td>
                            <strong>{log.display_name || log.username}</strong>
                            <div style={{ fontSize: '11.5px', color: '#cfa09a' }}>@{log.username}</div>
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
