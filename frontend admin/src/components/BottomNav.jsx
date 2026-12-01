import './BottomNav.css'

/* Bộ Icon Cổ Phong thanh mảnh cho các bức trướng của Quản Trị Viên */
function IconActivityHistory({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5v4.8l3.2 2" />
    </svg>
  )
}

function IconEdictNotice({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4h16v3H4z" />
      <path d="M6 7v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7" />
      <path d="M9 11h6" />
      <path d="M9 14.5h6" />
    </svg>
  )
}

function IconAncientCoin({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="8.5" />
      <rect x="9.2" y="9.2" width="5.6" height="5.6" rx="0.6" />
    </svg>
  )
}

function IconImperialSeal({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3a3.5 3.5 0 0 0-3.5 3.5c0 1.4.8 2.6 2 3.1V12H6a2 2 0 0 0-2 2v4h16v-4a2 2 0 0 0-2-2h-4.5V9.6c1.2-.5 2-1.7 2-3.1A3.5 3.5 0 0 0 12 3z" />
      <path d="M4 21h16" />
    </svg>
  )
}

/* Họa tiết sóng cuộn & bọt sóng vàng kem cổ phong trên nền Hồng Đào */
function ScrollLandscapeArt({ variant = 0 }) {
  const isOdd = variant % 2 === 1
  return (
    <svg
      className="guscroll-art"
      viewBox="0 0 140 120"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <g
        fill="none"
        stroke="#fbe3e6"
        strokeLinecap="round"
        transform={isOdd ? 'scale(-1, 1) translate(-140, 0)' : undefined}
      >
        <path
          d="M-12,78 C18,58 48,62 72,82 C96,102 122,98 152,74"
          strokeWidth="1.5"
          strokeOpacity="0.62"
        />
        <path
          d="M-12,86 C18,66 48,70 72,90 C96,110 122,106 152,82"
          strokeWidth="1.1"
          strokeOpacity="0.48"
        />
        <path
          d="M-12,94 C18,74 48,78 72,98 C96,118 122,114 152,90"
          strokeWidth="0.8"
          strokeOpacity="0.36"
        />

        <path
          d="M22,68 C36,48 64,52 70,70 C74,82 58,88 50,78 C45,70 54,62 60,68"
          strokeWidth="1.35"
          strokeOpacity="0.65"
        />
        <path
          d="M84,88 C98,70 124,74 130,90 C134,100 120,106 112,96"
          strokeWidth="1.2"
          strokeOpacity="0.55"
        />

        <path
          d="M-10,32 C24,16 58,20 84,38 C108,54 130,50 150,34"
          strokeWidth="1.15"
          strokeOpacity="0.42"
        />
        <path
          d="M-10,39 C24,23 58,27 84,45 C108,61 130,57 150,41"
          strokeWidth="0.8"
          strokeOpacity="0.3"
        />

        <circle cx="18" cy="54" r="2.6" strokeWidth="1.1" strokeOpacity="0.65" />
        <circle cx="27" cy="47" r="1.7" strokeWidth="1" strokeOpacity="0.55" />
        <circle cx="74" cy="54" r="3" strokeWidth="1.1" strokeOpacity="0.65" />
        <circle cx="83" cy="60" r="1.8" strokeWidth="1" strokeOpacity="0.55" />
        <circle cx="114" cy="70" r="2.4" strokeWidth="1.1" strokeOpacity="0.6" />
        <circle cx="124" cy="64" r="1.5" strokeWidth="0.9" strokeOpacity="0.5" />
        <circle cx="46" cy="20" r="2.1" strokeWidth="1" strokeOpacity="0.45" />
      </g>
    </svg>
  )
}

/* Danh sách 4 bức trướng điều hướng chính của trang Quản Trị Viên:
   1. Cấp tài khoản
   2. Lịch sử hoạt động
   3. Đăng bài thông báo
   4. Quản lý ngân khố */
export const MAIN_NAV_TABS = [
  {
    id: 'cap-tai-khoan',
    label: 'CẤP TÀI KHOẢN',
    iconSrc: '/media/icon-trang-chu.png',
    defaultSub: 'dang-ky-tai-khoan',
    subItems: [
      { id: 'dang-ky-tai-khoan', label: 'Đăng ký tài khoản' },
      { id: 'duyet-danh-hieu', label: 'Duyệt danh hiệu' },
    ],
  },
  {
    id: 'lich-su-hoat-dong',
    label: 'LỊCH SỬ HOẠT ĐỘNG',
    IconComponent: IconActivityHistory,
  },
  {
    id: 'dang-bai-thong-bao',
    label: 'ĐĂNG BÀI THÔNG BÁO',
    IconComponent: IconEdictNotice,
  },
  {
    id: 'quan-ly-ngan-kho',
    label: 'QUẢN LÝ NGÂN KHỐ',
    IconComponent: IconAncientCoin,
    defaultSub: 'chuyen-thu-tien',
    subItems: [
      { id: 'chuyen-thu-tien', label: '01 · Chuyển & Thu Tiền' },
      { id: 'nhan-phi-xu-thue', label: '02 · Nhận Phí Xu Thuế' },
      { id: 'thue-dan', label: '03 · Thuế Dân' },
      { id: 'cap-tien-thang', label: '04 · Cấp Tiền Theo Tháng' },
      { id: 'lich-su-phu-ho', label: '05 · Lịch Sử & Phú Hộ' },
      { id: 'tu-kho-the-gia', label: '06 · Tư Khố Thế Gia (Đọc)' },
    ],
  },
]

export default function BottomNav({ activeTab = 'cap-tai-khoan', onChangeTab }) {
  const [rawMainId, rawSubId] = (activeTab || 'cap-tai-khoan').split(':')
  const currentMainTab =
    MAIN_NAV_TABS.find((t) => t.id === rawMainId) || MAIN_NAV_TABS[0]
  const currentSubId = rawSubId || currentMainTab.defaultSub

  const handleMainTabClick = (tab) => {
    if (tab.subItems?.length) {
      onChangeTab?.(`${tab.id}:${tab.defaultSub}`)
    } else {
      onChangeTab?.(tab.id)
    }
  }

  const handleSubItemClick = (subId) => {
    onChangeTab?.(`${currentMainTab.id}:${subId}`)
  }

  return (
    <>
      {/* =========================================================
          1. TOP NAVBAR - 5 CUỘN CHIẾU TREO TỪ TRÊN XUỐNG (TRANG QUẢN TRỊ VIÊN)
          ========================================================= */}
      <header className="guscroll-top-header" role="banner">
        <nav className="guscroll-nav" aria-label="Thanh điều hướng quản trị viên">
          <div className="guscroll-row">
            {MAIN_NAV_TABS.map((tab, index) => {
              const isActive = currentMainTab.id === tab.id
              const TabSvgIcon = tab.IconComponent
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`guscroll-banner ${isActive ? 'guscroll-banner--active' : ''}`}
                  onClick={() => handleMainTabClick(tab)}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {/* 1. Thanh trục trên cố định (Thiên Trục) */}
                  <span className="guscroll-rod guscroll-rod--top" aria-hidden="true">
                    <span className="guscroll-rod-cap guscroll-rod-cap--left" />
                    <span className="guscroll-rod-bar" />
                    <span className="guscroll-rod-cap guscroll-rod-cap--right" />
                  </span>

                  {/* 2. Mặt chiếu cuộn mở/đóng */}
                  <span className="guscroll-unroll-wrap">
                    <span className="guscroll-unroll-sheet">
                      <ScrollLandscapeArt variant={index} />
                      <span className="guscroll-glow" aria-hidden="true" />
                      <span className="guscroll-silk-border guscroll-silk-border--left" aria-hidden="true" />
                      <span className="guscroll-silk-border guscroll-silk-border--right" aria-hidden="true" />

                      <span className="guscroll-content">
                        <span className="guscroll-icon-slot" aria-hidden="true">
                          {tab.iconSrc ? (
                            <span
                              className="guscroll-custom-icon"
                              style={{
                                WebkitMaskImage: `url(${tab.iconSrc})`,
                                maskImage: `url(${tab.iconSrc})`,
                              }}
                            />
                          ) : (
                            TabSvgIcon && <TabSvgIcon className="guscroll-svg-icon" />
                          )}
                        </span>

                        <span className="guscroll-label">{tab.label}</span>
                      </span>
                    </span>

                    {/* Thanh trục cuộn dưới (Địa Trục) */}
                    <span className="guscroll-rod guscroll-rod--bottom" aria-hidden="true">
                      <span className="guscroll-rod-cap guscroll-rod-cap--left" />
                      <span className="guscroll-rod-bar" />
                      <span className="guscroll-rod-cap guscroll-rod-cap--right" />
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </nav>
      </header>

      {/* =========================================================
          2. CÁC MỤC CON BÊN TRÁI
          ========================================================= */}
      {currentMainTab.subItems?.length > 0 && (
        <aside className="guscroll-left-sub" aria-label={`Mục con ${currentMainTab.label}`}>
          <div className="guscroll-sub-list" role="menu">
            {currentMainTab.subItems.map((sub) => {
              const isSubActive = currentSubId === sub.id
              return (
                <button
                  key={sub.id}
                  type="button"
                  role="menuitem"
                  className={`guscroll-sub-item ${isSubActive ? 'guscroll-sub-item--active' : ''}`}
                  onClick={() => handleSubItemClick(sub.id)}
                >
                  <span className="guscroll-sub-marker" aria-hidden="true" />
                  <span className="guscroll-sub-label">{sub.label}</span>
                </button>
              )
            })}
          </div>
        </aside>
      )}
    </>
  )
}
