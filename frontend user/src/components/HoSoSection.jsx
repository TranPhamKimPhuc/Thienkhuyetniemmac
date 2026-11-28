import { useState } from 'react'
import { supabaseFetch } from '../services/supabase'
import { recordUserActivity, USER_ACTIVITY_CATEGORIES } from '../services/userActivity'
import UserProfileView from './UserProfileView'
import './HoSoSection.css'

/* 5 Thẻ Nhập Cư xếp theo thứ tự từ cao đến thấp theo thứ bậc hoàng gia,
   mỗi thẻ có độ dịch ngang (--center-shift) để khi di chuột chọn (ví dụ Thẻ Hoàng Thất ở ngoài cùng bên trái),
   thẻ sẽ trượt mềm mại từ vị trí của nó ra đúng CHÍNH DIỆN GIỮA MÀN HÌNH và phóng to lên phía trước */
const ROLES = [
  {
    id: 'hoang-that',
    order: '01',
    title: 'Người Hoàng Thất',
    tagline: 'Kim chi ngọc diệp · Cửu trùng tôn quý',
    desc: 'Dòng dõi hoàng tộc mang huyết mạch thiên gia, cư ngụ nơi cung cấm uy nghiêm, hưởng bổng lộc và nghi chế bậc nhất.',
    isGuest: false,
    staggerClass: 'hoso-strip--1',
    centerShift: '202px',
    cardImg: '/media/the-nhap-cu-1.png',
  },
  {
    id: 'quan-trieu-dinh',
    order: '02',
    title: 'Quan Triều Đình',
    tagline: 'Bá quan văn võ · Phò tá xã tắc',
    desc: 'Quan viên đương triều thuộc Tam Tỉnh Lục Bộ, trực tiếp phê duyệt công văn, điều phối quốc khố và chấp hành pháp điển.',
    isGuest: false,
    staggerClass: 'hoso-strip--2',
    centerShift: '101px',
    cardImg: '/media/the-nhap-cu-2.png',
  },
  {
    id: 'the-gia',
    order: '03',
    title: 'Người Thế Gia',
    tagline: 'Danh môn vọng tộc · Thi thư truyền gia',
    desc: 'Con cháu các đại gia tộc lâu đời chốn kinh kỳ, nắm giữ gia phả, tư trang thế tộc và tiếng nói trọng lượng nơi trà lâu.',
    isGuest: false,
    staggerClass: 'hoso-strip--3',
    centerShift: '0px',
    cardImg: '/media/the-nhap-cu-3.png',
  },
  {
    id: 'nguoi-dan',
    order: '04',
    title: 'Người Dân',
    tagline: 'An cư lạc nghiệp · Phồn hoa phố thị',
    desc: 'Bách tính lương thiện, thương nhân, nghệ nhân sinh sống và giao thương tấp nập tại Đông Thị và Tây Thị.',
    isGuest: false,
    staggerClass: 'hoso-strip--4',
    centerShift: '-101px',
    cardImg: '/media/the-nhap-cu-4.png',
  },
  {
    id: 'khach-quan',
    order: '05',
    title: 'Khách Quan Ghé Thăm',
    tagline: 'Du ngoạn sơn thủy · Thưởng lãm cố đô',
    desc: 'Dạo bước qua kinh thành với tư cách lữ khách phương xa, tự do thưởng ngoạn cảnh sắc và điển tích mà không cần ấn tín đăng nhập.',
    isGuest: true,
    staggerClass: 'hoso-strip--5',
    centerShift: '-202px',
    cardImg: '/media/the-nhap-cu-5.png',
  },
]

/* Họa tiết núi hồng đào, cành mộc lan & cánh hoa rơi trên mặt rèm trúc */
function BambooBlindArtwork() {
  return (
    <svg
      className="hoso-blind-art"
      viewBox="0 0 520 440"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="blindGoldMount" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f8d8dc" stopOpacity="0.48" />
          <stop offset="65%" stopColor="#e5b2b8" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#b87882" stopOpacity="0.08" />
        </linearGradient>
        <linearGradient id="blindGoldMountBright" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fce4c8" stopOpacity="0.58" />
          <stop offset="70%" stopColor="#e8b8be" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#b87882" stopOpacity="0.1" />
        </linearGradient>
      </defs>

      <path
        d="M -20,440 L -20,355 Q 35,305 78,338 Q 124,272 172,332 Q 212,295 256,365 L 256,440 Z"
        fill="url(#blindGoldMount)"
      />
      <path
        d="M 280,440 L 315,358 Q 368,282 414,328 Q 448,295 478,325 Q 504,285 535,335 L 535,440 Z"
        fill="url(#blindGoldMountBright)"
      />

      <circle cx="348" cy="346" r="16" fill="#fbe0c2" fillOpacity="0.56" />

      <g fill="#f7d4d8" fillOpacity="0.6" stroke="#dfa6ae" strokeWidth="1.2">
        <path d="M -5,295 Q 42,278 92,248" fill="none" strokeWidth="2" />
        <path d="M 32,282 Q 58,292 78,284" fill="none" strokeWidth="1.4" />
        <path d="M 88,246 C 82,226 94,212 106,222 C 114,210 128,218 122,236 C 134,234 138,248 122,254 C 110,258 96,254 88,246 Z" />
        <path d="M 26,274 C 18,256 28,244 38,254 C 46,244 58,252 50,268 Z" />
        <ellipse cx="74" cy="264" rx="11" ry="5" transform="rotate(-25 74 264)" />
        <ellipse cx="114" cy="262" rx="12" ry="5" transform="rotate(18 114 262)" />
        <ellipse cx="44" cy="296" rx="10" ry="4.5" transform="rotate(12 44 296)" />
      </g>

      <g fill="#f7d4d8" fillOpacity="0.58" stroke="#dfa6ae" strokeWidth="1">
        <path d="M 525,278 Q 485,264 456,246" fill="none" strokeWidth="1.8" />
        <path d="M 458,244 C 462,224 476,216 486,228 C 496,216 510,224 504,244 C 488,252 470,250 458,244 Z" />
        <ellipse cx="446" cy="264" rx="11" ry="4.8" transform="rotate(-18 446 264)" />
        <ellipse cx="476" cy="268" rx="10" ry="4.5" transform="rotate(24 476 268)" />
      </g>

      <g fill="#fce0e4" fillOpacity="0.68">
        <circle cx="52" cy="142" r="2.8" />
        <ellipse cx="145" cy="186" rx="4.5" ry="2.2" transform="rotate(-30 145 186)" />
        <ellipse cx="348" cy="152" rx="4.8" ry="2.6" transform="rotate(25 348 152)" />
        <ellipse cx="458" cy="128" rx="9" ry="4.2" />
        <circle cx="468" cy="184" r="3" />
        <circle cx="388" cy="224" r="2.4" />
      </g>
    </svg>
  )
}

/* Đầu tua rua ngọc & chuông tua rua ở cuối 2 dây rèm trúc */
function BlindTasselDrop() {
  return (
    <svg className="hoso-cord-tassel" viewBox="0 0 36 64" fill="none" aria-hidden="true">
      <circle
        cx="18"
        cy="7"
        r="4.2"
        fill="url(#tasselBeadGrad)"
        stroke="#78424b"
        strokeWidth="1"
      />
      <circle cx="16.8" cy="5.8" r="1.3" fill="#fffafa" />

      <path
        d="M 18,13 C 22,13 25,26 24,48 C 23.5,53 14.5,53 12,48 C 13,34 15,20 18,13 Z"
        fill="url(#tasselBodyGrad)"
        stroke="#78424b"
        strokeWidth="1.1"
      />
      <path
        d="M 16,22 C 14,34 11,44 5,48"
        stroke="#e2b2ac"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <ellipse cx="18" cy="49.5" rx="5.8" ry="2.4" fill="#5e3037" />

      <defs>
        <linearGradient id="tasselBeadGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff5f6" />
          <stop offset="60%" stopColor="#e2b2ac" />
          <stop offset="100%" stopColor="#854c55" />
        </linearGradient>
        <linearGradient id="tasselBodyGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fce8ea" />
          <stop offset="55%" stopColor="#dfa8a2" />
          <stop offset="100%" stopColor="#8f545c" />
        </linearGradient>
      </defs>
    </svg>
  )
}

export default function HoSoSection({ loggedInUser: externalUser, onLoginUser }) {
  const [selectedRoleForModal, setSelectedRoleForModal] = useState(null)
  const [hoveredRoleId, setHoveredRoleId] = useState(null)
  const [internalUser, setInternalUser] = useState(null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loggedInUser = externalUser !== undefined ? externalUser : internalUser
  const setLoggedInUser = onLoginUser || setInternalUser

  const handleSelectRole = (role) => {
    if (role.isGuest) {
      setLoggedInUser({ role })
      setSelectedRoleForModal(null)
      recordUserActivity({
        username: 'Khách Quan',
        roleId: role.id,
        roleTitle: role.title,
        category: USER_ACTIVITY_CATEGORIES.LOGIN_LOGOUT.id,
        actionDetail: `Khách quan ghé thăm kinh thành với thân phận "${role.title}"`,
      })
      return
    }

    // Để hoàn toàn trắng ô tài khoản & mật khẩu để nhập theo tài khoản do trang Admin cấp phát
    setSelectedRoleForModal(role)
    setUsername('')
    setPassword('')
    setLoginError('')
  }

  const handleLoginSubmit = async (e) => {
    e.preventDefault()
    if (!selectedRoleForModal || submitting) return

    const cleanUser = username.trim()
    const cleanPass = password.trim()

    if (!cleanUser || !cleanPass) {
      setLoginError('Vui lòng nhập đầy đủ Danh Hiệu / Tài Khoản và Mật Khẩu Ấn Tín.')
      return
    }

    setSubmitting(true)
    setLoginError('')

    try {
      // Xây dựng điều kiện lọc vai trò tương thích với thẻ thân phận
      let roleFilter = `role=eq.${encodeURIComponent(selectedRoleForModal.id)}`
      if (selectedRoleForModal.id === 'hoang-that') {
        roleFilter = `role=in.(hoang-that,hoang-de)`
      } else if (selectedRoleForModal.id === 'the-gia') {
        roleFilter = `role=in.(the-gia,the-gia-quan-lai)`
      } else if (selectedRoleForModal.id === 'quan-trieu-dinh') {
        roleFilter = `role=in.(quan-trieu-dinh,the-gia-quan-lai)`
      }

      // Kiểm tra trực tiếp trên bảng profiles của Supabase xem tài khoản có tồn tại và đúng thẻ thân phận không
      const rows = await supabaseFetch('profiles', {
        method: 'GET',
        query: `username=ilike.${encodeURIComponent(cleanUser)}&${roleFilter}&select=*`,
      })

      if (!Array.isArray(rows) || rows.length === 0) {
        setLoginError(
          `Tài khoản "${cleanUser}" chưa được trang Quản Trị cấp phát cho thân phận "${selectedRoleForModal.title}" hoặc đã bị thu hồi.`
        )
        setSubmitting(false)
        return
      }

      const foundUser = rows[0]
      if (String(foundUser.password_hash || '') !== cleanPass) {
        setLoginError('Mật khẩu ấn tín không chính xác.')
        setSubmitting(false)
        return
      }

      const isEmperorAccount =
        foundUser.role === 'hoang-de' ||
        String(foundUser.username || '').toLowerCase().includes('hoang-de') ||
        /thiên tử|hoàng đế|cửu ngũ/i.test(foundUser.rank_title || '')

      const effectiveRole = isEmperorAccount
        ? { id: 'hoang-de', title: 'Vua (Hoàng Đế)', order: '00', isGuest: false }
        : selectedRoleForModal

      setLoggedInUser({
        role: effectiveRole,
        username: foundUser.username,
        profile: foundUser,
      })
      setSelectedRoleForModal(null)

      recordUserActivity({
        username: foundUser.username,
        displayName: foundUser.display_name || foundUser.username,
        roleId: effectiveRole.id,
        roleTitle: effectiveRole.title,
        category: USER_ACTIVITY_CATEGORIES.LOGIN_LOGOUT.id,
        actionDetail: `Thành viên "${foundUser.display_name || foundUser.username}" (${foundUser.username}) đăng nhập vào hệ thống với thẻ thân phận "${effectiveRole.title}"`,
      })
    } catch (err) {
      setLoginError(`Không thể xác thực tài khoản từ hệ thống: ${err.message}`)
    } finally {
      setSubmitting(false)
    }
  }

  // Khi đã đăng nhập vào bên trong: Hiển thị Trang Hồ Sơ User theo phong cách Danh Giám Cổ Phong (luôn giữ nguyên cho đến khi đóng tab hoặc tải lại trang)
  if (loggedInUser) {
    return <UserProfileView loggedInUser={loggedInUser} />
  }

  // =========================================================
  // GIAO DIỆN 5 THẺ NHẬP CƯ (THEO THỨ TỰ TỪ CAO ĐẾN THẤP THEO THỨ BẬC HOÀNG GIA)
  // =========================================================
  return (
    <div className="hoso-login-showcase">
      <header className="hoso-top-heading">
        <h1 className="hoso-top-title">Thẻ nhập cư</h1>
      </header>

      <div
        className={`hoso-strips-gallery ${hoveredRoleId ? 'hoso-strips-gallery--has-focus' : ''}`}
        role="list"
        aria-label="Thẻ nhập cư"
      >
        {ROLES.map((role) => {
          const isFocused = hoveredRoleId === role.id
          return (
            <div
              key={role.id}
              className={`hoso-strip-wrapper ${role.staggerClass} ${isFocused ? 'hoso-strip-wrapper--focused' : ''}`}
              style={{ '--center-shift': role.centerShift }}
              onMouseEnter={() => setHoveredRoleId(role.id)}
              onMouseLeave={() => setHoveredRoleId(null)}
              role="listitem"
            >
              <button
                type="button"
                className="hoso-strip-btn"
                onClick={() => handleSelectRole(role)}
                onFocus={() => setHoveredRoleId(role.id)}
                onBlur={() => setHoveredRoleId(null)}
                aria-label={role.title}
              >
                <span className="hoso-card-top-rod" aria-hidden="true">
                  <span className="hoso-card-rod-cap" />
                  <span className="hoso-card-rod-bar" />
                  <span className="hoso-card-rod-cap" />
                </span>

                <img
                  src={role.cardImg}
                  alt={role.title}
                  className="hoso-strip-art-img"
                  draggable="false"
                />

                <span className="hoso-card-bottom-rod" aria-hidden="true">
                  <span className="hoso-card-rod-cap" />
                  <span className="hoso-card-rod-bar" />
                  <span className="hoso-card-rod-cap" />
                </span>

                <span className="hoso-strip-below-name">{role.title}</span>
              </button>
            </div>
          )
        })}
      </div>

      <p className="hoso-bottom-note">
        theo thứ tự từ cao đến thấp theo thứ bậc hoàng gia
      </p>

      {/* =========================================================
          MODAL ĐĂNG NHẬP RÈM TRÚC HỒNG ĐÀO (TRỐNG HOÀN TOÀN ĐỂ NHẬP TÀI KHOẢN DO ADMIN CẤP)
          ========================================================= */}
      {selectedRoleForModal && (
        <div
          className="hoso-modal-backdrop"
          onClick={() => setSelectedRoleForModal(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="hoso-modal-title"
        >
          <div
            className="hoso-blind-frame hoso-blind-frame--modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="hoso-blind-ribbon" aria-hidden="true" />

            <div className="hoso-blind-cord hoso-blind-cord--left" aria-hidden="true">
              <BlindTasselDrop />
            </div>
            <div className="hoso-blind-cord hoso-blind-cord--right" aria-hidden="true">
              <BlindTasselDrop />
            </div>

            <div className="hoso-blind-surface">
              <BambooBlindArtwork />

              <button
                type="button"
                className="hoso-modal-close"
                onClick={() => setSelectedRoleForModal(null)}
                aria-label="Đóng khung đăng nhập"
              >
                ✕
              </button>

              <div className="hoso-modal-header">
                <span className="hoso-modal-kicker">
                  Thẻ Nhập Cư · Bậc {selectedRoleForModal.order}
                </span>
                <h2 id="hoso-modal-title" className="hoso-modal-title">
                  {selectedRoleForModal.title}
                </h2>
                <p className="hoso-modal-desc">{selectedRoleForModal.desc}</p>
              </div>

              <form className="hoso-modal-form" onSubmit={handleLoginSubmit}>
                <label className="hoso-field">
                  <span className="hoso-field-label">Danh Hiệu / Tài Khoản</span>
                  <input
                    type="text"
                    className="hoso-field-input"
                    placeholder="Nhập tài khoản do trang Quản Trị cấp..."
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value)
                      setLoginError('')
                    }}
                    autoFocus
                  />
                </label>

                <label className="hoso-field">
                  <span className="hoso-field-label">Mật Khẩu Ấn Tín</span>
                  <input
                    type="password"
                    className="hoso-field-input"
                    placeholder="Nhập mật khẩu ấn tín..."
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      setLoginError('')
                    }}
                  />
                </label>

                {loginError && (
                  <p className="hoso-modal-desc" style={{ color: '#ffe0e4', margin: '2px 0 0' }}>
                    {loginError}
                  </p>
                )}

                <div className="hoso-modal-actions">
                  <button
                    type="button"
                    className="hoso-btn-secondary"
                    onClick={() => setSelectedRoleForModal(null)}
                    disabled={submitting}
                  >
                    Quay Lại
                  </button>
                  <button type="submit" className="hoso-btn-primary" disabled={submitting}>
                    {submitting ? 'Đang kiểm tra ấn tín...' : 'Xác Nhận Nhập Thành'}
                  </button>
                </div>
              </form>
            </div>

            <div className="hoso-blind-bottom-bar" aria-hidden="true" />
          </div>
        </div>
      )}
    </div>
  )
}
