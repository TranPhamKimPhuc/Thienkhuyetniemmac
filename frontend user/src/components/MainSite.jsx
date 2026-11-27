import './MainSite.css'

const NAV_ITEMS = [
  { label: '朝堂', vi: 'Triều Đình', href: '#trieu-dinh' },
  { label: '典籍', vi: 'Điển Tịch', href: '#dien-tich' },
  { label: '將帥', vi: 'Tướng Soái', href: '#tuong-soai' },
  { label: '江山', vi: 'Giang Sơn', href: '#giang-son' },
  { label: '密詔', vi: 'Mật Chiếu', href: '#mat-chieu' },
]

const FEATURES = [
  {
    icon: '龙',
    title: 'Triều Đình',
    sub: '朝堂重器',
    desc: 'Quản lý quan lại, phân cấp chức vị, ban hành chiếu chỉ trong toàn cõi thiên hạ.',
  },
  {
    icon: '典',
    title: 'Điển Tịch',
    sub: '典籍珍藏',
    desc: 'Lưu trữ văn thư, sắc lệnh, bảo tồn sử sách ngàn đời không thất truyền.',
  },
  {
    icon: '兵',
    title: 'Tướng Soái',
    sub: '將帥虎符',
    desc: 'Điều phối binh lực, quản lý hổ phù, kiểm soát lực lượng khắp bốn phương.',
  },
  {
    icon: '图',
    title: 'Giang Sơn',
    sub: '江山輿圖',
    desc: 'Giám sát lãnh thổ, phân định địa giới, nắm trong tay bản đồ toàn cõi quốc gia.',
  },
]

export default function MainSite() {
  return (
    <div className="ms-root">
      {/* ===== HEADER / NAV ===== */}
      <header className="ms-header">
        {/* Top ornament strip */}
        <div className="ms-header-ornament" aria-hidden="true">
          <svg viewBox="0 0 1200 12" className="ms-ornament-svg" preserveAspectRatio="none">
            <defs>
              <linearGradient id="orn-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0b0d10" />
                <stop offset="15%" stopColor="#d5be8c" />
                <stop offset="50%" stopColor="#f4ecda" />
                <stop offset="85%" stopColor="#d5be8c" />
                <stop offset="100%" stopColor="#0b0d10" />
              </linearGradient>
            </defs>
            <rect x="0" y="5" width="1200" height="1" fill="url(#orn-grad)" opacity="0.5" />
            <rect x="0" y="8" width="1200" height="0.5" fill="url(#orn-grad)" opacity="0.3" />
            {/* corner fretwork */}
            <path d="M 40 0 V 10 H 55 V 5 H 48" fill="none" stroke="#d5be8c" strokeWidth="1" strokeOpacity="0.55" />
            <path d="M 1160 0 V 10 H 1145 V 5 H 1152" fill="none" stroke="#d5be8c" strokeWidth="1" strokeOpacity="0.55" />
          </svg>
        </div>

        <div className="ms-header-inner">
          {/* Left — logo + site name */}
          <div className="ms-logo-block">
            <div className="ms-logo-seal" aria-hidden="true">
              <svg viewBox="0 0 48 48" className="ms-seal-svg">
                <circle cx="24" cy="24" r="22" fill="none" stroke="#d5be8c" strokeWidth="1.4" />
                <circle cx="24" cy="24" r="17" fill="none" stroke="#d5be8c" strokeWidth="0.7" strokeOpacity="0.5" />
                <text x="24" y="30" textAnchor="middle" fontFamily="serif" fontSize="20" fill="#f4ecda" letterSpacing="0">天</text>
              </svg>
            </div>
            <div className="ms-logo-text">
              <span className="ms-logo-cn">天下故長安</span>
              <span className="ms-logo-vi">Hệ Thống Quản Lý Quốc Gia</span>
            </div>
          </div>

          {/* Center — nav */}
          <nav className="ms-nav" aria-label="Điều hướng chính">
            {NAV_ITEMS.map((item) => (
              <a key={item.href} href={item.href} className="ms-nav-link">
                <span className="ms-nav-cn">{item.label}</span>
                <span className="ms-nav-vi">{item.vi}</span>
                <span className="ms-nav-underline" aria-hidden="true" />
              </a>
            ))}
          </nav>

          {/* Right — action */}
          <div className="ms-header-actions">
            <button type="button" className="ms-btn-primary">
              <span className="ms-btn-cn">登入</span>
              <span className="ms-btn-vi">Đăng Nhập</span>
            </button>
          </div>
        </div>

        {/* Bottom ornament line */}
        <div className="ms-header-line" aria-hidden="true" />
      </header>

      {/* ===== HERO SECTION ===== */}
      <section className="ms-hero" id="hero">
        {/* Background cloud/wave decor */}
        <div className="ms-hero-bg" aria-hidden="true">
          <div className="ms-hero-cloud ms-hero-cloud--1" />
          <div className="ms-hero-cloud ms-hero-cloud--2" />
          <div className="ms-hero-cloud ms-hero-cloud--3" />
        </div>

        <div className="ms-hero-content">
          <p className="ms-hero-eyebrow">— 大唐盛世 · Thịnh Thế Đại Đường —</p>

          <h1 className="ms-hero-title">
            <span className="ms-hero-title-cn">天下故長安</span>
            <span className="ms-hero-title-vi">Thiên Hạ Cố Trường An</span>
          </h1>

          <p className="ms-hero-desc">
            Hệ thống quản trị vương triều — nơi mọi chiếu chỉ, điển tịch, và mệnh lệnh
            được lưu giữ trường tồn như ánh minh nguyệt chiếu kinh thành ngàn năm.
          </p>

          <div className="ms-hero-cta">
            <button type="button" className="ms-btn-cta">
              <span>入 殿</span>
              <span className="ms-btn-cta-vi">Vào Điện</span>
            </button>
            <button type="button" className="ms-btn-ghost">
              <span>典 籍 覽</span>
              <span className="ms-btn-cta-vi">Xem Điển Tịch</span>
            </button>
          </div>
        </div>

        {/* Decorative right SVG panel */}
        <div className="ms-hero-deco" aria-hidden="true">
          <svg viewBox="0 0 320 460" className="ms-hero-deco-svg">
            <defs>
              <linearGradient id="deco-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f4ecda" stopOpacity="0.5" />
                <stop offset="50%" stopColor="#d5be8c" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#9dbec3" stopOpacity="0.18" />
              </linearGradient>
            </defs>
            {/* Outer double border */}
            <rect x="16" y="16" width="288" height="428" rx="4" fill="none" stroke="url(#deco-grad)" strokeWidth="1.4" />
            <rect x="24" y="24" width="272" height="412" rx="2" fill="none" stroke="url(#deco-grad)" strokeWidth="0.7" strokeOpacity="0.5" />

            {/* Corner ornament (回纹) */}
            <path d="M 32 60 V 32 H 60 V 44 H 44" fill="none" stroke="url(#deco-grad)" strokeWidth="1.5" strokeLinecap="square" />
            <path d="M 288 60 V 32 H 260 V 44 H 276" fill="none" stroke="url(#deco-grad)" strokeWidth="1.5" strokeLinecap="square" />
            <path d="M 32 400 V 428 H 60 V 416 H 44" fill="none" stroke="url(#deco-grad)" strokeWidth="1.5" strokeLinecap="square" />
            <path d="M 288 400 V 428 H 260 V 416 H 276" fill="none" stroke="url(#deco-grad)" strokeWidth="1.5" strokeLinecap="square" />

            {/* Central large character */}
            <text x="160" y="240" textAnchor="middle" dominantBaseline="middle"
              fontFamily="'Noto Serif', serif" fontSize="130" fill="url(#deco-grad)" opacity="0.22"
              letterSpacing="0">安</text>

            {/* Wave ornament top */}
            <path d="M 44 110 C 80 85, 140 90, 180 110 C 220 130, 268 118, 276 95"
              fill="none" stroke="url(#deco-grad)" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M 44 120 C 80 95, 140 100, 180 120 C 220 140, 268 128, 276 105"
              fill="none" stroke="url(#deco-grad)" strokeWidth="1" strokeLinecap="round" />
            <circle cx="58" cy="90" r="4" fill="none" stroke="url(#deco-grad)" strokeWidth="1.2" />
            <circle cx="80" cy="82" r="2.5" fill="none" stroke="url(#deco-grad)" strokeWidth="1" />

            {/* Wave ornament bottom */}
            <path d="M 44 350 C 90 320, 160 326, 200 350 C 236 370, 265 362, 276 342"
              fill="none" stroke="url(#deco-grad)" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M 44 362 C 90 332, 160 338, 200 362 C 236 382, 265 374, 276 354"
              fill="none" stroke="url(#deco-grad)" strokeWidth="1" strokeLinecap="round" />
            <circle cx="136" cy="314" r="3.5" fill="none" stroke="url(#deco-grad)" strokeWidth="1.1" />
            <circle cx="204" cy="332" r="2.4" fill="none" stroke="url(#deco-grad)" strokeWidth="1" />

            {/* Vertical side text */}
            <text x="38" y="200" textAnchor="middle"
              fontFamily="'Noto Serif', serif" fontSize="11" fill="#d5be8c" fillOpacity="0.45"
              letterSpacing="6" writingMode="tb">江山社稷</text>
            <text x="282" y="200" textAnchor="middle"
              fontFamily="'Noto Serif', serif" fontSize="11" fill="#d5be8c" fillOpacity="0.45"
              letterSpacing="6" writingMode="tb">萬世基業</text>
          </svg>
        </div>
      </section>

      {/* ===== FEATURES SECTION ===== */}
      <section className="ms-features" id="trieu-dinh">
        <div className="ms-features-header">
          <div className="ms-section-ornament" aria-hidden="true">
            <span className="ms-orn-line" />
            <span className="ms-orn-diamond" />
            <span className="ms-orn-line" />
          </div>
          <h2 className="ms-section-title">
            <span className="ms-section-cn">四 大 重 器</span>
            <span className="ms-section-vi">Bốn Trụ Cột Vương Triều</span>
          </h2>
          <div className="ms-section-ornament" aria-hidden="true">
            <span className="ms-orn-line" />
            <span className="ms-orn-diamond" />
            <span className="ms-orn-line" />
          </div>
        </div>

        <div className="ms-features-grid">
          {FEATURES.map((f) => (
            <article key={f.title} className="ms-feature-card">
              <div className="ms-feature-icon" aria-hidden="true">{f.icon}</div>
              <div className="ms-feature-body">
                <h3 className="ms-feature-title">
                  {f.title}
                  <span className="ms-feature-cn">{f.sub}</span>
                </h3>
                <p className="ms-feature-desc">{f.desc}</p>
              </div>
              <div className="ms-feature-corner ms-feature-corner--tl" aria-hidden="true" />
              <div className="ms-feature-corner ms-feature-corner--tr" aria-hidden="true" />
              <div className="ms-feature-corner ms-feature-corner--bl" aria-hidden="true" />
              <div className="ms-feature-corner ms-feature-corner--br" aria-hidden="true" />
            </article>
          ))}
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="ms-footer">
        <div className="ms-footer-ornament" aria-hidden="true">
          <span className="ms-orn-line" />
          <span className="ms-orn-diamond" />
          <span className="ms-orn-line" />
        </div>
        <p className="ms-footer-cn">天下故長安 · 萬世不易</p>
        <p className="ms-footer-vi">Thiên Hạ Cố Trường An · Hệ Thống Quản Lý Quốc Gia</p>
        <p className="ms-footer-copy">© 2025 · Mọi quyền bảo lưu</p>
      </footer>
    </div>
  )
}
