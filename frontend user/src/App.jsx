import { useEffect, useState } from 'react'
import CoTrangHero from './components/CoTrangHero'
import BottomNav from './components/BottomNav'
import HoSoSection from './components/HoSoSection'
import PhongThanSection from './components/PhongThanSection'
import NganKhoSection from './components/NganKhoSection'
import MusicPlayerDisc from './components/MusicPlayerDisc'
import {
  BambooSlipModal,
  HomeIntroAnnouncements,
  EventMailboxWidget,
  HorizontalBambooAnnouncements,
} from './components/UserAnnouncements'
import { supabaseFetch } from './services/supabase'
import './App.css'

/* Nội dung mẫu Lorem Ipsum cho từng mục & mục con */
const LOREM_PARAGRAPH_1 =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.'

const LOREM_PARAGRAPH_2 =
  'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.'

const LOREM_SHORT =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam.'

const PAGE_TITLES = {
  'trang-chu:gioi-thieu': { title: 'Giới Thiệu', sub: 'Thiên Khuyết Niệm Mặc · Giữa Chốn Phồn Hoa & Đoạn Tâm Tình Nhân Gian' },
  'trang-chu:cot-truyen': { title: 'Cốt Truyện Chính Tuyến', sub: 'Chính tuyến cốt truyện, ngay ngày gần đây sẽ hoàn thành.' },
  'trang-chu:thong-bao': { title: 'Cáo Thị & Chiếu Thư Triều Đình', sub: 'Bách Tịch Thông Báo · Thẻ Tre Cuộn Ngang Khai Phong Văn Tự' },
  'mang-xa-hoi': { title: 'Phong Thần', sub: 'Nhị Đại Bảng Phong Thần · Sắc phong danh hiệu & điển tích kinh kỳ' },
  'huong-dan:luat-le': { title: 'Luật Lệ Triều Đình', sub: 'Quy củ Hoàng Triều · Gia quy box Roleplay & Góc hình phạt nghiêm minh' },
  'huong-dan:huong-dan-chi-tiet': { title: 'Hướng Dẫn & Cẩm Nang Kinh Tế', sub: 'Hướng dẫn giao dịch Ngân Khố, nộp bằng chứng role & đóng xu thuế đầu tháng' },
  'huong-dan:map': {
    title: 'Đồ Bản Chiến Lược & Quốc Khố 3D',
    sub: 'Cửu Châu Sơn Hà · 31 Huyện · 23 Trấn · 4 Quan Ải · Thủy Hệ & Tam Đại Tuyến Lương - Tiền - Ngựa',
  },
  'ngan-kho': { title: 'Ngân Khố', sub: 'Quốc Khố Triều Đình · Chuyển tiền, Điền sản, Xu thuế & Bảng Phú Hộ' },
  'ho-so': { title: 'Hồ Sơ', sub: 'Lorem ipsum dolor sit amet consectetur' },
}

const BOX_ROYAL_RULES = [
  { chapter: 'ĐIỀU 01', heading: 'Lễ Độ & Tôn Ti', body: 'Toàn thể thành viên phải tôn trọng lẫn nhau, đặc biệt kính trọng Boss • QTV — bậc nắm quyền trị vì trong kinh thành.' },
  { chapter: 'ĐIỀU 02', heading: 'Xưng Hô Đúng Mực', body: 'Xưng hô đúng char, đúng thân phận, đúng vai vế trong mọi hoàn cảnh. Không được tự tiện thay đổi cách xưng hô.' },
  { chapter: 'ĐIỀU 03', heading: 'Thoát Char Phải Có Dấu', body: 'Khi thoát khỏi nhân vật để nói chuyện OOC, bắt buộc thêm ký hiệu “#” trước tin nhắn.' },
  { chapter: 'ĐIỀU 04', heading: 'Quy Chuẩn Bài Role', body: 'Mỗi bài role phải có đầy đủ: thời gian, địa điểm và đồng diễn — thiếu một trong ba yếu tố coi như vi phạm.' },
  { chapter: 'ĐIỀU 05', heading: 'Pro Off Khi Vắng Mặt', body: 'Off quá 4 ngày không có lý do bắt buộc phải làm đơn pro off. Không làm đơn coi là tự ý rời bỏ triều.' },
  { chapter: 'ĐIỀU 06', heading: 'Thủ Tục Ra Khỏi Triều', body: 'Muốn rời box phải làm đơn pro out và chờ duyệt. Tự ý out mà không thông qua thủ tục sẽ bị xử lý.' },
  { chapter: 'ĐIỀU 07', heading: 'Giữ Im Lặng Khi Được Lệnh', body: 'Khi Boss • QTV yêu cầu giữ im lặng, toàn thể thành viên — bất kể thân phận — phải tuân lệnh tuyệt đối.' },
  { chapter: 'ĐIỀU 08', heading: 'Xin Phép Trước Khi Thay Đổi', body: 'Muốn đổi biệt danh, thay icon, hoặc chỉnh sửa bất kỳ thành phần nào trong box đều phải xin phép trước.' },
  { chapter: 'ĐIỀU 09', heading: 'Cấm Gây Chiến & Chia Phe', body: 'Nghiêm cấm war, chia phe, kích động tranh cãi dưới mọi hình thức trong và ngoài box.' },
  { chapter: 'ĐIỀU 10', heading: 'Cấm Mang Drama Vào Triều', body: 'Nghiêm cấm đem mâu thuẫn, drama từ bên ngoài vào box. Triều đình là nơi an yên, không phải chiến trường cá nhân.' },
  { chapter: 'ĐIỀU 11', heading: 'Bảo Mật Nội Dung Triều', body: 'Nghiêm cấm leak tin nhắn, bài role, hình ảnh hoặc bất kỳ nội dung nào trong box ra ngoài.' },
  { chapter: 'ĐIỀU 12', heading: 'Cấm Spam Mọi Hình Thức', body: 'Nghiêm cấm spam chat, spam icon, spam voice dưới mọi hình thức. Làm phiền tập thể là xúc phạm triều đình.' },
  { chapter: 'ĐIỀU 13', heading: 'Cấm Toxic & Công Kích', body: 'Nghiêm cấm mọi hành vi toxic, công kích cá nhân, hoặc gây mất hòa khí trong cộng đồng.' },
  { chapter: 'ĐIỀU 14', heading: 'Không Tự Ý Chỉnh Sửa Nội Dung', body: 'Nghiêm cấm reup hoặc chỉnh sửa bảng char, lore, nội dung box khi chưa được sự đồng ý của Boss • QTV.' },
  { chapter: 'ĐIỀU 15', heading: 'Cấm Dùng Meta AI', body: 'Nghiêm cấm sử dụng Meta AI trong box dưới mọi hình thức. Vi phạm sẽ bị xử lý trực tiếp, không có ngoại lệ.' },
  { chapter: 'ĐIỀU 16', heading: 'Không Lạm Quyền Char', body: 'Nghiêm cấm lạm dụng quyền char, chức vị, thân phận để ép role, gây khó dễ hoặc tạo bất công trong triều.' },
  { chapter: 'ĐIỀU 17', heading: 'Cấm Nội Dung Nhạy Cảm', body: 'Nghiêm cấm gửi nội dung nhạy cảm, hình ảnh 🔞 hoặc đường link độc hại vào box dưới bất kỳ danh nghĩa nào.' },
  { chapter: 'ĐIỀU 18', heading: 'Giữ Nguyên Vẹn Thiết Chế Triều', body: 'Nghiêm cấm tự ý sửa đổi luật lệ, bài ghim, icon, ảnh nền, thiết lập box khi chưa có lệnh chỉ của Boss • QTV.' },
]

const MAP_DIRECTIONS = [
  {
    id: 'dong',
    title: 'ĐÔNG',
    staggerClass: 'hoso-strip--1',
    centerShift: '151px',
    cardImg: '/media/the-nhap-cu-1.png',
  },
  {
    id: 'tay',
    title: 'TÂY',
    staggerClass: 'hoso-strip--2',
    centerShift: '50px',
    cardImg: '/media/the-nhap-cu-2.png',
  },
  {
    id: 'nam',
    title: 'NAM',
    staggerClass: 'hoso-strip--3',
    centerShift: '-50px',
    cardImg: '/media/the-nhap-cu-3.png',
  },
  {
    id: 'bac',
    title: 'BẮC',
    staggerClass: 'hoso-strip--4',
    centerShift: '-151px',
    cardImg: '/media/the-nhap-cu-4.png',
  },
]

function App() {
  // 'intro' -> 'ready' (mounts main-site underneath lowered curtain) -> 'done' (curtain lifted & unmounted)
  const [stage, setStage] = useState('intro')
  const [activeTab, setActiveTab] = useState('trang-chu:gioi-thieu')
  // Giữ nguyên phiên đăng nhập của thành viên xuyên suốt khi chuyển qua các mục khác,
  // chỉ thoát khi thành viên đóng tab hoặc tải lại trang mới (F5 / Reload)
  const [loggedInUser, setLoggedInUser] = useState(null)
  const [hoveredMapDirId, setHoveredMapDirId] = useState(null)
  const [showMapCards, setShowMapCards] = useState(false)

  const handleFocusMapDirection = (dirId) => {
    setShowMapCards(false)
    setTimeout(() => {
      const iframe = document.getElementById('dai-quoc-3d-map-iframe')
      if (iframe && iframe.contentWindow) {
        iframe.contentWindow.postMessage({ type: 'FOCUS_DIRECTION', direction: dirId }, '*')
      }
    }, 80)
  }

  // Danh sách bài đăng thông báo từ Admin & bài thẻ tre dọc đang mở đọc
  const [announcements, setAnnouncements] = useState([])
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(true)
  const [selectedBambooPost, setSelectedBambooPost] = useState(null)

  const loadAnnouncements = async () => {
    try {
      const rows = await supabaseFetch('posts', {
        method: 'GET',
        query: 'status=eq.approved&select=*&order=created_at.desc',
      })
      if (Array.isArray(rows)) {
        setAnnouncements(rows)
      } else {
        setAnnouncements([])
      }
    } catch (err) {
      console.warn('[App] Lỗi tải thông báo:', err.message)
      setAnnouncements([])
    } finally {
      setLoadingAnnouncements(false)
    }
  }

  // Tải thông báo 1 lần khi mount (không cần tải lại mỗi khi chuyển tab)
  useEffect(() => {
    loadAnnouncements()
  }, [])

  const eventAnnouncements = (announcements || []).filter(
    (p) => p && (p.is_event || p.category === 'to-chuc-su-kien')
  )

  const [mainId, subId] = (activeTab || 'trang-chu:gioi-thieu').split(':')
  const currentInfo =
    PAGE_TITLES[activeTab] ||
    PAGE_TITLES[mainId] ||
    PAGE_TITLES['trang-chu:gioi-thieu'] ||
    { title: 'Giới Thiệu', sub: '' }

  // Hòm Thư Sự Kiện chỉ dành riêng cho người có tài khoản chính thức,
  // hoàn toàn ẩn đi đối với người chưa đăng nhập và tài khoản khách (Khách quan)
  const isRegisteredUser = Boolean(
    loggedInUser && !loggedInUser.role?.isGuest && loggedInUser.username
  )

  return (
    <>
      {stage !== 'intro' && (
        <main className="main-site">
          {/* Thanh Navbar cuộn chiếu ở trên & Các mục con nằm bên trái */}
          <BottomNav activeTab={activeTab} onChangeTab={setActiveTab} loggedInUser={loggedInUser} />

          {/* Nội dung nổi trực tiếp trên nền tranh sơn thủy (không có khung hộp hay nền mờ),
              căn thẳng mép với thanh Navbar */}
          <section className="guscroll-stage" aria-live="polite">
            {mainId === 'ho-so' ? (
              <div className="guscroll-open-content" key="ho-so-view">
                <HoSoSection
                  loggedInUser={loggedInUser}
                  onLoginUser={setLoggedInUser}
                />
              </div>
            ) : mainId === 'mang-xa-hoi' ? (
              <div className="guscroll-open-content" key={`phong-than-${subId || 'tu-dai-danh-canh'}`}>
                <PhongThanSection activeCategoryId={subId || 'tu-dai-danh-canh'} />
              </div>
            ) : mainId === 'ngan-kho' ? (
              <div className="guscroll-open-content" key="ngan-kho-view">
                <NganKhoSection
                  loggedInUser={loggedInUser}
                  activeSubTab={subId || 'transfer'}
                  onUpdateProfile={(freshProfile) => {
                    setLoggedInUser((prev) => (prev ? { ...prev, profile: freshProfile } : prev))
                  }}
                  onBackHome={() => setActiveTab('trang-chu:gioi-thieu')}
                  onGoToHoSo={() => setActiveTab('ho-so')}
                />
              </div>
            ) : (
              <article className="guscroll-open-content" key={activeTab}>
                {/* Tiêu đề & Phụ đề */}
                <header className="guscroll-open-header">
                  <h1 className="guscroll-open-title">{currentInfo.title}</h1>
                  <p className="guscroll-open-sub">{currentInfo.sub}</p>
                </header>

                {/* Đường chỉ mảnh phân cách có điểm thoi ngọc */}
                <div className="guscroll-open-rule" aria-hidden="true">
                  <span className="guscroll-open-rule-diamond" />
                  <span className="guscroll-open-rule-line" />
                </div>

                {/* Khi ở Trang Chủ -> Giới Thiệu: Khởi tự Kinh thành phồn hoa & Bảng Cáo thị */}
                {activeTab === 'trang-chu:gioi-thieu' ? (
                  <div className="guscroll-open-body intro-lore-wrapper">
                    {/* KHỐI VĂN GIỚI THIỆU KHỞI TỰ KINH THÀNH */}
                    <article className="intro-lore-card">
                      <div className="intro-lore-ornament-top" aria-hidden="true">
                        <span className="intro-lore-cloud">✦</span>
                        <span className="intro-lore-bar" />
                        <span className="intro-lore-badge">THIÊN KHUYẾT KINH THÀNH · KHỞI TỰ</span>
                        <span className="intro-lore-bar" />
                        <span className="intro-lore-cloud">✦</span>
                      </div>

                      <div className="intro-lore-body">
                        <p className="intro-lore-p intro-lore-p--first">
                          Giữa chốn kinh thành phồn hoa, vạn ngọn đèn hoa thắp sáng màn đêm, lầu son gác tía nối dài đến tận chân trời. Nơi đây có tửu lâu náo nhiệt, có giai nhân tuyệt sắc, có những cuộc tương phùng và cũng chẳng thiếu những lần biệt ly.
                        </p>
                        <p className="intro-lore-p">
                          Người đến vì vinh hoa, kẻ ở lại vì danh vọng. Một thành dung chứa muôn vàn câu chuyện, tưởng chừng chẳng có chỗ cho những tâm tư vụn vỡ. Ấy vậy mà giữa tiếng cười nói huyên náo, vẫn có một nỗi niệm âm thầm chẳng thể gọi tên.
                        </p>
                        <div className="intro-lore-quote-box">
                          <p className="intro-lore-quote-text">
                            ✦ Trăng treo trên Thiên Khuyết, gió lướt qua trường đình. Phồn hoa vẫn thế, năm tháng vẫn trôi, chỉ có một đoạn tâm tình lặng lẽ nằm sâu giữa cõi nhân gian. ✦
                          </p>
                        </div>
                      </div>

                      <div className="intro-lore-footer">
                        <span className="intro-lore-seal">『 THIÊN KHUYẾT NIỆM MẶC 』</span>
                      </div>
                    </article>

                    {/* BẢNG CÁO THỊ & CHIẾU THƯ MỚI TỪ QUẢN TRỊ VIÊN */}
                    <HomeIntroAnnouncements
                      posts={announcements}
                      loading={loadingAnnouncements}
                      onOpenPost={(post) => setSelectedBambooPost(post)}
                    />
                  </div>
                ) : activeTab === 'trang-chu:cot-truyen' ? (
                  <div className="guscroll-open-body cot-truyen-wrapper">
                    <div className="intro-lore-card" style={{ maxWidth: '820px', margin: '24px auto', textAlign: 'center' }}>
                      <div className="intro-lore-ornament-top" aria-hidden="true">
                        <span className="intro-lore-cloud">✦</span>
                        <span className="intro-lore-bar" />
                        <span className="intro-lore-badge">THIÊN THƯ KHỞI BÚT · CỐT TRUYỆN CHÍNH TUYẾN</span>
                        <span className="intro-lore-bar" />
                        <span className="intro-lore-cloud">✦</span>
                      </div>

                      <div className="intro-lore-body" style={{ padding: '32px 24px' }}>
                        <h2 style={{ fontFamily: 'Noto Serif, serif', fontSize: '24px', color: '#fffdf9', marginBottom: '16px', letterSpacing: '0.03em', textShadow: '0 2px 10px rgba(0,0,0,0.95)' }}>
                          Chính tuyến cốt truyện, ngay ngày gần đây sẽ hoàn thành.
                        </h2>
                        <div className="intro-lore-quote-box" style={{ maxWidth: '640px', margin: '0 auto' }}>
                          <p className="intro-lore-quote-text" style={{ fontSize: '15.5px', lineHeight: 1.8 }}>
                            ✦ Chư vị chính là từng nét chữ trong thiên thư này. ✦
                          </p>
                        </div>
                      </div>

                      <div className="intro-lore-footer">
                        <span className="intro-lore-seal">『 THIÊN KHUYẾT THIÊN THƯ 』</span>
                      </div>
                    </div>
                  </div>
                ) : activeTab === 'trang-chu:thong-bao' ? (
                  <div className="guscroll-open-body thongbao-wrapper">
                    <HorizontalBambooAnnouncements
                      posts={announcements}
                      loading={loadingAnnouncements}
                      onOpenPost={(post) => setSelectedBambooPost(post)}
                    />
                  </div>
                ) : activeTab === 'huong-dan:luat-le' ? (
                  <div className="guscroll-open-body luatle-wrapper">
                    {/* MỤC 1: THIẾT LUẬT QUY CỦ HOÀNG TRIỀU */}
                    <div className="luatle-section-card">
                      <div className="luatle-card-header">
                        <span className="luatle-card-kicker">勅令 · Sắc Lệnh Triều Đình</span>
                        <h3 className="luatle-section-title">⚔ THIẾT LUẬT HOÀNG TRIỀU · QUY CỦ NHẬP THÀNH ⚔</h3>
                        <p className="luatle-card-desc">Thần dân nhập triều bắt buộc đọc kỹ toàn bộ quy củ và ghi nhận "đã đọc" tại thư phòng nhập kinh. Phàm là con dân trong triều, ắt phải tuân theo điển chế.</p>
                      </div>
                      <div className="luatle-rules-grid">
                        {BOX_ROYAL_RULES.map((rule, idx) => (
                          <div key={idx} className="luatle-rule-card">
                            <div className="luatle-rule-top">
                              <h4 className="luatle-rule-heading">{rule.heading}</h4>
                              <span className="luatle-rule-chapter">{rule.chapter}</span>
                            </div>
                            <p className="luatle-rule-body">{rule.body}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* MỤC 2: GÓC HÌNH PHẠT (刑罚) */}
                    <div className="luatle-punish-card">
                      <div className="luatle-punish-header-ornament">
                        <span className="luatle-punish-kicker">刑罚 · Hình Phạt Triều Luật</span>
                        <h3 className="luatle-punish-title">⚖ ĐIỂN CHẾ HÌNH PHẠT · NGHIÊM KHẮC XỬ LUẬT ⚖</h3>
                        <p className="luatle-punish-sub">Triều luật bất dung — vi phạm tất bị xử phạt theo điển chế nghiêm minh. Không có ngoại lệ, không có ân xá quá ba lần.</p>
                      </div>
                      <div className="luatle-punish-grid">
                        <div className="luatle-punish-col">
                          <div className="luatle-punish-col-header">
                            <span>⚠ Đối Với Thần Dân (Nhân)</span>
                            <span className="luatle-punish-badge">THẦN DÂN</span>
                          </div>
                          <div className="luatle-punish-item">
                            <span className="luatle-punish-step">VI PHẠM LẦN 1</span>
                            <p>Nhắc nhở công khai + Chép phạt triều luật 100 lần trước toàn thể triều đình.</p>
                          </div>
                          <div className="luatle-punish-item">
                            <span className="luatle-punish-step">VI PHẠM LẦN 2</span>
                            <p>Chép phạt triều luật 500 lần — hạn định hoàn tất, trễ hạn xử nặng hơn.</p>
                          </div>
                          <div className="luatle-punish-item luatle-punish-item--severe">
                            <span className="luatle-punish-step">TÁI PHẠM LẦN 3</span>
                            <p>Tước đoạt danh phận / Thu hồi Char · Trục xuất khỏi Hoàng Triều.</p>
                          </div>
                          <div className="luatle-punish-item luatle-punish-item--severe">
                            <span className="luatle-punish-step">CỐ Ý CHỐNG ĐỐI</span>
                            <p>Trực tiếp khai trừ khỏi kinh thành — không khoan nhượng, không cứu xét.</p>
                          </div>
                        </div>

                        <div className="luatle-punish-col luatle-punish-col--boss">
                          <div className="luatle-punish-col-header">
                            <span>⚠ Đối Với Boss • QTV (Triều Quan)</span>
                            <span className="luatle-punish-badge luatle-punish-badge--boss">TRIỀU QUAN</span>
                          </div>
                          <div className="luatle-punish-item luatle-punish-item--severe">
                            <span className="luatle-punish-step">VI PHẠM QUY CỦ</span>
                            <p>Chịu hình phạt gấp đôi thần dân thường — quyền hạn càng lớn, trách nhiệm càng nặng.</p>
                          </div>
                          <div className="luatle-punish-item luatle-punish-item--severe">
                            <span className="luatle-punish-step">LẠM QUYỀN / BAO CHE</span>
                            <p>Trực tiếp bãi nhiệm, tước ấn tín quản lý · Mất toàn bộ đặc quyền trong triều.</p>
                          </div>
                          <div className="luatle-punish-quote-box">
                            <p className="luatle-punish-quote-text">
                              「 Cầm quyền chấp pháp ắt phải chí công vô tư · Kẻ lạm quyền ắt bị triều quy trừng trị 」
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="luatle-punish-slogan">
                        ✦ 「 Không phục quy củ — Tự rời khỏi triều, chớ trách triều đình nghiêm khắc 」 ✦
                      </div>
                    </div>
                  </div>
                ) : activeTab === 'huong-dan:huong-dan-chi-tiet' ? (
                  <div className="guscroll-open-body">
                    <p className="guscroll-open-paragraph">
                      <strong>Cẩm Nang Hướng Dẫn & Quy Chế Kinh Tế</strong>: Chi tiết về các hạn ngạch ngân lượng, cấp phát bổng lộc hàng tháng, quyền khai thác hoa lợi điền sản và thực hiện nghĩa vụ tô thuế đầu tháng đối với thần dân.
                    </p>

                    {/* PHẦN I: THÂN PHẬN VÀ THU NHẬP */}
                    <div className="guscroll-open-columns">
                      <div className="guscroll-open-col">
                        <span className="guscroll-col-num">I.01 · CỬU NGŨ CHÍ TÔN (VUA)</span>
                        <h2 className="guscroll-col-title">Hoàng Đế Đương Triều</h2>
                        <p className="guscroll-col-text">
                          Khởi tạo <strong>50.000 lượng</strong> · Hoàn toàn không cần đóng tô thuế · Điền sản: <strong>100 mẫu hoàng gia</strong>, mỗi tuần sinh <strong>1.000 lượng</strong> · Toàn quyền thống quản Quốc Khố.
                        </p>
                      </div>

                      <div className="guscroll-open-col">
                        <span className="guscroll-col-num">I.02 · KIM CHI NGỌC DIỆP</span>
                        <h2 className="guscroll-col-title">Thân Thích Hoàng Thất</h2>
                        <p className="guscroll-col-text">
                          Khởi tạo <strong>20.000 lượng</strong> · Thu nhập tháng <strong>10.000 lượng</strong> · Thuế nhà nước <strong>3.500 lượng</strong> (đã gồm phí nuôi binh và phí nô gia) · Điền sản: <strong>50 mẫu</strong>, mỗi tuần sinh <strong>500 lượng</strong>.
                        </p>
                      </div>
                    </div>

                    <div className="guscroll-open-columns">
                      <div className="guscroll-open-col">
                        <span className="guscroll-col-num">I.03 · BÁ QUAN VĂN VÕ</span>
                        <h2 className="guscroll-col-title">Quan Lại (Không Thuộc Thế Gia)</h2>
                        <p className="guscroll-col-text">
                          Khởi tạo <strong>10.000 lượng</strong> · Thu nhập tháng <strong>5.000 lượng</strong> · Tô thuế định kỳ <strong>1.500 lượng</strong> · Điền sản: <strong>20 mẫu</strong>, mỗi tuần sinh <strong>200 lượng</strong>.
                        </p>
                      </div>

                      <div className="guscroll-open-col">
                        <span className="guscroll-col-num">I.04 · DANH MÔN VỌNG TỘC</span>
                        <h2 className="guscroll-col-title">Thế Gia Và Quan Lại</h2>
                        <p className="guscroll-col-text">
                          Khởi tạo <strong>10.000 lượng</strong> (nếu gia đình có con làm quan, được thêm tài khoản riêng <strong>5.000 lượng</strong>) · Thu nhập tháng <strong>5.000 lượng</strong>, thưởng thêm cho quan lại <strong>2.000 lượng</strong> · Tô thuế <strong>1.500 lượng</strong> · Điền sản: <strong>20 mẫu</strong>, mỗi tuần sinh <strong>200 lượng</strong>.
                        </p>
                      </div>
                    </div>

                    <div className="guscroll-open-columns">
                      <div className="guscroll-open-col">
                        <span className="guscroll-col-num">I.05 · BÁCH TÍNH PHỐ THỊ</span>
                        <h2 className="guscroll-col-title">Dân Buôn & Dân Thường</h2>
                        <p className="guscroll-col-text">
                          Khởi tạo <strong>5.000 lượng</strong> · Thu nhập tháng <strong>2.500 lượng</strong> · Tô thuế định kỳ <strong>300 lượng</strong> · Điền sản: <strong>2 mẫu</strong>, mỗi tuần sinh <strong>20 lượng</strong>.
                        </p>
                      </div>

                      <div className="guscroll-open-col">
                        <span className="guscroll-col-num">II · THƯỞNG & PHẠT ROLE</span>
                        <h2 className="guscroll-col-title">Quy Chế Văn Đàn & Điển Tích</h2>
                        <p className="guscroll-col-text">
                          <strong>Thưởng:</strong> Bài role đủ 4 yếu tố (tag phù hợp nội dung, thời gian, địa điểm, thân phận, đồng diễn) nhận <strong>+100 lượng</strong>; mỗi 100 từ (đếm theo Word) nhận <strong>+20 lượng</strong>.<br />
                          <strong>Phạt:</strong> Drop bài hoặc để Admin đóng bài trong 72 tiếng từ khi bắt đầu bị phạt <strong>−350 lượng</strong>. Sau khi hoàn thành, nộp lại bằng chứng để Admin xét duyệt chuyển tiền trong vòng 24 tiếng.
                        </p>
                      </div>
                    </div>

                    <div className="guscroll-open-columns">
                      <div className="guscroll-open-col">
                        <span className="guscroll-col-num">III.01 · GIAO THƯƠNG KINH KỲ</span>
                        <h2 className="guscroll-col-title">Chuyển Tiền & Bảng Phú Hộ</h2>
                        <p className="guscroll-col-text">
                          <strong>Chuyển tiền:</strong> Chuyển lượng trực tiếp giữa các tài khoản trong Ngân Khố.<br />
                          <strong>Bảng Phú Hộ:</strong> 4 người có số tiền nhiều nhất trong Quốc Khố sẽ được tự động xếp hạng và vinh danh trên <strong>Bảng Phong Thần I · Phú Giả Địch Quốc</strong>.
                        </p>
                      </div>

                      <div className="guscroll-open-col">
                        <span className="guscroll-col-num">III.02 · QUỐC PHÁP THUẾ VỤ</span>
                        <h2 className="guscroll-col-title">Xu Thuế Đầu Mỗi Tháng</h2>
                        <p className="guscroll-col-text">
                          Xu thuế bắt buộc nộp vào <strong>đầu mỗi tháng</strong> tại Sảnh Ngân Khố. Nếu nộp <strong>trễ hoặc thiếu</strong> thì tháng sau thuế tự động <strong>nhân đôi (x2)</strong> mức thuế phải trả; nếu trễ đến lần thứ ba sẽ tự động <strong>nhân ba (x3)</strong>.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : activeTab === 'huong-dan:map' ? (
                  <div className="guscroll-open-body map-under-construction-wrapper">
                    {/* Thanh kim bài điều hướng Tứ Phương Cửu Châu cổ phong */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '10px',
                        marginBottom: '12px',
                        padding: '8px 14px',
                        background: 'linear-gradient(135deg, rgba(96, 36, 48, 0.88) 0%, rgba(62, 22, 30, 0.92) 100%)',
                        border: '1px solid rgba(255, 222, 160, 0.55)',
                        borderRadius: '10px',
                        boxShadow: '0 8px 24px rgba(24, 6, 10, 0.45), inset 0 0 0 1px rgba(255, 222, 160, 0.14)',
                        backdropFilter: 'blur(10px)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            fontSize: '12px',
                            fontWeight: 700,
                            color: '#ffe5a8',
                            letterSpacing: '0.06em',
                            textTransform: 'uppercase',
                            marginRight: '4px',
                          }}
                        >
                          ❖ TỨ PHƯƠNG CỬU CHÂU:
                        </span>
                        <button
                          type="button"
                          onClick={() => handleFocusMapDirection('trung')}
                          style={{
                            padding: '5px 12px',
                            borderRadius: '6px',
                            border: '1px solid rgba(255, 222, 160, 0.75)',
                            background: 'linear-gradient(135deg, #c93b4b 0%, #8e2331 100%)',
                            color: '#fff9eb',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            boxShadow: '0 2px 8px rgba(201, 59, 75, 0.35)',
                          }}
                        >
                          ★ TRUNG TÂM · HOÀNG KỲ
                        </button>
                        {MAP_DIRECTIONS.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => handleFocusMapDirection(d.id)}
                            style={{
                              padding: '5px 11px',
                              borderRadius: '6px',
                              border: '1px solid rgba(255, 222, 160, 0.38)',
                              background: 'rgba(42, 14, 20, 0.65)',
                              color: '#ffe8bd',
                              fontSize: '11.5px',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            PHƯƠNG {d.title}
                          </button>
                        ))}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={() => setShowMapCards((v) => !v)}
                          style={{
                            padding: '5px 12px',
                            borderRadius: '6px',
                            border: '1px solid rgba(255, 222, 160, 0.55)',
                            background: showMapCards
                              ? 'linear-gradient(135deg, #c93b4b 0%, #8e2331 100%)'
                              : 'rgba(46, 16, 22, 0.72)',
                            color: '#fff6e5',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {showMapCards ? '❖ XEM SA BÀN 3D' : '❖ THẺ TỨ PHƯƠNG'}
                        </button>
                        <a
                          href="/ban-do-3d/index.html"
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            padding: '5px 12px',
                            borderRadius: '6px',
                            border: '1px solid #ffe4a8',
                            background: 'linear-gradient(135deg, #b83242 0%, #7d1d29 100%)',
                            color: '#fff8ec',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            textDecoration: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                          }}
                        >
                          ⛶ TOÀN MÀN HÌNH
                        </a>
                      </div>
                    </div>

                    {showMapCards ? (
                      <div
                        className={`hoso-strips-gallery ${hoveredMapDirId ? 'hoso-strips-gallery--has-focus' : ''}`}
                        role="list"
                        aria-label="Tứ Phương Đồ Bản: Đông, Tây, Nam, Bắc"
                      >
                        {MAP_DIRECTIONS.map((dir) => {
                          const isFocused = hoveredMapDirId === dir.id
                          return (
                            <div
                              key={dir.id}
                              className={`hoso-strip-wrapper ${dir.staggerClass} ${isFocused ? 'hoso-strip-wrapper--focused' : ''}`}
                              style={{ '--center-shift': dir.centerShift }}
                              onMouseEnter={() => setHoveredMapDirId(dir.id)}
                              onMouseLeave={() => setHoveredMapDirId(null)}
                              role="listitem"
                            >
                              <button
                                type="button"
                                className="hoso-strip-btn"
                                onClick={() => handleFocusMapDirection(dir.id)}
                                onFocus={() => setHoveredMapDirId(dir.id)}
                                onBlur={() => setHoveredMapDirId(null)}
                                aria-label={dir.title}
                              >
                                <span className="hoso-card-top-rod" aria-hidden="true">
                                  <span className="hoso-card-rod-cap" />
                                  <span className="hoso-card-rod-bar" />
                                  <span className="hoso-card-rod-cap" />
                                </span>

                                <img
                                  src={dir.cardImg}
                                  alt={dir.title}
                                  className="hoso-strip-art-img"
                                  draggable="false"
                                />

                                <span className="hoso-card-bottom-rod" aria-hidden="true">
                                  <span className="hoso-card-rod-cap" />
                                  <span className="hoso-card-rod-bar" />
                                  <span className="hoso-card-rod-cap" />
                                </span>

                                <span className="hoso-strip-below-name">{dir.title}</span>
                              </button>
                            </div>
                          )
                        })}
                      </div>
                    ) : (
                      <div
                        style={{
                          width: '100%',
                          height: '76vh',
                          minHeight: '580px',
                          borderRadius: '12px',
                          overflow: 'hidden',
                          border: '1.5px solid rgba(255, 220, 155, 0.72)',
                          boxShadow: '0 18px 46px rgba(24, 6, 10, 0.65), inset 0 0 0 1px rgba(255, 222, 160, 0.2)',
                          background: 'radial-gradient(ellipse at 50% 42%, #7a3341 0%, #52202a 55%, #321219 100%)',
                        }}
                      >
                        <iframe
                          id="dai-quoc-3d-map-iframe"
                          src="/ban-do-3d/index.html"
                          title="Sa Bàn Sơn Hà Cổ Phong 3D — Đại Quốc"
                          style={{
                            width: '100%',
                            height: '100%',
                            border: 'none',
                            display: 'block',
                          }}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  /* Nội dung văn bản Lorem Ipsum nổi trực tiếp trên nền cho các mục khác */
                  <div className="guscroll-open-body">
                    <p className="guscroll-open-paragraph">{LOREM_PARAGRAPH_1}</p>
                    <p className="guscroll-open-paragraph">{LOREM_PARAGRAPH_2}</p>

                    <div className="guscroll-open-columns">
                      <div className="guscroll-open-col">
                        <span className="guscroll-col-num">01 · Lorem Ipsum</span>
                        <h2 className="guscroll-col-title">Consectetur Adipiscing Elit</h2>
                        <p className="guscroll-col-text">{LOREM_SHORT}</p>
                      </div>

                      <div className="guscroll-open-col">
                        <span className="guscroll-col-num">02 · Dolor Sit Amet</span>
                        <h2 className="guscroll-col-title">Eiusmod Tempor Incididunt</h2>
                        <p className="guscroll-col-text">{LOREM_SHORT}</p>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            )}
          </section>

          {/* Hòm Thư Sự Kiện nhỏ ở góc dưới bên phải trang User:
              Chỉ hiển thị cho người có tài khoản chính thức, ẩn hoàn toàn với người chưa đăng nhập hoặc khách vãng lai */}
          {isRegisteredUser && (
            <EventMailboxWidget
              eventPosts={eventAnnouncements}
              onOpenEventPost={(evPost) => setSelectedBambooPost(evPost)}
            />
          )}

          {/* Bài Thẻ Tre Dọc chi tiết nội dung khi User bấm vào đọc thông báo hoặc thư sự kiện */}
          <BambooSlipModal
            post={selectedBambooPost}
            onClose={() => setSelectedBambooPost(null)}
          />
        </main>
      )}

      {stage !== 'done' && (
        <CoTrangHero
          onReady={() => setStage('ready')}
          onDone={() => setStage('done')}
        />
      )}

      {/* Chiếc đĩa nhạc nhỏ xoay tròn bên trái: tự động phát nhạc nền khi vào trang, nhấn để bật/tắt */}
      <MusicPlayerDisc />
    </>
  )
}

export default App
