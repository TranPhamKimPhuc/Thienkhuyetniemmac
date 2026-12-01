import './BottomNav.css'

/* Bộ Icon Cổ Phong thanh mảnh cho các bức trướng */
function IconPavilionUsers({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="3.5" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a3.5 3.5 0 0 1 0 7.25" />
    </svg>
  )
}

function IconAncientBook({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z" />
      <path d="M22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z" />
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

function IconScholarUser({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7.5" r="3.8" />
    </svg>
  )
}

/* Họa tiết sóng cuộn & bọt sóng vàng kem cổ phong (浪花纹) theo đúng bảng màu #A3C1A0, #8DA996, #D1C4B2, #E0DAD5 */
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
        {/* Các đường sóng cuộn nhiều lớp mềm mại */}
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

        {/* Đầu ngọn sóng cuộn xoắn */}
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

        {/* Lớp sóng mảnh phía trên */}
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

        {/* Bọt sóng tròn nhỏ (浪花珠) */}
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

/* Danh sách 5 bức trướng điều hướng chính */
export const MAIN_NAV_TABS = [
  {
    id: 'trang-chu',
    label: 'TRANG CHỦ',
    iconSrc: '/media/icon-trang-chu.png',
    defaultSub: 'gioi-thieu',
    subItems: [
      { id: 'gioi-thieu', label: 'Giới thiệu' },
      { id: 'cot-truyen', label: 'Cốt Truyện chính tuyến' },
      { id: 'thong-bao', label: 'Thông báo' },
    ],
  },
  {
    id: 'huong-dan',
    label: 'HƯỚNG DẪN',
    IconComponent: IconAncientBook,
    defaultSub: 'luat-le',
    subItems: [
      { id: 'luat-le', label: 'Luật Lệ' },
      { id: 'huong-dan-chi-tiet', label: 'Hướng Dẫn' },
      { id: 'map', label: 'Map' },
    ],
  },
  {
    id: 'mang-xa-hoi',
    label: 'PHONG THẦN',
    IconComponent: IconPavilionUsers,
    defaultSub: 'tu-dai-danh-canh',
    subItems: [
      { id: 'tu-dai-danh-canh', label: 'Tứ Đại Danh Cảnh', groupLabel: 'Bảng Phong Thần I' },
      { id: 'thien-tac-chi-hop', label: 'Thiên Tác Chi Hợp' },
      { id: 'van-dan-tu-kiet', label: 'Văn Đàn Tứ Kiệt' },
      { id: 'phu-gia-dich-quoc', label: 'Phú Giả Địch Quốc' },
      { id: 'tu-hung', label: 'Tứ Hung', groupLabel: 'Bảng Phong Thần II' },
      { id: 'phong-nguyet-tu-cong-tu', label: 'Phong Nguyệt Tứ Công Tử' },
      { id: 'tuy-sinh-mong-tu', label: 'Túy Sinh Mộng Tử' },
    ],
  },
  {
    id: 'ngan-kho',
    label: 'NGÂN KHỐ',
    IconComponent: IconAncientCoin,
    defaultSub: 'transfer',
    subItems: [
      { id: 'transfer', label: 'Chuyển Tiền' },
      { id: 'tax', label: 'Xu Thuế Đầu Tháng' },
      { id: 'history', label: 'Lịch Sử & Bảng Phú Hộ' },
    ],
  },
  {
    id: 'ho-so',
    label: 'HỒ SƠ',
    IconComponent: IconScholarUser,
  },
]

export default function BottomNav({ activeTab = 'trang-chu', onChangeTab, loggedInUser }) {
  const prof = loggedInUser?.profile
  const isEmperor =
    loggedInUser?.role?.id === 'hoang-de' ||
    prof?.role === 'hoang-de' ||
    (prof?.role === 'hoang-that' &&
      Boolean(prof?.rank_title) &&
      /thiên tử|hoàng đế|cửu ngũ/i.test(prof.rank_title))
  const hasClan = Boolean(prof?.clan_id)

  const [rawMainId, rawSubId] = (activeTab || 'trang-chu').split(':')
  const baseTab =
    MAIN_NAV_TABS.find((t) => t.id === rawMainId) || MAIN_NAV_TABS[0]

  let computedSubItems = baseTab.subItems ? [...baseTab.subItems] : undefined
  if (baseTab.id === 'ngan-kho' && computedSubItems) {
    // Giữ nguyên "Xu Thuế Đầu Tháng" cho tất cả (bao gồm Hoàng Đế: 5.000/tháng);
    // thêm "Quỹ Thuế Dân" riêng cho Hoàng Đế và "Tư Khố Thế Gia" cho thành viên thuộc gia tộc
    const nextSubs = [...computedSubItems]
    if (isEmperor) {
      nextSubs.splice(2, 0, { id: 'tax-vault', label: 'Quỹ Thuế Dân' })
    }
    if (hasClan) {
      const insertIdx = nextSubs.findIndex((s) => s.id === 'history')
      const clanSub = {
        id: 'clan-treasury',
        label: `Tư Khố · ${prof.clan_name || 'Thế Gia'}`,
      }
      if (insertIdx >= 0) nextSubs.splice(insertIdx, 0, clanSub)
      else nextSubs.push(clanSub)
    }
    computedSubItems = nextSubs
  }

  const currentMainTab = {
    ...baseTab,
    subItems: computedSubItems,
  }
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
          1. TOP NAVBAR - 5 CUỘN CHIẾU TREO TỪ TRÊN XUỐNG
             - Bình thường: Cuộn chiếu đóng gọn, chỉ giữ phần tiêu đề
             - Di chuột qua (hover): Cuộn chiếu từ từ trải/cuộn mở xuống dưới
             - Rời chuột: Tự động cuộn đóng lại
             - Khi đã chọn (active): Cuộn chiếu giữ nguyên trạng thái mở & phát sáng
          ========================================================= */}
      <header className="guscroll-top-header" role="banner">
        <nav className="guscroll-nav" aria-label="Thanh điều hướng chính">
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

                  {/* 2. Mặt chiếu cuộn mở/đóng (Chứa cả hoa văn, icon và phần chữ bên trong để khi đóng sẽ cuộn gọn cả chữ vào trong trục!) */}
                  <span className="guscroll-unroll-wrap">
                    <span className="guscroll-unroll-sheet">
                      <ScrollLandscapeArt variant={index} />
                      <span className="guscroll-glow" aria-hidden="true" />
                      <span className="guscroll-silk-border guscroll-silk-border--left" aria-hidden="true" />
                      <span className="guscroll-silk-border guscroll-silk-border--right" aria-hidden="true" />

                      {/* Nội dung Icon & Chữ nằm trực tiếp trên mặt chiếu nên khi chiếu cuộn lên sẽ cuộn luôn cả phần chữ */}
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

                    {/* Thanh trục cuộn dưới (Địa Trục) nằm sát dưới Thiên Trục khi đóng, và lăn xuống cùng mặt chiếu khi mở */}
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
                <div key={sub.id} className="guscroll-sub-entry">
                  {sub.groupLabel && (
                    <div className="guscroll-sub-group-title">{sub.groupLabel}</div>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    className={`guscroll-sub-item ${isSubActive ? 'guscroll-sub-item--active' : ''}`}
                    onClick={() => handleSubItemClick(sub.id)}
                  >
                    <span className="guscroll-sub-marker" aria-hidden="true" />
                    <span className="guscroll-sub-label">{sub.label}</span>
                  </button>
                </div>
              )
            })}
          </div>
        </aside>
      )}
    </>
  )
}
