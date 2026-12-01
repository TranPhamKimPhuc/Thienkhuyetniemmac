import { useEffect, useState } from 'react'
import { apiRequest } from '../services/api'
import { supabaseFetch } from '../services/supabase'
import { recordAdminActivity, formatActivityDateTime } from '../services/activityLog'
import './AccountGrantSection.css'

/* Thân phận dành cho User theo Quy Chế Kinh Tế */
export const USER_ROLE_OPTIONS = [
  {
    id: 'hoang-de',
    label: '00 · Vua / Hoàng Đế (Khởi tạo: 50.000 · Tháng: 20.000 · Thuế: 5.000 · Đất: 100 mẫu)',
    defaultRank: 'Cửu Ngũ Chí Tôn · Thiên Tử',
    defaultResidence: 'Dưỡng Tâm Điện · Cung Cấm',
    initialSilver: 50000,
    monthlySalary: 20000,
    taxAmount: 5000,
    landAcres: 100,
    weeklyLandYield: 1000,
    isEmperor: true,
  },
  {
    id: 'hoang-that',
    label: '01 · Hoàng Thất (Khởi tạo: 20.000 lượng · Tháng: 10.000 · Thuế: 3.500 · Đất: 50 mẫu)',
    defaultRank: 'Hoàng Thất Đích Hệ · Chính Nhất Phẩm',
    defaultResidence: 'Đông Cung · Cửu Trùng Hoàng Thành',
    initialSilver: 20000,
    monthlySalary: 10000,
    taxAmount: 3500,
    landAcres: 50,
    weeklyLandYield: 500,
  },
  {
    id: 'quan-trieu-dinh',
    label: '02 · Quan Lại - Không thuộc Thế gia (Khởi tạo: 10.000 lượng · Tháng: 5.000 · Thuế: 1.500 · Đất: 20 mẫu)',
    defaultRank: 'Chính Tam Phẩm Thượng Thư',
    defaultResidence: 'Thượng Thư Tỉnh Nha Môn',
    initialSilver: 10000,
    monthlySalary: 5000,
    taxAmount: 1500,
    landAcres: 20,
    weeklyLandYield: 200,
  },
  {
    id: 'the-gia',
    label: '03 · Thế Gia (Khởi tạo: 10.000 lượng · Tháng: 5.000 · Thuế: 1.500 · Đất: 20 mẫu)',
    defaultRank: 'Thế Gia Danh Môn Đích Tử',
    defaultResidence: 'Thanh Vân Sơn Trang',
    initialSilver: 10000,
    monthlySalary: 5000,
    taxAmount: 1500,
    landAcres: 20,
    weeklyLandYield: 200,
  },
  {
    id: 'the-gia-quan-lai',
    label: '03b · Quan Lại Thuộc Thế Gia (Khởi tạo: 10.000 lượng · Tháng: 5.000 + 2.000 thưởng quan · Thuế: 1.500 · Đất: 20 mẫu)',
    defaultRank: 'Thế Gia Quan Lại · Danh Môn Xuất Thân',
    defaultResidence: 'Thanh Vân Sơn Trang',
    initialSilver: 10000,
    monthlySalary: 5000,
    officialBonus: 2000,
    taxAmount: 1500,
    landAcres: 20,
    weeklyLandYield: 200,
  },
  {
    id: 'nguoi-dan',
    label: '04 · Dân Buôn / Dân Thường (Khởi tạo: 5.000 lượng · Tháng: 2.500 · Thuế: 300 · Đất: 2 mẫu)',
    defaultRank: 'Lương Dân Kinh Kỳ · Phú Thương',
    defaultResidence: 'Chu Tước Phường · Đông Thị',
    initialSilver: 5000,
    monthlySalary: 2500,
    taxAmount: 300,
    landAcres: 2,
    weeklyLandYield: 20,
  },
  {
    id: 'khach-quan',
    label: '05 · Khách Quan Ghé Thăm',
    defaultRank: 'Vân Du Khách Quan',
    defaultResidence: 'Dịch Trạm Trường An',
    initialSilver: 0,
    monthlySalary: 0,
    taxAmount: 0,
    landAcres: 0,
    weeklyLandYield: 0,
  },
]

/* 2 BẢNG PHONG THẦN & 6 MỤC CHÍNH (LẤY TỪ MẠNG XÃ HỘI QUA ĐỂ ADMIN DUYỆT & CẤP THẺ TẶNG CHO USER) */
export const PHONG_THAN_BOARDS = [
  {
    id: 'bang-1',
    title: 'Bảng Phong Thần I · Nhã Phong Đài',
    subtitle: 'Tứ Đại Danh Cảnh · Thiên Tác Chi Hợp · Văn Đàn Tứ Kiệt',
    categories: [
      {
        id: 'tu-dai-danh-canh',
        order: '01',
        title: 'Tứ Đại Danh Cảnh',
        badgeCard: 'Thẻ Phong Thần · Tứ Đại Danh Cảnh',
        criteria: '4 tuyệt cảnh / nhân vật có điển tích phong nhã chấn động kinh kỳ do QTV hoặc thành viên đề xuất',
        defaultTrigger: 'Điển tích thuyết phục do QTV ghi nhận trên Mạng Xã Hội',
      },
      {
        id: 'thien-tac-chi-hop',
        order: '02',
        title: 'Thiên Tác Chi Hợp',
        badgeCard: 'Thẻ Phong Thần · Thiên Tác Chi Hợp',
        criteria: '4 cặp đôi yêu thích đề xuất theo tháng, được thành viên bình chọn trên Mạng Xã Hội và Admin xét vào bảng',
        defaultTrigger: 'Cặp đôi được bình chọn cao nhất theo tháng trên Mạng Xã Hội',
        isCouple: true,
      },
      {
        id: 'van-dan-tu-kiet',
        order: '03',
        title: 'Văn Đàn Tứ Kiệt',
        badgeCard: 'Thẻ Phong Thần · Văn Đàn Tứ Kiệt',
        criteria: 'Xét trên tiêu chí mua sách quá nhiều, thi phú xuất chúng hoặc được thành viên bình chọn và Admin xét vào bảng',
        defaultTrigger: 'Mua sách quá nhiều & được bình chọn văn tài trên Mạng Xã Hội',
      },
      {
        id: 'phu-gia-dich-quoc',
        order: '04',
        title: 'Phú Giả Địch Quốc',
        badgeCard: 'Thẻ Phong Thần · Phú Giả Địch Quốc',
        criteria: '4 người có số tiền (Ngân Lượng) nhiều nhất trong Ngân Khố được tự động xếp hạng lên Bảng Phong Thần I',
        defaultTrigger: 'Xếp hạng Top 4 tài khoản có số tiền nhiều nhất tại Quốc Khố',
      },
    ],
  },
  {
    id: 'bang-2',
    title: 'Bảng Phong Thần II · Kỳ Nhân Các',
    subtitle: 'Tứ Hung · Phong Nguyệt Tứ Công Tử · Túy Sinh Mộng Tử',
    categories: [
      {
        id: 'tu-hung',
        order: '04',
        title: 'Tứ Hung',
        badgeCard: 'Thẻ Phong Thần · Tứ Hung',
        criteria: '4 nhân vật có điển tích uy chấn hoặc hành trạng khét tiếng được Admin trực tiếp xét và đưa lên bảng',
        defaultTrigger: 'Điển tích khét tiếng do QTV xét duyệt đưa lên Bảng Phong Thần',
      },
      {
        id: 'phong-nguyet-tu-cong-tu',
        order: '05',
        title: 'Phong Nguyệt Tứ Công Tử',
        badgeCard: 'Thẻ Phong Thần · Phong Nguyệt Tứ Công Tử',
        criteria: 'Admin lựa chọn xét từ bình chọn của thành viên hoặc tiêu tiền quá nhiều nơi phố thị phồn hoa',
        defaultTrigger: 'Tiêu tiền quá nhiều & được thành viên bình chọn trên Mạng Xã Hội',
      },
      {
        id: 'tuy-sinh-mong-tu',
        order: '06',
        title: 'Túy Sinh Mộng Tử',
        badgeCard: 'Thẻ Phong Thần · Túy Sinh Mộng Tử',
        criteria: 'Admin nhập từ bình chọn của thành viên hoặc thành viên mua rượu quá nhiều tại tửu lâu',
        defaultTrigger: 'Mua rượu quá nhiều & được bình chọn cao trên Mạng Xã Hội',
      },
    ],
  },
]

export const ALL_PHONG_THAN_CATEGORIES = PHONG_THAN_BOARDS.flatMap((b) =>
  b.categories.map((c) => ({
    ...c,
    boardId: b.id,
    boardTitle: b.title,
  }))
)

export const TRIGGER_REASON_PRESETS = [
  'Tiêu tiền quá nhiều tại Đông Thị & Tây Thị (Tự động đề xuất từ Mạng Xã Hội)',
  'Mua rượu quá nhiều tại Tửu Lâu (Tự động đề xuất từ Mạng Xã Hội)',
  'Mua sách quá nhiều tại Thư Các (Tự động đề xuất từ Mạng Xã Hội)',
  'Điển tích nhập vai thuyết phục do Quản Trị Viên đề cử',
  'Đứng đầu bình chọn tháng của thành viên trên Mạng Xã Hội',
]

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

function getRoleLabel(roleId, profile = null) {
  if (profile && isEmperorProfile(profile)) {
    return '00 · Vua / Hoàng Đế'
  }
  const found = USER_ROLE_OPTIONS.find((r) => r.id === roleId)
  return found ? found.label.replace(/^\d+\s*·\s*/, '') : roleId
}

function getCategoryMeta(catId) {
  return (
    ALL_PHONG_THAN_CATEGORIES.find((c) => c.id === catId) ||
    ALL_PHONG_THAN_CATEGORIES[0]
  )
}

/* Hoa văn góc cổ phong trang nhã cho sổ bộ */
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

export default function AccountGrantSection({
  currentAdmin,
  activeBranch = 'dang-ky-tai-khoan',
  onActivityLogged,
}) {
  // Danh sách tài khoản thành viên bên User
  const [userProfiles, setUserProfiles] = useState([])
  // Danh sách Thế gia & Lịch sử đổi gia chủ
  const [clans, setClans] = useState([])
  const [clanHeadHistory, setClanHeadHistory] = useState([])
  // Danh sách đề xuất & vị trí trên 2 Bảng Phong Thần
  const [nominations, setNominations] = useState([])
  const [loading, setLoading] = useState(true)

  // Form Nhánh 1: Đăng ký tài khoản cho User
  const [regUsername, setRegUsername] = useState('')
  const [regPassword, setRegPassword] = useState('123456')
  const [regDisplayName, setRegDisplayName] = useState('')
  const [regRole, setRegRole] = useState('hoang-that')
  const [regClanId, setRegClanId] = useState('')
  const [regIsClanHead, setRegIsClanHead] = useState(false)
  const [regReplaceHead, setRegReplaceHead] = useState(false)

  const [regRankTitle, setRegRankTitle] = useState('')
  const [regResidence, setRegResidence] = useState('')
  const [regStatusMsg, setRegStatusMsg] = useState(null)
  const [submittingReg, setSubmittingReg] = useState(false)

  // Quản lý Thế Gia & Đổi Gia Chủ
  const [manageClanId, setManageClanId] = useState('')
  const [manageNewHeadId, setManageNewHeadId] = useState('')
  const [manageHeadNote, setManageHeadNote] = useState('')
  const [assignProfileId, setAssignProfileId] = useState('')
  const [assignClanId, setAssignClanId] = useState('')
  const [clanStatusMsg, setClanStatusMsg] = useState(null)
  const [submittingClan, setSubmittingClan] = useState(false)

  // Form Nhánh 2: Duyệt danh hiệu từ 2 Bảng Phong Thần (Mạng Xã Hội)
  const [selectedCatFilter, setSelectedCatFilter] = useState('all')
  const [showAddNomForm, setShowAddNomForm] = useState(false)
  const [nomCategoryId, setNomCategoryId] = useState('tu-dai-danh-canh')
  const [nomSlotOrder, setNomSlotOrder] = useState(1)
  const [nomUsername, setNomUsername] = useState('')
  const [nomPartnerUsername, setNomPartnerUsername] = useState('')
  const [nomTriggerReason, setNomTriggerReason] = useState(TRIGGER_REASON_PRESETS[0])
  const [nomCustomTitleCard, setNomCustomTitleCard] = useState('')
  const [nomAdminPublicNote, setNomAdminPublicNote] = useState('')
  const [nomImageUrl, setNomImageUrl] = useState('')
  const [nomVotesCount, setNomVotesCount] = useState(18)
  const [nomStatusMsg, setNomStatusMsg] = useState(null)
  const [submittingNom, setSubmittingNom] = useState(false)

  // Chỉnh sửa trực tiếp Ghi chú công khai & Hình ảnh trên Bảng Phong Thần của từng hồ sơ
  const [editingNoteMap, setEditingNoteMap] = useState({})
  const [editingImageMap, setEditingImageMap] = useState({})

  // Nén & đọc file ảnh từ máy tính thành chuỗi DataURL gọn nhẹ để lưu trực tiếp lên Supabase
  const readAndResizeImageFile = (file, onLoaded) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const rawUrl = ev.target?.result
      if (typeof rawUrl !== 'string') return
      const img = new Image()
      img.onload = () => {
        const maxW = 540
        const maxH = 860
        let { width, height } = img
        if (width > maxW || height > maxH) {
          const ratio = Math.min(maxW / width, maxH / height)
          width = Math.round(width * ratio)
          height = Math.round(height * ratio)
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)
        const compressed = canvas.toDataURL('image/jpeg', 0.84)
        onLoaded(compressed)
      }
      img.onerror = () => onLoaded(rawUrl)
      img.src = rawUrl
    }
    reader.readAsDataURL(file)
  }

  const loadData = async () => {
    setLoading(true)
    try {
      const [profRes, clansRes, headHistRes, nomsRes] = await Promise.all([
        apiRequest('GET', '/auth/profiles'),
        apiRequest('GET', '/clans').catch(() => ({ clans: [] })),
        apiRequest('GET', '/clans/head-history').catch(() => ({ history: [] })),
        supabaseFetch('phong_than_nominations', {
          method: 'GET',
          query: 'select=*&order=slot_order.asc,created_at.desc',
        }).catch(() => []),
      ])

      const uList = Array.isArray(profRes?.profiles) ? profRes.profiles : []
      setUserProfiles(uList)
      if (uList.length > 0 && !nomUsername) {
        setNomUsername(uList[0].username)
      }
      if (uList.length > 0 && !assignProfileId) {
        setAssignProfileId(uList[0].id)
        setAssignClanId(uList[0].clan_id || '')
      }

      const cList = Array.isArray(clansRes?.clans) ? clansRes.clans : []
      setClans(cList)
      if (cList.length > 0 && !manageClanId) {
        setManageClanId(cList[0].id)
      }

      setClanHeadHistory(Array.isArray(headHistRes?.history) ? headHistRes.history : [])
      setNominations(Array.isArray(nomsRes) ? nomsRes : [])
    } catch (err) {
      console.warn('[AccountGrantSection] Lỗi tải dữ liệu:', err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // =========================================================
  // NHÁNH 1: ĐĂNG KÝ TÀI KHOẢN MỚI CHO USER
  // =========================================================
  const handleRegisterAccount = async (e) => {
    e.preventDefault()
    const cleanUser = regUsername.trim()
    const cleanPass = regPassword.trim()
    const cleanName = regDisplayName.trim() || cleanUser

    if (!cleanUser || !cleanPass) {
      setRegStatusMsg({
        type: 'error',
        text: 'Vui lòng nhập đầy đủ Tên đăng nhập và Mật khẩu cấp phát.',
      })
      return
    }

    const roleMeta = USER_ROLE_OPTIONS.find((r) => r.id === regRole) || USER_ROLE_OPTIONS[0]
    const finalRank = regRankTitle.trim() || roleMeta.defaultRank
    const finalResidence = regResidence.trim() || roleMeta.defaultResidence

    setSubmittingReg(true)
    setRegStatusMsg(null)

    try {
      const res = await apiRequest('POST', '/auth/profiles', {
        username: cleanUser,
        password: cleanPass,
        display_name: cleanName,
        role: regRole,
        rank_title: finalRank,
        residence: finalResidence,
        clan_id: regRole === 'khach-quan' ? null : regClanId || null,
        is_clan_head: regRole === 'khach-quan' || !regClanId ? false : regIsClanHead,
        replace_existing_head: regReplaceHead,
      })

      if (res?.profile && !nomUsername) {
        setNomUsername(res.profile.username)
      }

      onActivityLogged?.()
      await loadData()

      setRegUsername('')
      setRegDisplayName('')
      setRegRankTitle('')
      setRegResidence('')
      setRegClanId('')
      setRegIsClanHead(false)
      setRegReplaceHead(false)
      setRegStatusMsg({
        type: 'success',
        text: `Đã cấp tài khoản "${cleanUser}" (${getRoleLabel(regRole)})${res?.profile?.clan_name ? ` thuộc ${res.profile.clan_name}${res.profile.is_clan_head ? ' [Gia Chủ]' : ''}` : ''} thành công!`,
      })
    } catch (err) {
      setRegStatusMsg({
        type: 'error',
        text: err.message || 'Không thể tạo tài khoản',
      })
    } finally {
      setSubmittingReg(false)
    }
  }

  const handleDeleteUserAccount = async (profile) => {
    if (!profile?.id) return
    try {
      await apiRequest('DELETE', `/auth/profiles/${encodeURIComponent(profile.id)}`)
      onActivityLogged?.()
      await loadData()
    } catch (err) {
      console.warn('[DeleteAccount]', err.message)
      setRegStatusMsg({ type: 'error', text: err.message || 'Không thể thu hồi tài khoản' })
    }
  }

  // Đổi Gia Chủ của một Thế Gia (ghi lịch sử đổi gia chủ)
  const handleChangeClanHead = async (e) => {
    e.preventDefault()
    if (!manageClanId || !manageNewHeadId || submittingClan) return
    setSubmittingClan(true)
    setClanStatusMsg(null)
    try {
      await apiRequest('PUT', `/clans/${encodeURIComponent(manageClanId)}/head`, {
        new_head_profile_id: manageNewHeadId,
        note: manageHeadNote.trim(),
      })
      setManageHeadNote('')
      setClanStatusMsg({
        type: 'success',
        text: 'Đã đổi Gia Chủ thành công và ghi nhận vào sổ Lịch Sử Đổi Gia Chủ!',
      })
      onActivityLogged?.()
      await loadData()
    } catch (err) {
      setClanStatusMsg({ type: 'error', text: err.message || 'Không thể đổi gia chủ' })
    } finally {
      setSubmittingClan(false)
    }
  }

  // Gán / Chuyển thế gia cho tài khoản thành viên đã có
  const handleAssignMemberClan = async (e) => {
    e.preventDefault()
    if (!assignProfileId || submittingClan) return
    setSubmittingClan(true)
    setClanStatusMsg(null)
    try {
      await apiRequest('PUT', '/clans/assign-member', {
        profile_id: assignProfileId,
        clan_id: assignClanId || null,
      })
      setClanStatusMsg({
        type: 'success',
        text: 'Đã cập nhật gia tộc cho thành viên thành công!',
      })
      onActivityLogged?.()
      await loadData()
    } catch (err) {
      setClanStatusMsg({ type: 'error', text: err.message || 'Không thể gán gia tộc' })
    } finally {
      setSubmittingClan(false)
    }
  }

  // =========================================================
  // NHÁNH 2: DUYỆT DANH HIỆU TỪ 2 BẢNG PHONG THẦN (MẠNG XÃ HỘI)
  // =========================================================
  const syncGrantedTitleCardToUser = async (username, partnerUsername, titleCard, publicNote) => {
    const targets = [username, partnerUsername].filter(Boolean)
    for (const uName of targets) {
      const matched = userProfiles.find(
        (u) => u.username.toLowerCase() === String(uName).trim().toLowerCase()
      )
      if (matched?.id) {
        await supabaseFetch('profiles', {
          method: 'PATCH',
          query: `id=eq.${encodeURIComponent(matched.id)}`,
          body: {
            rank_title: titleCard,
            bio: publicNote || matched.bio || '',
          },
        })
        setUserProfiles((prev) =>
          prev.map((u) =>
            u.id === matched.id
              ? { ...u, rank_title: titleCard, bio: publicNote || u.bio }
              : u
          )
        )
      }
    }
  }

  const handleAddOrApprovePhongThan = async (e, approveImmediately = true) => {
    e.preventDefault()
    const cleanUser = nomUsername.trim()
    if (!cleanUser) {
      setNomStatusMsg({
        type: 'error',
        text: 'Vui lòng chọn hoặc nhập tài khoản thành viên được đề xuất lên Bảng Phong Thần.',
      })
      return
    }

    const catMeta = getCategoryMeta(nomCategoryId)
    const matchedUser = userProfiles.find(
      (u) => u.username.toLowerCase() === cleanUser.toLowerCase()
    )
    const displayName = matchedUser?.display_name || cleanUser
    const roleId = matchedUser?.role || 'nguoi-dan'

    const cleanPartner = catMeta.isCouple ? nomPartnerUsername.trim() : ''
    const matchedPartner = cleanPartner
      ? userProfiles.find((u) => u.username.toLowerCase() === cleanPartner.toLowerCase())
      : null
    const partnerDisplayName = matchedPartner?.display_name || cleanPartner

    const finalTitleCard = nomCustomTitleCard.trim() || catMeta.badgeCard
    const finalPublicNote =
      nomAdminPublicNote.trim() ||
      `Sắc phong danh hiệu "${catMeta.title}" trên ${catMeta.boardTitle} (${nomTriggerReason})`

    setSubmittingNom(true)
    setNomStatusMsg(null)

    try {
      const status = approveImmediately ? 'approved' : 'pending'
      const created = await supabaseFetch('phong_than_nominations', {
        method: 'POST',
        body: {
          board_id: catMeta.boardId,
          board_title: catMeta.boardTitle,
          category_id: catMeta.id,
          category_title: catMeta.title,
          slot_order: Number(nomSlotOrder) || 1,
          username: cleanUser,
          display_name: displayName,
          partner_username: cleanPartner,
          partner_display_name: partnerDisplayName,
          role: roleId,
          trigger_reason: nomTriggerReason,
          granted_title_card: finalTitleCard,
          admin_public_note: finalPublicNote,
          image_url: nomImageUrl.trim(),
          votes_count: Number(nomVotesCount) || 0,
          status,
          reviewed_by: approveImmediately ? currentAdmin?.username || 'Quản Trị Viên' : '',
          reviewed_at: approveImmediately ? new Date().toISOString() : null,
        },
      })

      const newItem = Array.isArray(created) ? created[0] : created
      if (newItem) {
        setNominations((prev) => [newItem, ...prev])
      }

      if (approveImmediately) {
        await syncGrantedTitleCardToUser(
          cleanUser,
          cleanPartner,
          finalTitleCard,
          finalPublicNote
        )

        const coupleSuffix = cleanPartner ? ` & "${partnerDisplayName}" (${cleanPartner})` : ''
        await recordAdminActivity({
          user: currentAdmin,
          actionType: 'Duyệt / Cấp tài khoản',
          actionDetail: `Duyệt lên ${catMeta.boardTitle} [Mục: ${catMeta.title} · Vị trí #${nomSlotOrder}] và trao "${finalTitleCard}" cho "${displayName}" (${cleanUser})${coupleSuffix}. Ghi chú hiển thị bên User: "${finalPublicNote}"`,
        })
        onActivityLogged?.()
      }

      setNomCustomTitleCard('')
      setNomAdminPublicNote('')
      setNomImageUrl('')
      setNomStatusMsg({
        type: 'success',
        text: approveImmediately
          ? `Đã xét duyệt lên "${catMeta.title}" (${catMeta.boardTitle}) và gửi "${finalTitleCard}" kèm lời phê công khai tới tài khoản thành viên!`
          : `Đã thêm đề xuất từ Mạng Xã Hội vào danh sách chờ xét duyệt của mục "${catMeta.title}".`,
      })
    } catch (err) {
      setNomStatusMsg({
        type: 'error',
        text: `Không thể lưu đề xuất Bảng Phong Thần: ${err.message}`,
      })
    } finally {
      setSubmittingNom(false)
    }
  }

  // Admin duyệt đề xuất từ Bảng Phong Thần, lưu ghi chú công khai & hình ảnh cho bên User đọc
  const handleApproveOrUpdateNomination = async (nomItem, nextStatus = 'approved') => {
    if (!nomItem?.id) return
    const updatedNote =
      editingNoteMap[nomItem.id] !== undefined
        ? editingNoteMap[nomItem.id].trim()
        : nomItem.admin_public_note
    const updatedImage =
      editingImageMap[nomItem.id] !== undefined
        ? editingImageMap[nomItem.id]
        : nomItem.image_url || ''

    try {
      await supabaseFetch('phong_than_nominations', {
        method: 'PATCH',
        query: `id=eq.${encodeURIComponent(nomItem.id)}`,
        body: {
          status: nextStatus,
          admin_public_note: updatedNote,
          image_url: updatedImage,
          reviewed_by: currentAdmin?.username || 'Quản Trị Viên',
          reviewed_at: new Date().toISOString(),
        },
      })

      setNominations((prev) =>
        prev.map((item) =>
          item.id === nomItem.id
            ? {
                ...item,
                status: nextStatus,
                admin_public_note: updatedNote,
                image_url: updatedImage,
                reviewed_by: currentAdmin?.username || 'Quản Trị Viên',
                reviewed_at: new Date().toISOString(),
              }
            : item
        )
      )

      if (nextStatus === 'approved') {
        await syncGrantedTitleCardToUser(
          nomItem.username,
          nomItem.partner_username,
          nomItem.granted_title_card,
          updatedNote
        )
      }

      const coupleSuffix = nomItem.partner_username
        ? ` & "${nomItem.partner_display_name || nomItem.partner_username}"`
        : ''

      await recordAdminActivity({
        user: currentAdmin,
        actionType: 'Duyệt / Cấp tài khoản',
        actionDetail:
          nextStatus === 'approved'
            ? `Phê chuẩn đề xuất Bảng Phong Thần [${nomItem.category_title}] cho "${nomItem.display_name || nomItem.username}"${coupleSuffix} · Trao "${nomItem.granted_title_card}" · Ghi chú hiển thị bên User: "${updatedNote}"`
            : `Gỡ / Từ chối đề xuất Bảng Phong Thần [${nomItem.category_title}] của "${nomItem.display_name || nomItem.username}"${coupleSuffix}`,
      })
      onActivityLogged?.()
    } catch (err) {
      console.warn('[ApprovePhongThan]', err.message)
    }
  }

  // Thay đổi / Luân chuyển người khác ra khỏi Bảng Phong Thần
  const handleRemoveFromBoard = async (nomItem) => {
    if (!nomItem?.id) return
    try {
      await supabaseFetch('phong_than_nominations', {
        method: 'DELETE',
        query: `id=eq.${encodeURIComponent(nomItem.id)}`,
      })
      setNominations((prev) => prev.filter((item) => item.id !== nomItem.id))

      await recordAdminActivity({
        user: currentAdmin,
        actionType: 'Duyệt / Cấp tài khoản',
        actionDetail: `Thay đổi danh sách Bảng Phong Thần [${nomItem.category_title}]: Gỡ vị trí của "${nomItem.display_name || nomItem.username}" để cập nhật bảng mới`,
      })
      onActivityLogged?.()
    } catch (err) {
      console.warn('[RemovePhongThan]', err.message)
    }
  }

  const currentNomCategoryMeta = getCategoryMeta(nomCategoryId)

  const filteredNominations = nominations.filter((item) => {
    if (selectedCatFilter === 'all') return true
    if (selectedCatFilter === 'bang-1' || selectedCatFilter === 'bang-2') {
      return item.board_id === selectedCatFilter
    }
    return item.category_id === selectedCatFilter
  })

  return (
    <div className="accgrant-section">
      {/* Đầu trang gọn gàng */}
      <header className="accgrant-header">
        <div className="accgrant-header-top">
          <h1 className="accgrant-title">
            {activeBranch === 'duyet-danh-hieu'
              ? 'Duyệt Danh Hiệu · Bảng Phong Thần'
              : 'Đăng Ký Tài Khoản Cho Thành Viên'}
          </h1>

          <div className="accgrant-filter-inline">
            {activeBranch === 'duyet-danh-hieu' && (
              <button
                type="button"
                className="accgrant-submit-btn"
                style={{ height: '36px', padding: '0 16px', fontSize: '13px' }}
                onClick={() => {
                  setShowAddNomForm((v) => !v)
                  setNomStatusMsg(null)
                }}
              >
                {showAddNomForm ? '✕ Đóng khung sắc phong' : '+ Sắc phong / Thêm vào bảng'}
              </button>
            )}
            <button type="button" className="accgrant-mini-btn" onClick={loadData}>
              ↻ Làm mới
            </button>
          </div>
        </div>

        <p className="accgrant-subtitle">
          {activeBranch === 'duyet-danh-hieu'
            ? 'Xét duyệt đề xuất từ Bảng Phong Thần (Tứ Đại Danh Cảnh, Thiên Tác Chi Hợp, Văn Đàn Tứ Kiệt, Tứ Hung, Phong Nguyệt Tứ Công Tử, Túy Sinh Mộng Tử) & ghi lời phê hiển thị bên trang User'
            : 'Khởi tạo ấn tín đăng nhập, phân bổ thẻ thân phận hoàng gia và quản lý danh phổ thành viên bên trang User'}
        </p>

        <div className="accgrant-ornament-rule" aria-hidden="true">
          <span className="accgrant-ornament-diamond" />
          <span className="accgrant-ornament-line" />
          <span className="accgrant-ornament-diamond" />
        </div>
      </header>

      {/* =========================================================
          NHÁNH 1: ĐĂNG KÝ TÀI KHOẢN CHO USER
          (Di chuyển qua lại bằng menu bên trái: Đăng ký tài khoản / Duyệt danh hiệu)
          ========================================================= */}
      {activeBranch !== 'duyet-danh-hieu' ? (
        <div className="accgrant-content-stack">
          {/* Khung Sổ Cấp Phát Tài Khoản Mới */}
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
                  Nhánh 01 · Sổ Bộ {regRole === 'hoang-that' || regRole === 'hoang-de' ? 'Hoàng Tịch' : 'Hộ Tịch'}
                </span>
                <h2 className="accgrant-card-title">
                  Lập Ấn Tín {regRole === 'hoang-that' || regRole === 'hoang-de' ? 'Hoàng Tịch' : 'Hộ Tịch'} Cho Thành Viên
                </h2>
              </div>

              <form className="accgrant-form-grid" onSubmit={handleRegisterAccount}>
                <label className="accgrant-field">
                  <span className="accgrant-label">Tên Đăng Nhập (Cấp cho User) *</span>
                  <input
                    type="text"
                    className="accgrant-input"
                    placeholder="Ví dụ: lytruongca, tahuyen..."
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    required
                  />
                </label>

                <label className="accgrant-field">
                  <span className="accgrant-label">Mật Khẩu Ấn Tín *</span>
                  <input
                    type="text"
                    className="accgrant-input"
                    placeholder="Nhập mật khẩu cấp cho thành viên..."
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    required
                  />
                </label>

                <label className="accgrant-field">
                  <span className="accgrant-label">Thẻ Thân Phận (Theo thứ bậc hoàng gia) *</span>
                  <div className="accgrant-select-wrap">
                    <select
                      className="accgrant-select"
                      value={regRole}
                      onChange={(e) => setRegRole(e.target.value)}
                    >
                      {USER_ROLE_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <span className="accgrant-select-chevron" aria-hidden="true">▾</span>
                  </div>
                </label>

                <label className="accgrant-field">
                  <span className="accgrant-label">Danh Xưng / Tên Nhập Vai</span>
                  <input
                    type="text"
                    className="accgrant-input"
                    placeholder="Ví dụ: Lý Trường Ca (Thái Tử Điện Hạ)..."
                    value={regDisplayName}
                    onChange={(e) => setRegDisplayName(e.target.value)}
                  />
                </label>

                <label className="accgrant-field">
                  <span className="accgrant-label">Gia Tộc / Thế Gia</span>
                  <div className="accgrant-select-wrap">
                    <select
                      className="accgrant-select"
                      value={regClanId}
                      onChange={(e) => {
                        const val = e.target.value
                        setRegClanId(val)
                        if (!val) {
                          setRegIsClanHead(false)
                          setRegReplaceHead(false)
                        }
                      }}
                    >
                      <option value="">Không thuộc thế gia (Dân thường / Quan triều đình ngoài thế gia)</option>
                      {clans.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                          {c.is_royal ? ' (Hoàng Tộc)' : ''}
                          {c.head_display_name ? ` — Gia chủ: ${c.head_display_name}` : ' — Chưa có Gia chủ'}
                        </option>
                      ))}
                    </select>
                    <span className="accgrant-select-chevron" aria-hidden="true">▾</span>
                  </div>
                </label>

                {regClanId && (() => {
                  const chosenClan = clans.find((c) => c.id === regClanId)
                  const hasExistingHead = Boolean(chosenClan?.head_profile_id)
                  return (
                    <div
                      className="accgrant-field"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        gap: '8px',
                        padding: '12px 14px',
                        borderRadius: '8px',
                        border: '1px solid rgba(252, 226, 196, 0.35)',
                        background: 'rgba(32, 12, 17, 0.72)',
                        color: '#fffafa',
                      }}
                    >
                      <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 600, color: '#ffe6a3' }}>
                        <input
                          type="checkbox"
                          checked={regIsClanHead}
                          onChange={(e) => {
                            setRegIsClanHead(e.target.checked)
                            if (!e.target.checked) setRegReplaceHead(false)
                          }}
                        />
                        <span>Đánh dấu làm Gia Chủ của {chosenClan?.name || 'thế gia'}</span>
                      </label>
                      {regIsClanHead && hasExistingHead && (
                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.84rem', color: '#ffcf99' }}>
                          <input
                            type="checkbox"
                            checked={regReplaceHead}
                            onChange={(e) => setRegReplaceHead(e.target.checked)}
                          />
                          <span>
                            Thay thế Gia Chủ hiện tại ({chosenClan.head_display_name}) và ghi nhận vào lịch sử đổi gia chủ
                          </span>
                        </label>
                      )}
                      {!regIsClanHead && (
                        <span style={{ fontSize: '0.8rem', color: '#e5b2b8' }}>
                          Thành viên thường chỉ được nộp bạc vào Tư Khố gia tộc, không có quyền rút.
                        </span>
                      )}
                    </div>
                  )
                })()}

                {regRole !== 'hoang-de' ? (
                  <>
                    <label className="accgrant-field">
                      <span className="accgrant-label">Chức Danh / Phẩm Cấp Phong Từ Đầu *</span>
                      <input
                        type="text"
                        className="accgrant-input"
                        placeholder="Ví dụ: Đông Cung Thái Tử · Chính Nhất Phẩm (Để trống sẽ lấy mặc định)..."
                        value={regRankTitle}
                        onChange={(e) => setRegRankTitle(e.target.value)}
                      />
                    </label>

                    <label className="accgrant-field">
                      <span className="accgrant-label">Nơi Ở / Dinh Thự Phong Từ Đầu *</span>
                      <input
                        type="text"
                        className="accgrant-input"
                        placeholder="Ví dụ: Đông Cung · Cửu Trùng Hoàng Thành (Để trống sẽ lấy mặc định)..."
                        value={regResidence}
                        onChange={(e) => setRegResidence(e.target.value)}
                      />
                    </label>
                  </>
                ) : (
                  <div
                    className="accgrant-field"
                    style={{
                      gridColumn: '1 / -1',
                      background: 'rgba(54, 82, 62, 0.45)',
                      border: '1px solid #d4b47c',
                      borderRadius: '8px',
                      padding: '12px 16px',
                      color: '#ffe6a3',
                      fontSize: '0.88rem',
                      lineHeight: '1.5',
                    }}
                  >
                    <strong>✦ THIÊN TỬ (HOÀNG THƯỢNG):</strong> Cấp sẵn 50.000 lượng ngân khố và 100 mẫu điền sản hoàng gia; nhận nguyệt bổng <strong>20.000 lượng/tháng</strong> và đóng tô thuế <strong>5.000 lượng/kỳ</strong> qua cùng luồng Quốc Khố. Có thể gán vào <strong>Vương Gia</strong> (hoàng tộc) nếu nhập vai kiêm thành viên Vương Gia.
                  </div>
                )}



                {regStatusMsg && (
                  <div
                    className={`accgrant-alert ${
                      regStatusMsg.type === 'success'
                        ? 'accgrant-alert--success'
                        : 'accgrant-alert--error'
                    }`}
                  >
                    {regStatusMsg.text}
                  </div>
                )}

                <div className="accgrant-form-actions">
                  <button
                    type="submit"
                    className="accgrant-submit-btn"
                    disabled={submittingReg}
                  >
                    {submittingReg ? 'Đang khởi tạo ấn tín...' : 'Cấp Phát Tài Khoản Lên Hệ Thống'}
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

          {/* Danh sách tài khoản thành viên đã được cấp phát */}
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

              <div className="accgrant-table-topbar">
                <div>
                  <span className="accgrant-card-kicker">Danh Phổ Thành Viên Đã Cấp</span>
                  <h3 className="accgrant-card-title">
                    Tài Khoản Thành Viên Hiện Có ({userProfiles.length})
                  </h3>
                </div>
              </div>

              <table className="accgrant-table">
                <thead>
                  <tr>
                    <th style={{ width: '125px' }}>Ngày Cấp</th>
                    <th style={{ width: '185px' }}>Tài Khoản & Mật Khẩu</th>
                    <th style={{ width: '165px' }}>Thẻ Thân Phận</th>
                    <th>Danh Xưng & Thẻ Tặng Phong Thần Đang Giữ</th>
                    <th style={{ width: '115px', textAlign: 'right' }}>Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="accgrant-empty">
                        Đang tra cứu danh phổ thành viên từ Supabase...
                      </td>
                    </tr>
                  ) : userProfiles.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="accgrant-empty">
                        Chưa có tài khoản thành viên nào được cấp. Hãy điền biểu mẫu phía trên để đăng ký tài khoản đầu tiên cho User.
                      </td>
                    </tr>
                  ) : (
                    userProfiles.map((u) => {
                      const { dateStr, timeStr } = formatActivityDateTime(u.created_at)
                      return (
                        <tr key={u.id} className="accgrant-row">
                          <td>
                            <span className="accgrant-time">{timeStr}</span>
                            <span className="accgrant-date">{dateStr}</span>
                          </td>
                          <td>
                            <div className="accgrant-cred-box">
                              <span className="accgrant-cred-user">ID: {u.username}</span>
                              <span className="accgrant-cred-pass">
                                MK: {u.password_hash || '123456'}
                              </span>
                            </div>
                          </td>
                          <td>
                            <span className="accgrant-role-badge">
                              {isEmperorProfile(u) ? 'Hoàng Đế' : u.role === 'hoang-that' ? 'Hoàng Tịch' : 'Hộ Tịch'} · {getRoleLabel(u.role, u)}
                            </span>
                            <div style={{ marginTop: '6px', fontSize: '0.78rem' }}>
                              {u.clan_name ? (
                                <span
                                  style={{
                                    display: 'inline-block',
                                    padding: '2px 9px',
                                    borderRadius: '999px',
                                    background: u.is_clan_head ? 'rgba(122, 34, 42, 0.72)' : 'rgba(42, 74, 54, 0.65)',
                                    border: u.is_clan_head ? '1px solid rgba(255, 217, 145, 0.75)' : '1px solid rgba(164, 212, 180, 0.55)',
                                    color: u.is_clan_head ? '#ffe6a3' : '#c9ffd9',
                                    fontWeight: u.is_clan_head ? 700 : 600,
                                  }}
                                >
                                  {u.clan_name} {u.is_clan_head ? '★ Gia Chủ' : '· Thành viên'}
                                </span>
                              ) : (
                                <span style={{ color: '#cfa09a' }}>Không thuộc thế gia</span>
                              )}
                            </div>
                          </td>
                          <td>
                            <div className="accgrant-member-meta">
                              <strong className="accgrant-member-name">
                                {u.display_name || u.username}
                              </strong>
                              <span className="accgrant-member-rank">
                                Thẻ / Danh hiệu: {u.rank_title || 'Chưa có thẻ Phong Thần'}
                              </span>
                              {u.bio ? (
                                <span className="accgrant-member-res">
                                  Lời phê Bảng Phong Thần: “{u.bio}”
                                </span>
                              ) : null}
                            </div>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              type="button"
                              className="accgrant-action-revoke"
                              onClick={() => handleDeleteUserAccount(u)}
                            >
                              Thu hồi
                            </button>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="accgrant-rod accgrant-rod--bottom" aria-hidden="true">
              <span className="accgrant-rod-cap" />
              <span className="accgrant-rod-bar" />
              <span className="accgrant-rod-cap" />
            </div>
          </div>

          {/* Quản lý Thế Gia, Đổi Gia Chủ & Lịch sử đổi gia chủ */}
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
                <span className="accgrant-card-kicker">Nhánh 01B · Thế Gia &amp; Tư Khố Tộc Trưởng</span>
                <h2 className="accgrant-card-title">
                  Quản Lý Thế Gia, Đổi Gia Chủ &amp; Lịch Sử Bổ Nhiệm ({clans.length} Gia Tộc)
                </h2>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '10px',
                  marginBottom: '18px',
                }}
              >
                {clans.map((c) => (
                  <div
                    key={c.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '8px',
                      border: '1px solid rgba(252, 226, 196, 0.35)',
                      background: 'rgba(28, 11, 15, 0.78)',
                      color: '#fffafa',
                      fontSize: '0.84rem',
                      lineHeight: 1.55,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700, color: '#ffe6a3', marginBottom: '4px' }}>
                      <span>{c.name}</span>
                      {c.is_royal && (
                        <span style={{ fontSize: '0.72rem', padding: '1px 7px', borderRadius: '999px', background: 'rgba(120, 68, 40, 0.72)', border: '1px solid rgba(255, 217, 145, 0.6)', color: '#ffe6a3' }}>
                          Hoàng tộc
                        </span>
                      )}
                    </div>
                    <div style={{ color: '#fbe3e6' }}>
                      Gia chủ:{' '}
                      <strong style={{ color: c.head_display_name ? '#c9ffd9' : '#cfa09a' }}>
                        {c.head_display_name || 'Chưa bổ nhiệm'}
                      </strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#cfa09a', marginTop: '4px', fontSize: '0.8rem' }}>
                      <span>Nhân khẩu: {c.member_count || 0}</span>
                      <span style={{ color: '#ffe6a3', fontWeight: 600 }}>Tư khố: {Number(c.treasury_balance || 0).toLocaleString('vi-VN')} lượng</span>
                    </div>
                  </div>
                ))}
              </div>

              {clanStatusMsg && (
                <div
                  className={`accgrant-alert ${
                    clanStatusMsg.type === 'success'
                      ? 'accgrant-alert--success'
                      : 'accgrant-alert--error'
                  }`}
                  style={{ marginBottom: '14px' }}
                >
                  {clanStatusMsg.text}
                </div>
              )}

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: '16px',
                  marginBottom: '20px',
                }}
              >
                <form
                  onSubmit={handleChangeClanHead}
                  style={{
                    padding: '16px',
                    borderRadius: '8px',
                    border: '1px solid rgba(252, 226, 196, 0.32)',
                    background: 'rgba(28, 11, 15, 0.68)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <strong style={{ fontSize: '0.95rem', color: '#ffe6a3' }}>1. Đổi Gia Chủ Thế Gia (Tối đa 1 người/gia)</strong>
                  <label className="accgrant-field">
                    <span className="accgrant-label">Chọn Thế Gia *</span>
                    <div className="accgrant-select-wrap">
                      <select
                        className="accgrant-select"
                        value={manageClanId}
                        onChange={(e) => {
                          const cid = e.target.value
                          setManageClanId(cid)
                          const firstMember = userProfiles.find((u) => u.clan_id === cid)
                          setManageNewHeadId(firstMember ? firstMember.id : '')
                        }}
                        required
                      >
                        {clans.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} (Hiện tại: {c.head_display_name || 'Chưa có'})
                          </option>
                        ))}
                      </select>
                      <span className="accgrant-select-chevron" aria-hidden="true">▾</span>
                    </div>
                  </label>
                  <label className="accgrant-field">
                    <span className="accgrant-label">Chọn Tân Gia Chủ (Phải thuộc gia tộc này) *</span>
                    <div className="accgrant-select-wrap">
                      <select
                        className="accgrant-select"
                        value={manageNewHeadId}
                        onChange={(e) => setManageNewHeadId(e.target.value)}
                        required
                      >
                        <option value="">-- Chọn thành viên trong gia tộc --</option>
                        {userProfiles
                          .filter((u) => u.clan_id === manageClanId)
                          .map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.display_name || u.username} ({u.username}){u.is_clan_head ? ' [Đang là Gia chủ]' : ''}
                            </option>
                          ))}
                      </select>
                      <span className="accgrant-select-chevron" aria-hidden="true">▾</span>
                    </div>
                  </label>
                  <label className="accgrant-field">
                    <span className="accgrant-label">Lý Do / Chỉ Dụ Đổi Gia Chủ</span>
                    <input
                      type="text"
                      className="accgrant-input"
                      placeholder="Ví dụ: Kế vị gia chủ đời mới..."
                      value={manageHeadNote}
                      onChange={(e) => setManageHeadNote(e.target.value)}
                    />
                  </label>
                  <button
                    type="submit"
                    className="accgrant-submit-btn"
                    disabled={submittingClan || !manageClanId || !manageNewHeadId}
                  >
                    {submittingClan ? 'Đang cập nhật...' : 'Xác Nhận Đổi Gia Chủ & Ghi Sổ'}
                  </button>
                </form>

                <form
                  onSubmit={handleAssignMemberClan}
                  style={{
                    padding: '16px',
                    borderRadius: '8px',
                    border: '1px solid rgba(252, 226, 196, 0.32)',
                    background: 'rgba(28, 11, 15, 0.68)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <strong style={{ fontSize: '0.95rem', color: '#ffe6a3' }}>2. Gán / Chuyển Thế Gia Cho Tài Khoản Có Sẵn</strong>
                  <label className="accgrant-field">
                    <span className="accgrant-label">Chọn Tài Khoản Thành Viên *</span>
                    <div className="accgrant-select-wrap">
                      <select
                        className="accgrant-select"
                        value={assignProfileId}
                        onChange={(e) => setAssignProfileId(e.target.value)}
                        required
                      >
                        <option value="">-- Chọn tài khoản --</option>
                        {userProfiles.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.display_name || u.username} ({u.username}) — {u.clan_name || 'Chưa thuộc gia'}
                          </option>
                        ))}
                      </select>
                      <span className="accgrant-select-chevron" aria-hidden="true">▾</span>
                    </div>
                  </label>
                  <label className="accgrant-field">
                    <span className="accgrant-label">Gia Tộc Mới</span>
                    <div className="accgrant-select-wrap">
                      <select
                        className="accgrant-select"
                        value={assignClanId}
                        onChange={(e) => setAssignClanId(e.target.value)}
                      >
                        <option value="">Không thuộc thế gia (Gỡ khỏi gia tộc)</option>
                        {clans.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}{c.is_royal ? ' (Hoàng Tộc)' : ''}
                          </option>
                        ))}
                      </select>
                      <span className="accgrant-select-chevron" aria-hidden="true">▾</span>
                    </div>
                  </label>
                  <button
                    type="submit"
                    className="accgrant-submit-btn"
                    disabled={submittingClan || !assignProfileId}
                  >
                    {submittingClan ? 'Đang lưu...' : 'Cập Nhật Gia Tộc Thành Viên'}
                  </button>
                </form>
              </div>

              <div className="accgrant-table-topbar">
                <div>
                  <span className="accgrant-card-kicker">Nhật Ký Tộc Trưởng</span>
                  <h3 className="accgrant-card-title">
                    Lịch Sử Đổi Gia Chủ ({clanHeadHistory.length})
                  </h3>
                </div>
              </div>
              <div style={{ overflowX: 'auto', width: '100%' }}>
                <table className="accgrant-table">
                  <thead>
                    <tr>
                      <th style={{ width: '140px' }}>Thời Gian</th>
                      <th style={{ width: '140px' }}>Thế Gia</th>
                      <th>Gia Chủ Cũ → Tân Gia Chủ</th>
                      <th style={{ width: '160px' }}>Người Thực Hiện</th>
                      <th>Ghi Chú</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clanHeadHistory.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="accgrant-empty">
                          Chưa có bản ghi đổi gia chủ nào.
                        </td>
                      </tr>
                    ) : (
                      clanHeadHistory.map((h) => {
                        const { dateStr, timeStr } = formatActivityDateTime(h.created_at)
                        return (
                          <tr key={h.id} className="accgrant-row">
                            <td>
                              <span className="accgrant-time">{timeStr}</span>
                              <span className="accgrant-date">{dateStr}</span>
                            </td>
                            <td>
                              <strong>{h.clan_name || h.clan_id}</strong>
                            </td>
                            <td>
                              <span>
                                {h.previous_head_display_name || h.previous_head_username || 'Chưa có'}
                              </span>
                              {' → '}
                              <strong>
                                {h.new_head_display_name || h.new_head_username || 'Miễn nhiệm'}
                              </strong>
                            </td>
                            <td>{h.changed_by_username || 'Quản Trị Viên'}</td>
                            <td>{h.note || '—'}</td>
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
      ) : (
        /* =========================================================
           NHÁNH 2: DUYỆT DANH HIỆU — GỌN GÀNG TRONG 1 SỔ BỘ KÈM MỤC THẢ XUỐNG CHỌN BẢNG & 6 MỤC
           ========================================================= */
        <div className="accgrant-content-stack">
          {/* Biểu mẫu Sắc phong / Thêm thành viên lên Bảng Phong Thần (chỉ mở khi nhấn nút "+ Sắc phong / Thêm vào bảng") */}
          {showAddNomForm && (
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
                  <span className="accgrant-card-kicker">Sắc Phong Bảng Phong Thần</span>
                  <h2 className="accgrant-card-title">
                    Đưa Thành Viên Lên Bảng & Ghi Lời Phê Hiển Thị Bên User
                  </h2>
                </div>

                <form
                  className="accgrant-form-grid"
                  onSubmit={(e) => handleAddOrApprovePhongThan(e, true)}
                >
                  <label className="accgrant-field">
                    <span className="accgrant-label">Chọn Mục Phong Thần (6 Mục Chính) *</span>
                    <div className="accgrant-select-wrap">
                      <select
                        className="accgrant-select"
                        value={nomCategoryId}
                        onChange={(e) => {
                          const nextId = e.target.value
                          setNomCategoryId(nextId)
                          const meta = getCategoryMeta(nextId)
                          setNomTriggerReason(meta.defaultTrigger)
                        }}
                      >
                        {PHONG_THAN_BOARDS.map((b) => (
                          <optgroup key={b.id} label={b.title}>
                            {b.categories.map((c) => (
                              <option key={c.id} value={c.id}>
                                Mục {c.order} · {c.title}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                      <span className="accgrant-select-chevron" aria-hidden="true">▾</span>
                    </div>
                  </label>

                  <label className="accgrant-field">
                    <span className="accgrant-label">Vị Trí Trên Bảng (1 đến 4) *</span>
                    <div className="accgrant-select-wrap">
                      <select
                        className="accgrant-select"
                        value={nomSlotOrder}
                        onChange={(e) => setNomSlotOrder(Number(e.target.value))}
                      >
                        <option value={1}>Đệ Nhất</option>
                        <option value={2}>Đệ Nhị</option>
                        <option value={3}>Đệ Tam</option>
                        <option value={4}>Đệ Tứ</option>
                      </select>
                      <span className="accgrant-select-chevron" aria-hidden="true">▾</span>
                    </div>
                  </label>

                  <label className="accgrant-field">
                    <span className="accgrant-label">
                      {currentNomCategoryMeta.isCouple
                        ? 'Thành Viên Thứ Nhất (Cặp Đôi) *'
                        : 'Tài Khoản Thành Viên Được Xét Phong *'}
                    </span>
                    {userProfiles.length > 0 ? (
                      <div className="accgrant-select-wrap">
                        <select
                          className="accgrant-select"
                          value={nomUsername}
                          onChange={(e) => setNomUsername(e.target.value)}
                        >
                          {userProfiles.map((u) => (
                            <option key={u.id} value={u.username}>
                              {u.display_name || u.username} (ID: {u.username})
                            </option>
                          ))}
                        </select>
                        <span className="accgrant-select-chevron" aria-hidden="true">▾</span>
                      </div>
                    ) : (
                      <input
                        type="text"
                        className="accgrant-input"
                        placeholder="Nhập tên tài khoản thành viên..."
                        value={nomUsername}
                        onChange={(e) => setNomUsername(e.target.value)}
                        required
                      />
                    )}
                  </label>

                  {currentNomCategoryMeta.isCouple ? (
                    <label className="accgrant-field">
                      <span className="accgrant-label">Thành Viên Thứ Hai (Cặp Đôi) *</span>
                      <input
                        type="text"
                        className="accgrant-input"
                        placeholder="Nhập tài khoản hoặc danh xưng người thứ hai..."
                        value={nomPartnerUsername}
                        onChange={(e) => setNomPartnerUsername(e.target.value)}
                        required
                      />
                    </label>
                  ) : (
                    <label className="accgrant-field">
                      <span className="accgrant-label">Số Phiếu Bình Chọn</span>
                      <input
                        type="number"
                        min="0"
                        className="accgrant-input"
                        value={nomVotesCount}
                        onChange={(e) => setNomVotesCount(e.target.value)}
                      />
                    </label>
                  )}

                  <label className="accgrant-field">
                    <span className="accgrant-label">Nguyên Nhân / Điển Tích Đề Xuất *</span>
                    <input
                      type="text"
                      className="accgrant-input"
                      list="phong-than-trigger-presets"
                      value={nomTriggerReason}
                      onChange={(e) => setNomTriggerReason(e.target.value)}
                      placeholder="Tiêu tiền nhiều, mua rượu nhiều, mua sách nhiều, điển tích..."
                      required
                    />
                    <datalist id="phong-than-trigger-presets">
                      {TRIGGER_REASON_PRESETS.map((preset) => (
                        <option key={preset} value={preset} />
                      ))}
                    </datalist>
                  </label>

                  <label className="accgrant-field">
                    <span className="accgrant-label">
                      Lời Phê Của Quản Trị Viên Hiển Thị Bên Trang User
                    </span>
                    <input
                      type="text"
                      className="accgrant-input"
                      placeholder="Nhập lời phê để hiển thị trên Bảng Phong Thần..."
                      value={nomAdminPublicNote}
                      onChange={(e) => setNomAdminPublicNote(e.target.value)}
                    />
                  </label>

                  {/* Ô chèn Hình ảnh (Tải ảnh từ máy tính hoặc dán đường dẫn URL ảnh) */}
                  <div className="accgrant-field" style={{ gridColumn: '1 / -1' }}>
                    <span className="accgrant-label">
                      Chèn Hình Ảnh Minh Họa Đưa Lên Thẻ Bảng Phong Thần (Tải từ máy hoặc dán URL ảnh)
                    </span>
                    <div className="accgrant-image-upload-bar">
                      <label className="accgrant-upload-file-btn">
                        <span>🖼 Chọn ảnh từ máy</span>
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            readAndResizeImageFile(file, (dataUrl) => setNomImageUrl(dataUrl))
                            e.target.value = ''
                          }}
                        />
                      </label>

                      <input
                        type="text"
                        className="accgrant-input accgrant-image-url-input"
                        placeholder="Hoặc dán đường dẫn hình ảnh (https://...)..."
                        value={nomImageUrl.startsWith('data:') ? '' : nomImageUrl}
                        onChange={(e) => setNomImageUrl(e.target.value)}
                      />

                      {nomImageUrl && (
                        <div className="accgrant-image-preview-chip">
                          <img
                            src={nomImageUrl}
                            alt="Xem trước ảnh Phong Thần"
                            className="accgrant-image-thumb"
                          />
                          <button
                            type="button"
                            className="accgrant-image-clear-btn"
                            onClick={() => setNomImageUrl('')}
                            title="Gỡ ảnh này"
                          >
                            ✕ Gỡ ảnh
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {nomStatusMsg && (
                    <div
                      className={`accgrant-alert ${
                        nomStatusMsg.type === 'success'
                          ? 'accgrant-alert--success'
                          : 'accgrant-alert--error'
                      }`}
                    >
                      {nomStatusMsg.text}
                    </div>
                  )}

                  <div className="accgrant-form-actions">
                    <button
                      type="button"
                      className="accgrant-secondary-btn"
                      disabled={submittingNom}
                      onClick={(e) => handleAddOrApprovePhongThan(e, false)}
                    >
                      Lưu Đề Xuất Chờ Duyệt
                    </button>
                    <button
                      type="submit"
                      className="accgrant-submit-btn"
                      disabled={submittingNom}
                    >
                      {submittingNom ? 'Đang sắc phong...' : 'Xét Vào Bảng Phong Thần'}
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
          )}

          {/* Bảng Sổ Bộ Duy Nhất Quản Lý Đề Xuất & Danh Vị Trên 2 Bảng Phong Thần */}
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

              <div className="accgrant-table-topbar">
                <div>
                  <span className="accgrant-card-kicker">Châu Bản Phong Thần</span>
                  <h3 className="accgrant-card-title">
                    Danh Sách Đề Xuất & Thành Viên Trên Bảng ({filteredNominations.length})
                  </h3>
                </div>

                {/* 1 Mục thả xuống duy nhất gộp gọn 2 Bảng Phong Thần & 6 Mục Chính */}
                <div className="accgrant-select-wrap accgrant-select-wrap--compact">
                  <select
                    className="accgrant-select"
                    value={selectedCatFilter}
                    onChange={(e) => setSelectedCatFilter(e.target.value)}
                    aria-label="Lọc theo Bảng và Mục Phong Thần"
                  >
                    <option value="all">Tất cả 6 mục Phong Thần</option>
                    <option value="bang-1">── Bảng Phong Thần I (Tất cả 3 mục) ──</option>
                    {PHONG_THAN_BOARDS[0].categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        Mục {c.order} · {c.title}
                      </option>
                    ))}
                    <option value="bang-2">── Bảng Phong Thần II (Tất cả 3 mục) ──</option>
                    {PHONG_THAN_BOARDS[1].categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        Mục {c.order} · {c.title}
                      </option>
                    ))}
                  </select>
                  <span className="accgrant-select-chevron" aria-hidden="true">▾</span>
                </div>
              </div>

              <table className="accgrant-table">
                <thead>
                  <tr>
                    <th style={{ width: '175px' }}>Mục Phong Thần</th>
                    <th style={{ width: '180px' }}>Thành Viên</th>
                    <th>Điển Tích & Lời Phê Hiển Thị Bên Trang User</th>
                    <th style={{ width: '150px', textAlign: 'right' }}>Xét Duyệt / Đổi</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={4} className="accgrant-empty">
                        Đang tải dữ liệu Bảng Phong Thần...
                      </td>
                    </tr>
                  ) : filteredNominations.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="accgrant-empty">
                        Chưa có đề xuất hoặc thành viên nào trong mục này. Nhấn “+ Sắc phong / Thêm vào bảng” ở góc trên để thêm.
                      </td>
                    </tr>
                  ) : (
                    filteredNominations.map((nom) => {
                      const noteValue =
                        editingNoteMap[nom.id] !== undefined
                          ? editingNoteMap[nom.id]
                          : nom.admin_public_note || ''
                      const imgValue =
                        editingImageMap[nom.id] !== undefined
                          ? editingImageMap[nom.id]
                          : nom.image_url || ''

                      return (
                        <tr key={nom.id} className="accgrant-row">
                          <td>
                            <div className="accgrant-member-meta">
                              <span className="accgrant-role-badge">
                                {nom.category_title} ·{' '}
                                {['Đệ Nhất', 'Đệ Nhị', 'Đệ Tam', 'Đệ Tứ'][(Number(nom.slot_order) || 1) - 1] || 'Đệ Nhất'}
                              </span>
                              <span className="accgrant-member-res">
                                Bình chọn: <strong>{nom.votes_count || 0}</strong> phiếu
                              </span>
                            </div>
                          </td>

                          <td>
                            <div className="accgrant-member-with-thumb">
                              {imgValue ? (
                                <img
                                  src={imgValue}
                                  alt={nom.display_name || nom.username}
                                  className="accgrant-table-thumb"
                                />
                              ) : null}
                              <div className="accgrant-member-meta">
                                <strong className="accgrant-member-name">
                                  {nom.display_name || nom.username}
                                  {nom.partner_username
                                    ? ` ♥ ${nom.partner_display_name || nom.partner_username}`
                                    : ''}
                                </strong>
                                <span
                                  className={`accgrant-status-pill ${
                                    nom.status === 'approved'
                                      ? 'accgrant-status-pill--approved'
                                      : 'accgrant-status-pill--pending'
                                  }`}
                                >
                                  {nom.status === 'approved'
                                    ? 'Trên Bảng Phong Thần'
                                    : 'Chờ Admin duyệt'}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td>
                            <div className="accgrant-note-editor">
                              <span className="accgrant-trigger-line">
                                Điển tích: <em>{nom.trigger_reason}</em>
                              </span>
                              <div className="accgrant-note-input-row">
                                <input
                                  type="text"
                                  className="accgrant-input accgrant-input--inline"
                                  placeholder="Nhập lời phê của Admin hiển thị cho bên User đọc..."
                                  value={noteValue}
                                  onChange={(e) =>
                                    setEditingNoteMap((prev) => ({
                                      ...prev,
                                      [nom.id]: e.target.value,
                                    }))
                                  }
                                />
                                <label
                                  className="accgrant-inline-img-btn"
                                  title="Đổi hoặc chèn ảnh cho thẻ này"
                                >
                                  <span>🖼 {imgValue ? 'Đổi ảnh' : 'Chèn ảnh'}</span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    hidden
                                    onChange={(e) => {
                                      const file = e.target.files?.[0]
                                      readAndResizeImageFile(file, (dataUrl) =>
                                        setEditingImageMap((prev) => ({
                                          ...prev,
                                          [nom.id]: dataUrl,
                                        }))
                                      )
                                      e.target.value = ''
                                    }}
                                  />
                                </label>
                                {imgValue && (
                                  <button
                                    type="button"
                                    className="accgrant-inline-img-clear"
                                    onClick={() =>
                                      setEditingImageMap((prev) => ({
                                        ...prev,
                                        [nom.id]: '',
                                      }))
                                    }
                                    title="Xóa ảnh"
                                  >
                                    ✕
                                  </button>
                                )}
                              </div>
                            </div>
                          </td>

                          <td style={{ textAlign: 'right' }}>
                            <div className="accgrant-row-actions">
                              <button
                                type="button"
                                className="accgrant-action-approve"
                                onClick={() =>
                                  handleApproveOrUpdateNomination(nom, 'approved')
                                }
                              >
                                {nom.status === 'approved' ? 'Lưu lời phê' : 'Duyệt'}
                              </button>
                              <button
                                type="button"
                                className="accgrant-action-revoke"
                                onClick={() => handleRemoveFromBoard(nom)}
                              >
                                Gỡ
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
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
