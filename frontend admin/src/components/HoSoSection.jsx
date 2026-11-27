import { useState } from 'react'
import './HoSoSection.css'

/* 2 Thẻ Nhập Cư dành riêng cho trang Admin (Quản Trị Viên & Kiểm Duyệt Viên),
   Tài khoản Quản Trị Viên tên đăng nhập là "Quản Trị Viên",
   Tài khoản Kiểm Duyệt Viên tên đăng nhập là "Kiemduyetvien",
   Mật khẩu cả hai tài khoản đều là "123456" */
export const ADMIN_ROLES = [
  {
    id: 'quan-tri-vien',
    order: '01',
    title: 'Quản Trị Viên',
    tagline: 'Chưởng quản đại điện · Điều hành toàn cõi',
    desc: 'Nắm giữ quyền hạn tối cao trong hệ thống, cấp phát tài khoản, phê duyệt chiếu chỉ, điều phối quốc khố và quản lý toàn bộ thành viên.',
    staggerClass: 'hoso-strip--2',
    centerShift: '101px',
    cardImg: '/media/the-nhap-cu-1.png',
    fixedUser: 'Quản Trị Viên',
    fixedPass: '123456',
  },
  {
    id: 'kiem-duyet-vien',
    order: '02',
    title: 'Kiểm Duyệt Viên',
    tagline: 'Chấp pháp kỷ cương · Giám sát điển lệ',
    desc: 'Phụ trách kiểm duyệt cáo thị, duy trì trật tự pháp điển, xét duyệt tấu chương và giám sát hoạt động.',
    staggerClass: 'hoso-strip--1',
    centerShift: '-101px',
    cardImg: '/media/the-nhap-cu-2.png',
    fixedUser: 'Kiemduyetvien',
    fixedPass: '123456',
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

export default function HoSoSection({ onLoginSuccess }) {
  const [selectedRoleForModal, setSelectedRoleForModal] = useState(null)
  const [hoveredRoleId, setHoveredRoleId] = useState(null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')

  const handleSelectRole = (role) => {
    setSelectedRoleForModal(role)
    setUsername(role.fixedUser)
    setPassword('')
    setLoginError('')
  }

  const handleLoginSubmit = (e) => {
    e.preventDefault()
    if (!selectedRoleForModal) return

    const cleanUser = username.trim()
    const cleanPass = password.trim()

    if (!cleanUser || !cleanPass) {
      setLoginError('Vui lòng nhập đầy đủ Tên đăng nhập và Mật khẩu ấn tín.')
      return
    }

    // Cho phép đăng nhập theo đúng thẻ đã chọn hoặc tự nhận diện nếu nhập tài khoản của thẻ kia
    const matchedRole =
      ADMIN_ROLES.find((r) => r.fixedUser.toLowerCase() === cleanUser.toLowerCase()) ||
      (selectedRoleForModal.id === 'quan-tri-vien' &&
      ['quản trị viên', 'quantrivien'].includes(cleanUser.toLowerCase())
        ? selectedRoleForModal
        : null) ||
      (selectedRoleForModal.id === 'kiem-duyet-vien' &&
      ['kiemduyetvien', 'kiểm duyệt viên'].includes(cleanUser.toLowerCase())
        ? selectedRoleForModal
        : null)

    if (!matchedRole || matchedRole.id !== selectedRoleForModal.id) {
      setLoginError(
        `Thẻ "${selectedRoleForModal.title}" yêu cầu tên đăng nhập là "${selectedRoleForModal.fixedUser}".`
      )
      return
    }

    if (cleanPass !== selectedRoleForModal.fixedPass) {
      setLoginError('Mật khẩu ấn tín không chính xác (Mật khẩu mặc định: 123456).')
      return
    }

    const sessionUser = {
      username: selectedRoleForModal.fixedUser,
      roleId: selectedRoleForModal.id,
      roleTitle: selectedRoleForModal.title,
      roleOrder: selectedRoleForModal.order,
      loginAt: new Date().toISOString(),
    }

    setSelectedRoleForModal(null)
    setLoginError('')
    onLoginSuccess?.(sessionUser)
  }

  // =========================================================
  // GIAO DIỆN ĐĂNG NHẬP KHI BẮT ĐẦU VÀO TRANG NỀN CHÍNH CỦA ADMIN
  // (2 Thẻ: Quản Trị Viên & Kiểm Duyệt Viên)
  // =========================================================
  return (
    <div className="hoso-login-showcase">
      <header className="hoso-top-heading">
        <h1 className="hoso-top-title">Đăng Nhập Đài Quản Trị</h1>
      </header>

      <div
        className={`hoso-strips-gallery ${hoveredRoleId ? 'hoso-strips-gallery--has-focus' : ''}`}
        role="list"
        aria-label="Chọn thân phận đăng nhập quản trị"
      >
        {ADMIN_ROLES.map((role) => {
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
        Chọn thẻ Quản Trị Viên hoặc Kiểm Duyệt Viên để đăng nhập vào hệ thống
      </p>

      {/* =========================================================
          MODAL ĐĂNG NHẬP RÈM TRÚC HỒNG ĐÀO BÊN ADMIN
          (Quản Trị Viên: "Quản Trị Viên" / 123456 | Kiểm Duyệt Viên: "Kiemduyetvien" / 123456)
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
                  Ấn Tín Đài Quản Trị · Bậc {selectedRoleForModal.order}
                </span>
                <h2 id="hoso-modal-title" className="hoso-modal-title">
                  {selectedRoleForModal.title}
                </h2>
                <p className="hoso-modal-desc">{selectedRoleForModal.desc}</p>
              </div>

              <form className="hoso-modal-form" onSubmit={handleLoginSubmit}>
                <label className="hoso-field">
                  <span className="hoso-field-label">Tên Đăng Nhập</span>
                  <input
                    type="text"
                    className="hoso-field-input"
                    placeholder={selectedRoleForModal.fixedUser}
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value)
                      setLoginError('')
                    }}
                  />
                </label>

                <label className="hoso-field">
                  <span className="hoso-field-label">Mật Khẩu Ấn Tín</span>
                  <input
                    type="password"
                    className="hoso-field-input"
                    placeholder="Nhập mật khẩu (123456)..."
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      setLoginError('')
                    }}
                    autoFocus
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
                  >
                    Quay Lại
                  </button>
                  <button type="submit" className="hoso-btn-primary">
                    Xác Nhận Đăng Nhập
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
