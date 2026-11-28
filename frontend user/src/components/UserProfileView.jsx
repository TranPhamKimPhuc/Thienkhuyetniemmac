import { useEffect, useState } from 'react'
import { supabaseFetch } from '../services/supabase'
import { recordUserActivity, USER_ACTIVITY_CATEGORIES } from '../services/userActivity'
import {
  fetchTaxVaultBalance,
  fetchEmperorPetitions,
  submitWithdrawalPetition,
} from '../services/taxVault'
import './UserProfileView.css'

const CIRCLE_SLOTS = [
  { idx: 0, label: 'Ấn Họa I', defaultImg: '/media/the-nhap-cu-1.png' },
  { idx: 1, label: 'Ấn Họa II', defaultImg: '/media/the-nhap-cu-2.png' },
  { idx: 2, label: 'Ấn Họa III', defaultImg: '/media/the-nhap-cu-3.png' },
  { idx: 3, label: 'Ấn Họa IV', defaultImg: '/media/the-nhap-cu-4.png' },
]

const ROLE_DEFAULT_ENDOWMENTS = {
  'hoang-that': {
    defaultOfficialTitle: 'Hoàng Thất Đích Hệ · Chính Nhất Phẩm',
    defaultResidence: 'Đông Cung · Cửu Trùng Hoàng Thành',
  },
  'quan-trieu-dinh': {
    defaultOfficialTitle: 'Quan Viên Đương Triều · Chính Tam Phẩm',
    defaultResidence: 'Thượng Thư Tỉnh Nha Môn',
  },
  'the-gia': {
    defaultOfficialTitle: 'Thế Gia Danh Môn Đích Tử',
    defaultResidence: 'Thanh Vân Sơn Trang',
  },
  'nguoi-dan': {
    defaultOfficialTitle: 'Lương Dân Kinh Kỳ · Phú Thương',
    defaultResidence: 'Chu Tước Phường · Đông Thị',
  },
  'khach-quan': {
    defaultOfficialTitle: 'Vân Du Lữ Khách',
    defaultResidence: 'Dịch Trạm Trường An',
  },
}

const BOARD_1_CATEGORIES = [
  'tu-dai-danh-canh',
  'thien-tac-chi-hop',
  'van-dan-tu-kiet',
]
const BOARD_2_CATEGORIES = [
  'tu-hung',
  'phong-nguyet-tu-cong-tu',
  'tuy-sinh-mong-tu',
]

function detectTitleBoardVariant(rawTitle = '', rawBoardId = '') {
  if (rawBoardId === 'bang-2') return 'board-2'
  if (rawBoardId === 'bang-1') return 'board-1'
  const lower = String(rawTitle).toLowerCase()
  if (
    lower.includes('tứ hung') ||
    lower.includes('phong nguyệt') ||
    lower.includes('túy sinh') ||
    lower.includes('bảng phong thần ii') ||
    lower.includes('kỳ nhân các')
  ) {
    return 'board-2'
  }
  return 'board-1'
}

/* Hoa văn sóng cuộn & bọt sóng vàng kem cổ phong (giống hệt họa tiết trên 4 dải bảng màu mẫu) */
function AncientWaveTagArt() {
  return (
    <svg
      className="uprof-tag-wave-art"
      viewBox="0 0 280 86"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <g fill="none" stroke="currentColor" strokeLinecap="round">
        <path
          d="M-12,62 C26,34 68,42 104,64 C140,86 184,78 222,52 C248,34 272,40 294,58"
          strokeWidth="1.4"
          strokeOpacity="0.58"
        />
        <path
          d="M-12,70 C26,42 68,50 104,72 C140,94 184,86 222,60 C248,42 272,48 294,66"
          strokeWidth="1.05"
          strokeOpacity="0.45"
        />
        <path
          d="M-12,78 C26,50 68,58 104,80 C140,102 184,94 222,68"
          strokeWidth="0.8"
          strokeOpacity="0.34"
        />
        <path
          d="M54,50 C72,26 104,30 112,50 C116,62 98,68 90,56 C84,48 94,40 102,46"
          strokeWidth="1.3"
          strokeOpacity="0.62"
        />
        <path
          d="M174,56 C194,34 226,38 232,56 C236,68 218,74 210,62 C204,54 214,46 220,52"
          strokeWidth="1.25"
          strokeOpacity="0.56"
        />
        <circle cx="44" cy="36" r="2.5" strokeWidth="1" strokeOpacity="0.62" />
        <circle cx="52" cy="29" r="1.6" strokeWidth="0.9" strokeOpacity="0.52" />
        <circle cx="116" cy="34" r="2.8" strokeWidth="1" strokeOpacity="0.62" />
        <circle cx="126" cy="40" r="1.7" strokeWidth="0.9" strokeOpacity="0.5" />
        <circle cx="166" cy="40" r="2.3" strokeWidth="1" strokeOpacity="0.58" />
        <circle cx="238" cy="36" r="2.6" strokeWidth="1" strokeOpacity="0.6" />
        <circle cx="247" cy="30" r="1.6" strokeWidth="0.9" strokeOpacity="0.48" />
      </g>
    </svg>
  )
}

/* Hoa văn góc khung cổ trang cho thẻ Tag Danh Hiệu */
function TagCornerFiligree({ className }) {
  return (
    <svg className={className} viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path
        d="M1 16.5V4C1 2.34 2.34 1 4 1H16.5"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <rect
        x="3.2"
        y="3.2"
        width="2.8"
        height="2.8"
        transform="rotate(45 4.6 4.6)"
        fill="currentColor"
      />
    </svg>
  )
}

function normalizeFourCircles(raw) {
  const defaults = CIRCLE_SLOTS.map((s) => s.defaultImg)
  if (Array.isArray(raw)) {
    return [
      raw[0] || defaults[0],
      raw[1] || defaults[1],
      raw[2] || defaults[2],
      raw[3] || defaults[3],
    ]
  }
  return defaults
}

/* Nén ảnh từ máy tính để lưu nhanh và sắc nét lên Supabase */
function readCompressedImage(file, maxSize = 620, onDone) {
  if (!file) return
  const reader = new FileReader()
  reader.onload = (ev) => {
    const rawUrl = ev.target?.result
    if (typeof rawUrl !== 'string') return
    const img = new Image()
    img.onload = () => {
      let { width, height } = img
      if (width > maxSize || height > maxSize) {
        const ratio = Math.min(maxSize / width, maxSize / height)
        width = Math.round(width * ratio)
        height = Math.round(height * ratio)
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, width, height)
      onDone(canvas.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = () => onDone(rawUrl)
    img.src = rawUrl
  }
  reader.readAsDataURL(file)
}

/* Hoa văn mây kim tuyến & ngọc trâm phía trên Danh và chân đế nâng phía dưới Danh */
function GoldenTitleUnderbar() {
  return (
    <svg className="uprof-title-underbar" viewBox="0 0 380 26" fill="none" aria-hidden="true">
      {/* Đường vân mây uyển chuyển hai bên chân đế */}
      <path
        d="M8 13 H128 C138 13 146 6 156 6 C164 6 172 13 190 18 C208 13 216 6 224 6 C234 6 242 13 252 13 H372"
        stroke="url(#uprofUnderbarGrad)"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M54 19 H148 M232 19 H326"
        stroke="rgba(252, 226, 196, 0.55)"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      {/* Viên ngọc thoi trung tâm và 2 hạt châu */}
      <rect x="186" y="4" width="8" height="8" transform="rotate(45 190 8)" fill="#fce2c4" />
      <rect x="166" y="9" width="4.5" height="4.5" transform="rotate(45 168.25 11.25)" fill="#e9c59a" />
      <rect x="209.5" y="9" width="4.5" height="4.5" transform="rotate(45 211.75 11.25)" fill="#e9c59a" />
      <circle cx="122" cy="13" r="2.2" fill="#fce2c4" />
      <circle cx="258" cy="13" r="2.2" fill="#fce2c4" />
      <defs>
        <linearGradient id="uprofUnderbarGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fce2c4" stopOpacity="0.04" />
          <stop offset="22%" stopColor="#fce2c4" stopOpacity="0.88" />
          <stop offset="50%" stopColor="#fffdf7" stopOpacity="1" />
          <stop offset="78%" stopColor="#fce2c4" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#fce2c4" stopOpacity="0.04" />
        </linearGradient>
      </defs>
    </svg>
  )
}

function GoldenTitleCrown() {
  return (
    <svg className="uprof-title-crown" viewBox="0 0 260 22" fill="none" aria-hidden="true">
      <path
        d="M20 15 Q90 15 114 7 Q130 2 146 7 Q170 15 240 15"
        stroke="url(#uprofCrownGrad)"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <rect x="127" y="4" width="6" height="6" transform="rotate(45 130 7)" fill="#fce2c4" />
      <circle cx="96" cy="13" r="1.8" fill="#fce2c4" fillOpacity="0.8" />
      <circle cx="164" cy="13" r="1.8" fill="#fce2c4" fillOpacity="0.8" />
      <defs>
        <linearGradient id="uprofCrownGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fce2c4" stopOpacity="0" />
          <stop offset="50%" stopColor="#fce2c4" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#fce2c4" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  )
}

/* Ngọc bội tròn chạm rỗng đám mây ở góc trên bên trái bức trục treo (giống ảnh mẫu số 1) */
function JadeMedallion() {
  return (
    <svg className="uprof-jade-medallion" viewBox="0 0 54 54" fill="none" aria-hidden="true">
      <circle
        cx="27"
        cy="27"
        r="24"
        fill="url(#uprofJadeBg)"
        stroke="#fce2c4"
        strokeWidth="1.8"
      />
      <circle
        cx="27"
        cy="27"
        r="19"
        stroke="rgba(252, 226, 196, 0.55)"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      <path
        d="M17 29 C14 23 20 16 27 19 C33 14 40 21 36 28 C40 34 32 40 26 36 C20 39 14 34 17 29 Z"
        stroke="#fce2c4"
        strokeWidth="1.5"
        fill="rgba(252, 226, 196, 0.16)"
      />
      <circle cx="27" cy="27" r="3.2" fill="#fce2c4" />
      <defs>
        <linearGradient id="uprofJadeBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6a343d" />
          <stop offset="55%" stopColor="#3c181f" />
          <stop offset="100%" stopColor="#220b10" />
        </linearGradient>
      </defs>
    </svg>
  )
}

export default function UserProfileView({ loggedInUser, onLogout }) {
  const role = loggedInUser?.role || {}
  const initialProfile = loggedInUser?.profile || {}
  const isGuest = Boolean(role.isGuest)
  const isRoyal =
    role.id === 'hoang-that' || initialProfile.role === 'hoang-that'
  const registryLabel = isRoyal ? 'Hoàng Tịch' : 'Hộ Tịch'
  const isEmperor =
    role.id === 'hoang-de' ||
    initialProfile.role === 'hoang-de' ||
    (loggedInUser?.username && String(loggedInUser.username).toLowerCase().includes('hoang-de')) ||
    (loggedInUser?.username && String(loggedInUser.username).toLowerCase().includes('admin')) ||
    (initialProfile.rank_title && /thiên tử|hoàng đế|cửu ngũ/i.test(initialProfile.rank_title))
  const roleDefaults =
    ROLE_DEFAULT_ENDOWMENTS[initialProfile.role || role.id] ||
    ROLE_DEFAULT_ENDOWMENTS['nguoi-dan']

  // 4 Thông tin cốt lõi: Danh, Hiệu, Niên, Nơi ở (Nơi ở & Chức danh được phong sẵn ngay từ đầu khi cấp tài khoản)
  const [danh, setDanh] = useState(
    initialProfile.display_name || loggedInUser?.username || role.title || 'Vô Danh Khách'
  )
  const [hieu, setHieu] = useState(initialProfile.courtesy_name || '')
  const [nien, setNien] = useState(initialProfile.age_years || '')
  const [noiO, setNoiO] = useState(
    initialProfile.residence || roleDefaults.defaultResidence
  )
  const [chucDanhKhoiTao, setChucDanhKhoiTao] = useState(
    initialProfile.rank_title || roleDefaults.defaultOfficialTitle
  )

  // Một câu nói do User ghi vào
  const [userQuote, setUserQuote] = useState(
    initialProfile.user_quote || initialProfile.bio || ''
  )

  // Ảnh cuộn trục dọc bên trái (nếu người dùng muốn đổi tranh trục treo) & 4 hình ảnh chèn vào theo hình tròn
  const [scrollBannerImg, setScrollBannerImg] = useState(
    initialProfile.avatar_url || role.cardImg || '/media/the-nhap-cu-1.png'
  )
  const [circleImages, setCircleImages] = useState(() =>
    normalizeFourCircles(initialProfile.circle_images)
  )

  // Danh sách các Danh Hiệu Được Nhận (Từ hồ sơ được Admin cấp + từ 2 Bảng Phong Thần + từ bảng Duyệt Danh Hiệu)
  const [receivedTitles, setReceivedTitles] = useState([])
  const [selectedTitleFilter, setSelectedTitleFilter] = useState('all')
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')

  // =========================================================
  // ĐẶC QUYỀN HOÀNG ĐẾ: QUỸ THUẾ DÂN & ĐƠN TRÍCH RÚT
  // =========================================================
  const [taxVaultBalance, setTaxVaultBalance] = useState(0)
  const [emperorPetitions, setEmperorPetitions] = useState([])
  const [showWithdrawModal, setShowWithdrawModal] = useState(false)
  const [withdrawAmount, setWithdrawAmount] = useState('')
  const [withdrawReason, setWithdrawReason] = useState('')
  const [withdrawSubmitting, setWithdrawSubmitting] = useState(false)
  const [withdrawNotice, setWithdrawNotice] = useState(null)
  const [showPetitionsHistory, setShowPetitionsHistory] = useState(false)

  // Tải số dư Quỹ Thuế Dân và các đơn tấu trình nếu tài khoản là Hoàng Đế
  useEffect(() => {
    if (!isEmperor) return
    let active = true
    async function loadVault() {
      try {
        const bal = await fetchTaxVaultBalance()
        const pets = await fetchEmperorPetitions(loggedInUser?.username)
        if (active) {
          setTaxVaultBalance(bal)
          setEmperorPetitions(pets)
        }
      } catch (err) {
        console.warn('[UserProfileView] Lỗi tải quỹ thuế dân:', err.message)
      }
    }
    loadVault()
    return () => {
      active = false
    }
  }, [isEmperor, loggedInUser])

  const handleSubmitWithdrawPetition = async (e) => {
    e?.preventDefault?.()
    const amt = Math.max(0, parseInt(withdrawAmount, 10) || 0)
    if (amt <= 0) {
      setWithdrawNotice({ type: 'error', text: 'Vui lòng nhập số lượng ngân lượng muốn rút hợp lệ (> 0).' })
      return
    }
    if (amt > taxVaultBalance) {
      setWithdrawNotice({
        type: 'error',
        text: `Quỹ Thuế Dân hiện có ${taxVaultBalance.toLocaleString()} lượng, không đủ để trích rút ${amt.toLocaleString()} lượng!`,
      })
      return
    }
    if (!withdrawReason.trim()) {
      setWithdrawNotice({ type: 'error', text: 'Vui lòng ghi rõ lý do trình bày để dâng tấu trình lên Đài Quản Trị.' })
      return
    }

    setWithdrawSubmitting(true)
    setWithdrawNotice(null)
    try {
      const res = await submitWithdrawalPetition({
        emperorUsername: loggedInUser?.username || 'Hoàng Đế',
        emperorDisplayName: danh || 'Vua (Hoàng Đế)',
        amount: amt,
        reason: withdrawReason.trim(),
        authorId: initialProfile.id || null,
      })
      setTaxVaultBalance(res.newVaultBalance)
      const updatedPets = await fetchEmperorPetitions(loggedInUser?.username)
      setEmperorPetitions(updatedPets)
      setWithdrawAmount('')
      setWithdrawReason('')
      setWithdrawNotice({
        type: 'success',
        text: `Đã dâng tấu trình thành công! Hệ thống đã tự động khấu trừ -${amt.toLocaleString()} lượng khỏi Quỹ Thuế Dân. Đang chờ Đài Quản Trị phê chuẩn giải ngân vào tài khoản của bệ hạ.`,
      })
    } catch (err) {
      setWithdrawNotice({ type: 'error', text: err.message || 'Không thể dâng đơn' })
    } finally {
      setWithdrawSubmitting(false)
    }
  }

  // Tải thông tin mới nhất của tài khoản & các danh hiệu được nhận từ Supabase
  useEffect(() => {
    let isMounted = true
    async function loadFullProfileAndTitles() {
      const uname = loggedInUser?.username
      const titlesList = []

      const initialOfficialTitle =
        initialProfile.rank_title || roleDefaults.defaultOfficialTitle
      const initialResidence =
        initialProfile.residence || roleDefaults.defaultResidence

      // 1. Hai danh hiệu luôn được phong sẵn từ đầu: Chức Danh & Nơi Ở (ẨN / BỎ ĐỐI VỚI TÀI KHOẢN HOÀNG THƯỢNG)
      if (!isEmperor) {
        titlesList.push({
          id: 'init-official-title',
          title: `Chức Danh · ${initialOfficialTitle}`,
          source: `Sắc Phong ${registryLabel} Khởi Tạo`,
          note: `Chức danh chính thức được Đài Quản Trị ban phong từ khi lập ấn tín ${registryLabel}.`,
          variant: 'board-1',
        })

        titlesList.push({
          id: 'init-residence-title',
          title: `Nơi Ở · ${initialResidence}`,
          source: `Ban Cấp Dinh Thự · ${registryLabel}`,
          note: `Nơi cư ngụ / dinh thự được chỉ định chính thức từ khi nhập thành.`,
          variant: 'board-1',
        })
      }

      if (!uname || isGuest) {
        if (isMounted) setReceivedTitles(titlesList)
        return
      }

      try {
        const [profRows, phongThanRows, approvalRows] = await Promise.all([
          supabaseFetch('profiles', {
            method: 'GET',
            query: `username=ilike.${encodeURIComponent(uname)}&select=*`,
          }),
          supabaseFetch('phong_than_nominations', {
            method: 'GET',
            query: `status=eq.approved&or=(username.ilike.${encodeURIComponent(uname)},partner_username.ilike.${encodeURIComponent(uname)},display_name.ilike.${encodeURIComponent(uname)})&select=*`,
          }).catch(() => []),
          supabaseFetch('title_approvals', {
            method: 'GET',
            query: `username=ilike.${encodeURIComponent(uname)}&status=eq.approved&select=*`,
          }).catch(() => []),
        ])

        if (!isMounted) return

        if (Array.isArray(profRows) && profRows.length > 0) {
          const fresh = profRows[0]
          const freshDefaults =
            ROLE_DEFAULT_ENDOWMENTS[fresh.role || role.id] || roleDefaults
          const freshRegLabel = fresh.role === 'hoang-that' ? 'Hoàng Tịch' : 'Hộ Tịch'
          const freshOfficial = fresh.rank_title || freshDefaults.defaultOfficialTitle
          const freshRes = fresh.residence || freshDefaults.defaultResidence

          setDanh(fresh.display_name || fresh.username || danh)
          setHieu(fresh.courtesy_name || '')
          setNien(fresh.age_years || '')
          setNoiO(freshRes)
          setChucDanhKhoiTao(freshOfficial)
          setUserQuote(fresh.user_quote || fresh.bio || '')
          if (fresh.avatar_url) setScrollBannerImg(fresh.avatar_url)
          setCircleImages(normalizeFourCircles(fresh.circle_images))

          // Cập nhật lại 2 tag danh hiệu phong từ đầu (Chức Danh & Nơi Ở) nếu không phải Hoàng Thượng
          const freshIsEmperor =
            isEmperor ||
            fresh.role === 'hoang-de' ||
            (fresh.username && String(fresh.username).toLowerCase().includes('hoang-de')) ||
            (fresh.username && String(fresh.username).toLowerCase().includes('admin')) ||
            (fresh.rank_title && /thiên tử|hoàng đế|cửu ngũ/i.test(fresh.rank_title))

          if (!freshIsEmperor) {
            const offIdx = titlesList.findIndex((t) => t.id === 'init-official-title')
            const resIdx = titlesList.findIndex((t) => t.id === 'init-residence-title')
            if (offIdx !== -1) {
              titlesList[offIdx] = {
                id: 'init-official-title',
                title: `Chức Danh · ${freshOfficial}`,
                source: `Sắc Phong ${freshRegLabel} Khởi Tạo`,
                note: `Chức danh chính thức được Đài Quản Trị ban phong từ khi lập ấn tín ${freshRegLabel}.`,
                variant: 'board-1',
              }
            }
            if (resIdx !== -1) {
              titlesList[resIdx] = {
                id: 'init-residence-title',
                title: `Nơi Ở · ${freshRes}`,
                source: `Ban Cấp Dinh Thự · ${freshRegLabel}`,
                note: `Nơi cư ngụ / dinh thự được chỉ định chính thức từ khi nhập thành.`,
                variant: 'board-1',
              }
            }
          }
        }

        // 2. Các danh hiệu nhận được từ 2 Bảng Phong Thần (Bảng 1 dùng màu sáng bảng trên, Bảng 2 dùng màu trầm tối hơn)
        if (Array.isArray(phongThanRows)) {
          phongThanRows.forEach((pt) => {
            const slotName =
              ['Đệ Nhất', 'Đệ Nhị', 'Đệ Tam', 'Đệ Tứ'][(Number(pt.slot_order) || 1) - 1] ||
              'Đệ Nhất'
            const isBoard2 =
              pt.board_id === 'bang-2' || BOARD_2_CATEGORIES.includes(pt.category_id)
            titlesList.push({
              id: `pt-${pt.id}`,
              title: `${pt.category_title} · ${slotName}`,
              source: pt.board_title || (isBoard2 ? 'Bảng Phong Thần II' : 'Bảng Phong Thần I'),
              note: pt.admin_public_note || '',
              variant: isBoard2 ? 'board-2' : 'board-1',
            })
          })
        }

        // 3. Các danh hiệu được duyệt thêm trong bảng title_approvals
        if (Array.isArray(approvalRows)) {
          approvalRows.forEach((ap) => {
            const combined = ap.proposed_rank
              ? `${ap.proposed_title} · ${ap.proposed_rank}`
              : ap.proposed_title
            if (combined && !titlesList.some((t) => t.title === combined)) {
              titlesList.push({
                id: `ap-${ap.id}`,
                title: combined,
                source: 'Lại Bộ Tuyển Phong',
                variant: detectTitleBoardVariant(combined),
              })
            }
          })
        }

        setReceivedTitles(titlesList)
      } catch (err) {
        console.warn('[UserProfileView] Lỗi tải hồ sơ:', err.message)
      }
    }

    loadFullProfileAndTitles()
    return () => {
      isMounted = false
    }
  }, [loggedInUser])

  // Chọn ảnh chèn vào 1 trong 4 khung hình tròn
  const handleSelectCircleImage = (slotIdx, file) => {
    if (!file) return
    readCompressedImage(file, 520, (dataUrl) => {
      setCircleImages((prev) => {
        const next = [...prev]
        next[slotIdx] = dataUrl
        return next
      })
      setSaveMessage('')
    })
  }

  const handleRemoveCircleImage = (slotIdx) => {
    setCircleImages((prev) => {
      const next = [...prev]
      next[slotIdx] = ''
      return next
    })
    setSaveMessage('')
  }

  // Chọn ảnh cho cuộn tranh treo dọc bên trái (tự động lưu ngay lên Supabase)
  const handleSelectScrollBanner = (file) => {
    if (!file) return
    readCompressedImage(file, 720, async (dataUrl) => {
      setScrollBannerImg(dataUrl)
      if (!isGuest && (initialProfile.id || loggedInUser?.username)) {
        try {
          const query = initialProfile.id
            ? `id=eq.${encodeURIComponent(initialProfile.id)}`
            : `username=ilike.${encodeURIComponent(loggedInUser.username)}`
          await supabaseFetch('profiles', {
            method: 'PATCH',
            query,
            body: { avatar_url: dataUrl },
          })
        } catch (err) {
          console.warn('[AutoSaveBanner]', err.message)
        }
      }
    })
  }

  // Lưu Danh, Hiệu, Niên và Câu nói của User lên Supabase
  const handleAutoSaveProfile = async (showNotice = false) => {
    if (saving || isGuest) return
    if (!initialProfile.id && !loggedInUser?.username) return

    setSaving(true)
    if (showNotice === true) setSaveMessage('')
    const cleanDanh = danh.trim() || loggedInUser?.username || role.title
    const cleanHieu = hieu.trim()
    const cleanNien = nien.trim()
    const cleanNoiO = noiO.trim()
    const cleanQuote = userQuote.trim()

    try {
      const query = initialProfile.id
        ? `id=eq.${encodeURIComponent(initialProfile.id)}`
        : `username=ilike.${encodeURIComponent(loggedInUser.username)}`

      await supabaseFetch('profiles', {
        method: 'PATCH',
        query,
        body: {
          display_name: cleanDanh,
          courtesy_name: cleanHieu,
          age_years: cleanNien,
          residence: cleanNoiO,
          user_quote: cleanQuote,
          avatar_url: scrollBannerImg,
        },
      })

      if (showNotice === true) {
        setSaveMessage('Đã lưu thay đổi!')
        recordUserActivity({
          username: loggedInUser.username,
          displayName: cleanDanh,
          roleId: role.id,
          roleTitle: role.title,
          category: USER_ACTIVITY_CATEGORIES.STORAGE_USAGE.id,
          actionDetail: `Thành viên "${cleanDanh}" lưu thay đổi ${registryLabel} Tứ Mục (Danh: ${cleanDanh}, Hiệu: ${cleanHieu || '--'}, Niên: ${cleanNien || '--'})`,
        })
      }
    } catch (err) {
      if (showNotice === true) {
        setSaveMessage(`Không thể lưu: ${err.message}`)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="uprof-dossier-wrap">
      <div className="uprof-dossier-board">
        {/* =========================================================
            CỘT TRÁI: TRỤC TRANH TREO CỔ PHONG & NGỌC BỘI (GIỐNG ẢNH MẪU SỐ 1)
            ========================================================= */}
        <aside className="uprof-left-scroll-col">
          <JadeMedallion />

          {/* Thẻ lụa dọc bên mép trái trục tranh */}
          <div className="uprof-vertical-silk-tag" aria-hidden="true">
            <span className="uprof-silk-tag-text">{registryLabel}</span>
          </div>

          {/* Trục tranh treo dọc (có dây treo tam giác trên đỉnh, Thiên Trục, mặt tranh & Địa Trục) */}
          <div className="uprof-hanging-scroll">
            <div className="uprof-scroll-cord" aria-hidden="true">
              <span className="uprof-scroll-nail" />
            </div>

            <div className="uprof-scroll-rod uprof-scroll-rod--top" aria-hidden="true">
              <span className="uprof-scroll-rod-cap" />
              <span className="uprof-scroll-rod-bar" />
              <span className="uprof-scroll-rod-cap" />
            </div>

            <label
              className="uprof-scroll-painting"
              title="Nhấn để đổi họa đồ cuộn tranh dọc"
            >
              <img
                src={scrollBannerImg}
                alt={danh}
                className="uprof-scroll-painting-img"
              />
              <div className="uprof-scroll-painting-overlay">
                <span>🖼 Đổi tranh trục</span>
              </div>
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  handleSelectScrollBanner(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </label>

            <div className="uprof-scroll-rod uprof-scroll-rod--bottom" aria-hidden="true">
              <span className="uprof-scroll-rod-cap" />
              <span className="uprof-scroll-rod-bar" />
              <span className="uprof-scroll-rod-cap" />
            </div>
          </div>
        </aside>

        {/* =========================================================
            CỘT PHẢI: DANH · HIỆU · NIÊN · NƠI Ở, CÂU NÓI CỦA USER,
            CÁC DANH HIỆU ĐƯỢC NHẬN & 4 HÌNH ẢNH CHÈN THEO HÌNH TRÒN
            ========================================================= */}
        <div className="uprof-right-main-col">
          {/* 1. Đầu trang: Đã bỏ huy hiệu "Hoàng Tịch · Người Hoàng Thất | Ấn tín",
                 đưa phần chữ Danh (Tên) lên cao nhất và trang trí kim tuyến cổ phong */}
          <header className="uprof-hero-header">
            <div className="uprof-grand-name-block">
              <GoldenTitleCrown />
              <span className="uprof-grand-kicker">
                ✦ {registryLabel} · {role.title || 'Danh Sĩ Kinh Kỳ'} ✦
              </span>

              <div className="uprof-grand-name-row">
                <span className="uprof-name-wing uprof-name-wing--left" aria-hidden="true" />
                <h1 className="uprof-grand-name">{danh || 'Vô Danh'}</h1>
                <span className="uprof-name-wing uprof-name-wing--right" aria-hidden="true" />
              </div>

              <GoldenTitleUnderbar />

              <span className="uprof-grand-sub">
                {hieu
                  ? `Tự / Hiệu: ${hieu}`
                  : `Thiên Khuyết Niệm Mặc · Sổ Bộ ${registryLabel}`}
              </span>
            </div>

            {/* Một câu nói do User tự ghi vào (tự động lưu khi rời ô hoặc nhấn Enter) */}
            <div className="uprof-quote-box">
              <span className="uprof-quote-mark" aria-hidden="true">“</span>
              <input
                type="text"
                className="uprof-quote-input"
                placeholder="Ghi một câu nói tâm đắc hoặc lời tự bạch của bạn tại đây..."
                value={userQuote}
                onChange={(e) => setUserQuote(e.target.value)}
                onBlur={handleAutoSaveProfile}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur()
                }}
              />
              <span className="uprof-quote-mark" aria-hidden="true">”</span>
            </div>
          </header>

          {/* =========================================================
              ĐẶC QUYỀN HOÀNG ĐẾ: Ô HIỂN THỊ QUỸ THUẾ DÂN & ĐƠN TRÍCH RÚT
              ========================================================= */}
          {isEmperor && (
            <section className="uprof-emperor-tax-vault" aria-label="Quỹ Thuế Dân Triều Đình">
              <div className="uprof-emperor-tax-inner">
                <div className="uprof-emperor-tax-left">
                  <span className="uprof-emperor-tax-kicker">✦ ĐẶC QUYỀN THIÊN TỬ · THỐNG QUẢN QUỐC KHỐ ✦</span>
                  <h2 className="uprof-emperor-tax-title">Quỹ Thuế Dân Triều Đình</h2>
                  <p className="uprof-emperor-tax-desc">
                    Số tiền thuế tích lũy từ bách tính và tiền thặng dư ngân khố. Khi cần chi tiêu quốc sự, bệ hạ dâng đơn trình bày lý do, hệ thống sẽ tự động trừ vào quỹ Thuế Dân này. Sau khi Admin phê chuẩn, tiền sẽ chuyển thẳng vào tài khoản của Bệ Hạ.
                  </p>
                </div>

                <div className="uprof-emperor-tax-right">
                  <span className="uprof-emperor-tax-label">SỐ DƯ THUẾ DÂN HIỆN CÓ</span>
                  <strong className="uprof-emperor-tax-number">
                    {taxVaultBalance.toLocaleString()} lượng
                  </strong>
                  <div className="uprof-emperor-tax-actions">
                    <button
                      type="button"
                      className="uprof-tax-withdraw-btn"
                      onClick={() => {
                        setWithdrawNotice(null)
                        setShowWithdrawModal(true)
                      }}
                    >
                      ✦ Làm Đơn Trích Rút Thuế Dân
                    </button>
                    {emperorPetitions.length > 0 && (
                      <button
                        type="button"
                        className="uprof-tax-history-toggle-btn"
                        onClick={() => setShowPetitionsHistory((v) => !v)}
                      >
                        {showPetitionsHistory ? 'Thu gọn đơn' : `Xem các đơn đã dâng (${emperorPetitions.length})`}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* DANH SÁCH CÁC ĐƠN ĐÃ DÂNG CỦA HOÀNG ĐẾ */}
              {showPetitionsHistory && emperorPetitions.length > 0 && (
                <div className="uprof-petitions-history-wrap">
                  <h3 className="uprof-petitions-history-title">Sổ Bộ Các Đơn Tấu Trình Của Bệ Hạ</h3>
                  <div className="uprof-petitions-history-list">
                    {emperorPetitions.map((pet) => {
                      let amt = 0
                      let reason = pet.summary || ''
                      try {
                        const p = JSON.parse(pet.content)
                        if (p.amount) amt = p.amount
                        if (p.reason) reason = p.reason
                      } catch {
                        const m = pet.title.match(/(\d+[\d.,]*)/)
                        if (m) amt = parseInt(m[1].replace(/[.,]/g, ''), 10)
                      }
                      return (
                        <div key={pet.id} className="uprof-petition-item">
                          <div className="uprof-petition-item-top">
                            <span className="uprof-petition-item-time">
                              {pet.created_at ? new Date(pet.created_at).toLocaleString('vi-VN') : '--'}
                            </span>
                            <span className={`uprof-petition-status uprof-petition-status--${pet.status}`}>
                              {pet.status === 'pending' && '⏳ Chờ Phê Chuẩn (Đã trừ quỹ)'}
                              {pet.status === 'approved' && '✓ Đã Phê Chuẩn (Tiền đã vào tài khoản)'}
                              {pet.status === 'rejected' && '✕ Đã Bị Bác Bỏ (Đã hoàn lại quỹ)'}
                            </span>
                          </div>
                          <div className="uprof-petition-item-body">
                            <strong className="uprof-petition-item-amount">+{amt.toLocaleString()} lượng</strong>
                            <span className="uprof-petition-item-reason">“{reason || 'Không ghi lý do'}”</span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* 2. Khung thông tin trong suốt:
                 - Ô bên trái: 4 thông tin bắt buộc (DANH · HIỆU · NIÊN · NƠI Ở)
                 - Ô bên phải: CÁC DANH HIỆU ĐƯỢC NHẬN */}
          <div className="uprof-info-grid">
            {/* Ô 1: DANH · HIỆU · NIÊN · NƠI Ở */}
            <section className="uprof-glass-panel" aria-label="Thông tin Danh Hiệu Niên Nơi ở">
              <header className="uprof-panel-head">
                <span className="uprof-panel-diamond" aria-hidden="true" />
                <h2 className="uprof-panel-title">{registryLabel} Tứ Mục</h2>
                <span className="uprof-panel-sub">Danh · Hiệu · Niên · Nơi Ở</span>
              </header>

              <div className="uprof-four-fields">
                <label className="uprof-field-row">
                  <span className="uprof-field-key">Danh</span>
                  <input
                    type="text"
                    className="uprof-field-input"
                    placeholder="Nhập Danh (Tên nhập vai)..."
                    value={danh}
                    onChange={(e) => setDanh(e.target.value)}
                    onBlur={handleAutoSaveProfile}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur()
                    }}
                  />
                </label>

                <label className="uprof-field-row">
                  <span className="uprof-field-key">Hiệu</span>
                  <input
                    type="text"
                    className="uprof-field-input"
                    placeholder="Nhập Hiệu / Tự..."
                    value={hieu}
                    onChange={(e) => setHieu(e.target.value)}
                    onBlur={handleAutoSaveProfile}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur()
                    }}
                  />
                </label>

                <label className="uprof-field-row">
                  <span className="uprof-field-key">Niên</span>
                  <input
                    type="text"
                    className="uprof-field-input"
                    placeholder="Nhập Niên (Tuổi / Niên kỷ)..."
                    value={nien}
                    onChange={(e) => setNien(e.target.value)}
                    onBlur={handleAutoSaveProfile}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur()
                    }}
                  />
                </label>

                <label className="uprof-field-row">
                  <span className="uprof-field-key">Nơi ở</span>
                  <input
                    type="text"
                    className="uprof-field-input"
                    value={noiO}
                    readOnly
                    title={`Nơi ở được Đài Quản Trị phong sẵn từ đầu theo ${registryLabel}`}
                  />
                </label>

                <div className="uprof-four-actions">
                  <button
                    type="button"
                    className="uprof-save-changes-btn"
                    onClick={() => handleAutoSaveProfile(true)}
                    disabled={saving}
                  >
                    {saving ? 'Đang lưu...' : '✦ Lưu thay đổi'}
                  </button>
                  {saveMessage && (
                    <span className="uprof-inline-saved">{saveMessage}</span>
                  )}
                </div>
              </div>
            </section>

            {/* Ô 2: CÁC DANH HIỆU ĐƯỢC NHẬN */}
            <section className="uprof-glass-panel" aria-label="Các danh hiệu được nhận">
              <header className="uprof-panel-head">
                <span className="uprof-panel-diamond" aria-hidden="true" />
                <h2 className="uprof-panel-title">Danh Hiệu Được Nhận</h2>
                <span className="uprof-panel-sub">Sắc phong từ Đài Quản Trị & Bảng Phong Thần</span>
              </header>

              <div className="uprof-titles-vault">
                {receivedTitles.length === 0 ? (
                  <p className="uprof-titles-empty">
                    Chưa có danh hiệu sắc phong nào. Khi được Đài Quản Trị phê chuẩn hoặc ghi danh trên Bảng Phong Thần, ấn hiệu sẽ tự động xuất hiện tại đây.
                  </p>
                ) : (
                  <>
                    {/* Cột thả xuống lựa chọn danh hiệu sắc phong */}
                    <div className="uprof-title-dropdown-row">
                      <div className="uprof-title-select-wrap">
                        <select
                          className="uprof-title-select"
                          value={selectedTitleFilter}
                          onChange={(e) => setSelectedTitleFilter(e.target.value)}
                          aria-label="Cột thả xuống lựa chọn danh hiệu"
                        >
                          <option value="all">
                            ✦ Mở rộng toàn bộ danh hiệu ({receivedTitles.length})
                          </option>
                          {receivedTitles.map((item, idx) => (
                            <option key={item.id || idx} value={item.id}>
                              {idx + 1}. {item.title} [{item.source}]
                            </option>
                          ))}
                        </select>
                        <span className="uprof-title-select-chevron" aria-hidden="true">▾</span>
                      </div>
                    </div>

                    <div className="uprof-titles-list">
                      {(selectedTitleFilter === 'all'
                        ? receivedTitles
                        : receivedTitles.filter((t) => String(t.id) === String(selectedTitleFilter))
                      ).map((item) => {
                        const isBoard2 = item.variant === 'board-2'
                        return (
                          <article
                            key={item.id}
                            className={`uprof-ancient-tag ${
                              isBoard2
                                ? 'uprof-ancient-tag--board-2'
                                : 'uprof-ancient-tag--board-1'
                            }`}
                          >
                            {/* Hoa văn sóng cuộn & bọt sóng cổ phong chìm trong nền tag (giống ảnh mẫu bảng màu) */}
                            <AncientWaveTagArt />

                            {/* 4 góc hoa văn khung lệnh bài cổ trang */}
                            <TagCornerFiligree className="uprof-tag-corner uprof-tag-corner--tl" />
                            <TagCornerFiligree className="uprof-tag-corner uprof-tag-corner--tr" />
                            <TagCornerFiligree className="uprof-tag-corner uprof-tag-corner--bl" />
                            <TagCornerFiligree className="uprof-tag-corner uprof-tag-corner--br" />

                            <div className="uprof-ancient-tag-inner">
                              <div className="uprof-ancient-tag-seal" aria-hidden="true">
                                <span>{isBoard2 ? 'ẤN' : 'LỆNH'}</span>
                              </div>

                              <div className="uprof-ancient-tag-content">
                                <div className="uprof-ancient-tag-top">
                                  <strong className="uprof-ancient-tag-title">
                                    {item.title}
                                  </strong>
                                  <span className="uprof-ancient-tag-source">
                                    {item.source}
                                  </span>
                                </div>

                                {item.note ? (
                                  <p className="uprof-ancient-tag-note">
                                    “{item.note}”
                                  </p>
                                ) : null}
                              </div>
                            </div>
                          </article>
                        )
                      })}
                    </div>
                  </>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* =========================================================
          MODAL DÂNG TẤU TRÌNH TRÍCH RÚT QUỸ THUẾ DÂN
          ========================================================= */}
      {showWithdrawModal && (
        <div
          className="uprof-modal-backdrop"
          onClick={() => !withdrawSubmitting && setShowWithdrawModal(false)}
        >
          <div className="uprof-withdraw-modal" onClick={(e) => e.stopPropagation()}>
            <div className="uprof-withdraw-modal-head">
              <span className="uprof-panel-diamond" aria-hidden="true" />
              <h2 className="uprof-withdraw-modal-title">DÂNG TẤU TRÌNH · TRÍCH RÚT THUẾ DÂN</h2>
              <span className="uprof-panel-diamond" aria-hidden="true" />
            </div>

            <p className="uprof-withdraw-modal-hint">
              Số dư Quỹ Thuế Dân hiện có: <strong style={{ color: '#ffe6a3' }}>{taxVaultBalance.toLocaleString()} lượng</strong>.<br />
              Hệ thống sẽ <strong>tự động trừ ngay</strong> số tiền này khỏi Quỹ Thuế Dân khi Bệ Hạ gửi đơn. Khi Đài Quản Trị phê chuẩn, số tiền sẽ chuyển thẳng vào tài khoản của Bệ Hạ.
            </p>

            {withdrawNotice && (
              <div className={`uprof-withdraw-alert uprof-withdraw-alert--${withdrawNotice.type}`}>
                {withdrawNotice.text}
              </div>
            )}

            <form onSubmit={handleSubmitWithdrawPetition} className="uprof-withdraw-form">
              <label className="uprof-withdraw-label">
                <span>Số Lượng Muốn Rút (Lượng bạc) *</span>
                <input
                  type="number"
                  min="1"
                  max={taxVaultBalance}
                  className="uprof-withdraw-input"
                  placeholder={`Tối đa: ${taxVaultBalance.toLocaleString()} lượng...`}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  required
                  disabled={withdrawSubmitting}
                />
              </label>

              <label className="uprof-withdraw-label">
                <span>Trình Bày Lý Do Rút Tiền *</span>
                <textarea
                  rows="3"
                  className="uprof-withdraw-textarea"
                  placeholder="Ghi rõ lý do chi tiêu quốc sự, tu tạo cung thất, ủy lạo quân sĩ, chi tiêu đại điển..."
                  value={withdrawReason}
                  onChange={(e) => setWithdrawReason(e.target.value)}
                  required
                  disabled={withdrawSubmitting}
                />
              </label>

              <div className="uprof-withdraw-actions">
                <button
                  type="button"
                  className="uprof-withdraw-btn-cancel"
                  onClick={() => setShowWithdrawModal(false)}
                  disabled={withdrawSubmitting}
                >
                  Hủy Bỏ
                </button>
                <button
                  type="submit"
                  className="uprof-withdraw-btn-submit"
                  disabled={withdrawSubmitting || !withdrawAmount || !withdrawReason.trim()}
                >
                  {withdrawSubmitting
                    ? 'Đang dâng tấu trình & khấu trừ...'
                    : `✦ Dâng Đơn Trích Rút (-${(parseInt(withdrawAmount, 10) || 0).toLocaleString()} lượng)`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
