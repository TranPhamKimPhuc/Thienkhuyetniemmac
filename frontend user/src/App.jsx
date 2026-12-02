import { useEffect, useState } from 'react'
import CoTrangHero from './components/CoTrangHero'
import BottomNav from './components/BottomNav'
import HoSoSection from './components/HoSoSection'
import PhongThanSection from './components/PhongThanSection'
import NganKhoSection from './components/NganKhoSection'
import TuongTienTuuMapSection from './components/TuongTienTuuMapSection'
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
    title: 'Đại Quốc · Thập Nhị Châu Toàn Đồ',
    sub: 'Sa Bàn 3D Sơn Hà Cổ Phong · 12 Châu Cương Thổ · 38 Huyện · 32 Trấn · 4 Quan Ải · 5 Tuyến Chiến Lược',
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
  { id: 'dong', title: 'ĐÔNG' },
  { id: 'tay', title: 'TÂY' },
  { id: 'nam', title: 'NAM' },
  { id: 'bac', title: 'BẮC' },
]

function App() {
  // 'intro' -> 'ready' (mounts main-site underneath lowered curtain) -> 'done' (curtain lifted & unmounted)
  const [stage, setStage] = useState('intro')
  const [activeTab, setActiveTab] = useState('trang-chu:gioi-thieu')
  // Giữ nguyên phiên đăng nhập của thành viên xuyên suốt khi chuyển qua các mục khác,
  // chỉ thoát khi thành viên đóng tab hoặc tải lại trang mới (F5 / Reload)
  const [loggedInUser, setLoggedInUser] = useState(null)

  const handleFocusMapDirection = (dirId) => {
    const iframe = document.getElementById('dai-quoc-3d-map-iframe')
    if (iframe && iframe.contentWindow) {
      iframe.contentWindow.postMessage({ type: 'FOCUS_DIRECTION', direction: dirId }, '*')
    }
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
        setAnnouncements(rows.filter((p) => p.category !== 'don-rut-thue-dan'))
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

                    {/* PHẦN I: PHẨM CẤP THÂN PHẬN — BỔNG LỘC & NGHĨA VỤ TRIỀU ĐÌNH */}
                    <div className="guscroll-open-columns">
                      {/* 1. Hoàng Đế */}
                      <div className="guscroll-open-col">
                        <span className="guscroll-col-num">I.01 · CỬU NGŨ CHÍ TÔN</span>
                        <h2 className="guscroll-col-title">Hoàng Đế Đương Triều</h2>
                        <div className="guscroll-col-lore">
                          Thiên tử ngự nơi cửu trùng, nắm giữ ngọc tỷ truyền quốc, thay trời hành đạo, thống lĩnh sơn hà xã tắc.
                        </div>
                        <div className="guscroll-col-specs">
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Ngân lượng khởi tạo:</span>
                            <span className="spec-val"><strong>50.000 lượng</strong></span>
                          </div>
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Nguyệt bổng triều đình:</span>
                            <span className="spec-val"><strong>20.000 lượng</strong> / tháng</span>
                          </div>
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Nghĩa vụ tô thuế:</span>
                            <span className="spec-val"><strong>5.000 lượng</strong> / kỳ định mức (trễ hạn phạt x2, x3)</span>
                          </div>
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Điền sản hoàng gia:</span>
                            <span className="spec-val"><strong>100 mẫu</strong> · Mỗi tuần sinh tự nhiên <strong>1.000 lượng</strong></span>
                          </div>
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Đặc quyền Quốc Khố:</span>
                            <span className="spec-val">Thống quản Quỹ Thuế Dân (làm đơn trích rút quốc sự) &amp; tham gia Tư Khố Vương Gia nếu thuộc hoàng tộc.</span>
                          </div>
                        </div>
                      </div>

                      {/* 2. Hoàng Thất */}
                      <div className="guscroll-open-col">
                        <span className="guscroll-col-num">I.02 · KIM CHI NGỌC DIỆP</span>
                        <h2 className="guscroll-col-title">Thân Thích Hoàng Thất</h2>
                        <div className="guscroll-col-lore">
                          Huyết mạch tông thất hoàng gia, cư ngụ chốn hoàng thành uy nghiêm, hưởng lộc trời và nghi chế tôn quý tột bậc.
                        </div>
                        <div className="guscroll-col-specs">
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Bổng lộc khởi tạo:</span>
                            <span className="spec-val"><strong>20.000 lượng</strong></span>
                          </div>
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Thu nhập hàng tháng:</span>
                            <span className="spec-val"><strong>10.000 lượng</strong> / tháng</span>
                          </div>
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Tô thuế triều đình:</span>
                            <span className="spec-val"><strong>3.500 lượng</strong> / kỳ (đã gồm phí nuôi gia binh & nô bộc)</span>
                          </div>
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Điền sản phong ấp:</span>
                            <span className="spec-val"><strong>50 mẫu</strong> · Mỗi tuần sinh <strong>500 lượng</strong></span>
                          </div>
                        </div>
                      </div>

                      {/* 3. Quan Lại */}
                      <div className="guscroll-open-col">
                        <span className="guscroll-col-num">I.03 · BÁ QUAN VĂN VÕ</span>
                        <h2 className="guscroll-col-title">Quan Lại (Thanh Xuất Thân)</h2>
                        <div className="guscroll-col-lore">
                          Quan viên nhập triều nhờ khoa cử bảng nhãn hoặc quân công tiến cử, túc trực Tam Tỉnh Lục Bộ, hết lòng phò tá xã tắc.
                        </div>
                        <div className="guscroll-col-specs">
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Bổng cấp khởi tạo:</span>
                            <span className="spec-val"><strong>10.000 lượng</strong></span>
                          </div>
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Nguyệt bổng triều đình:</span>
                            <span className="spec-val"><strong>5.000 lượng</strong> / tháng</span>
                          </div>
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Nghĩa vụ tô thuế:</span>
                            <span className="spec-val"><strong>1.500 lượng</strong> / kỳ định mức</span>
                          </div>
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Điền sản ban thưởng:</span>
                            <span className="spec-val"><strong>20 mẫu</strong> · Mỗi tuần sinh <strong>200 lượng</strong></span>
                          </div>
                        </div>
                      </div>

                      {/* 4. Thế Gia Quan Lại */}
                      <div className="guscroll-open-col">
                        <span className="guscroll-col-num">I.04 · DANH MÔN LÀM QUAN</span>
                        <h2 className="guscroll-col-title">Thế Gia Quan Lại</h2>
                        <div className="guscroll-col-lore">
                          Con cháu đại gia tộc bước chân vào quan lộ, vừa giữ vững gia thế trâm anh thế phiệt, vừa nắm giữ ấn tín chức sắc nơi triều đường.
                        </div>
                        <div className="guscroll-col-specs">
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Bổng cấp khởi tạo:</span>
                            <span className="spec-val"><strong>10.000 lượng</strong> <em>(gia tộc có người làm quan được cấp thêm quỹ riêng <strong>5.000 lượng</strong>)</em></span>
                          </div>
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Nguyệt bổng quan lại:</span>
                            <span className="spec-val"><strong>5.000 lượng</strong> + thưởng lộc thế gia quan <strong>2.000 lượng</strong> / tháng</span>
                          </div>
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Nghĩa vụ tô thuế:</span>
                            <span className="spec-val"><strong>1.500 lượng</strong> / kỳ định mức</span>
                          </div>
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Điền sản thế tộc:</span>
                            <span className="spec-val"><strong>20 mẫu</strong> · Mỗi tuần sinh <strong>200 lượng</strong></span>
                          </div>
                        </div>
                      </div>

                      {/* 5. Thế Gia */}
                      <div className="guscroll-open-col">
                        <span className="guscroll-col-num">I.05 · DANH MÔN VỌNG TỘC</span>
                        <h2 className="guscroll-col-title">Thế Gia Kinh Kỳ</h2>
                        <div className="guscroll-col-lore">
                          Hào môn đại tộc truyền đời, tích tụ gia tài vạn quán, nắm giữ gia phả thi thư và phủ đệ uy nghiêm, danh vọng chấn động kinh kỳ.
                        </div>
                        <div className="guscroll-col-specs">
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Gia tài khởi tạo:</span>
                            <span className="spec-val"><strong>10.000 lượng</strong> <em>(thân tộc có người tại triều được lập thêm quỹ riêng <strong>5.000 lượng</strong>)</em></span>
                          </div>
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Lợi tức hàng tháng:</span>
                            <span className="spec-val"><strong>5.000 lượng</strong> / tháng (hoa lợi sản nghiệp gia tộc)</span>
                          </div>
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Nghĩa vụ tô thuế:</span>
                            <span className="spec-val"><strong>1.500 lượng</strong> / kỳ định mức</span>
                          </div>
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Điền trang thừa kế:</span>
                            <span className="spec-val"><strong>20 mẫu</strong> · Mỗi tuần sinh <strong>200 lượng</strong></span>
                          </div>
                        </div>
                      </div>

                      {/* 6. Dân Buôn Dân Thường */}
                      <div className="guscroll-open-col">
                        <span className="guscroll-col-num">I.06 · BÁCH TÍNH PHỐ THỊ</span>
                        <h2 className="guscroll-col-title">Dân Buôn & Dân Thường</h2>
                        <div className="guscroll-col-lore">
                          Lương dân bách tính an cư lạc nghiệp, tiểu thương buôn bán giao thương tấp nập tại các khu phố phường Đông Thị, Tây Thị sầm uất.
                        </div>
                        <div className="guscroll-col-specs">
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Ngân lượng khởi tạo:</span>
                            <span className="spec-val"><strong>5.000 lượng</strong></span>
                          </div>
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Thu nhập hàng tháng:</span>
                            <span className="spec-val"><strong>2.500 lượng</strong> / tháng (lợi tức buôn bán mậu dịch)</span>
                          </div>
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Nghĩa vụ tô thuế:</span>
                            <span className="spec-val"><strong>300 lượng</strong> / kỳ định mức</span>
                          </div>
                          <div className="guscroll-col-spec-row">
                            <span className="spec-label">✦ Điền sản canh tác:</span>
                            <span className="spec-val"><strong>2 mẫu</strong> · Mỗi tuần sinh <strong>20 lượng</strong></span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* PHẦN II: THƯỞNG PHẠT ROLEPLAY */}
                    <div className="guscroll-open-columns">
                      <div className="guscroll-open-col guscroll-open-col--full">
                        <span className="guscroll-col-num">PHẦN II · QUY CHẾ VĂN ĐÀN</span>
                        <h2 className="guscroll-col-title">Thưởng & Phạt Diễn Xuất (Roleplay)</h2>
                        <p className="guscroll-col-text">
                          <strong>Thưởng diễn xuất:</strong> Bài role đăng tải đạt đủ 4 tiêu chuẩn điển lệ (gắn thẻ phù hợp, thời gian, địa điểm, thân phận và có sự đồng diễn) nhận ngay <strong>+100 lượng</strong>; cứ mỗi 100 từ văn tự (tính chuẩn xác theo Word) nhận thêm <strong>+20 lượng</strong> hoa hồng.<br />
                          <strong>Hình phạt đình trệ:</strong> Thần dân bỏ dở bài diễn hoặc để Quan Quản Trị phải đóng bài sau 72 canh giờ (tiếng) kể từ khi khai bút sẽ chịu phạt khấu trừ <strong>−350 lượng</strong>. Sau khi hoàn thành bổ khuyết, trình nộp chứng từ để triều đình phê chuẩn cấp lượng trong vòng 24 canh giờ.
                        </p>
                      </div>
                    </div>

                    {/* PHẦN III: GIAO THƯƠNG & QUỐC PHÁP THUẾ VỤ */}
                    <div className="guscroll-open-columns">
                      <div className="guscroll-open-col">
                        <span className="guscroll-col-num">PHẦN III.01 · GIAO THƯƠNG KINH KỲ</span>
                        <h2 className="guscroll-col-title">Chuyển Ngân Lượng & Bảng Phú Hộ</h2>
                        <p className="guscroll-col-text">
                          <strong>Chuyển lượng:</strong> Thần dân tự do giao dịch, tương trợ, chuyển ngân lượng trực tiếp giữa các tài khoản tại Sảnh Ngân Khố.<br />
                          <strong>Bảng Phong Thần Phú Hộ:</strong> 4 vị hào kiệt nắm giữ tích lũy bạc nhiều nhất thiên hạ sẽ tự động được triều đình khắc tên biểu dương trên <strong>Bảng Phong Thần I · Phú Giả Địch Quốc</strong>.
                        </p>
                      </div>

                      <div className="guscroll-open-col">
                        <span className="guscroll-col-num">PHẦN III.02 · QUỐC PHÁP THUẾ VỤ &amp; TƯ KHỐ THẾ GIA</span>
                        <h2 className="guscroll-col-title">Định Chế Tô Thuế &amp; Tư Khố Gia Tộc</h2>
                        <p className="guscroll-col-text">
                          <strong>Tô thuế đầu tháng:</strong> Toàn thể thần dân (bao gồm cả Hoàng Đế 5.000 lượng/kỳ) nộp trong <strong>2 tuần đầu mỗi tháng (ngày 01 – 14)</strong> tại Sảnh Ngân Khố. Nộp trễ bị nhân x2, tái phạm lần 3 nhân x3.<br />
                          <strong>Tư Khố Thế Gia:</strong> Thành viên của 8 thế gia (Minh, Cố, Ôn, Lữ, Phó, Trần, Lục và Vương Gia) có thể nộp tiền vào Tư Khố riêng của gia mình; chỉ Gia Chủ được quyền rút chi trả gia nô hoặc cấp con cái trong cùng thế gia.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : activeTab === 'huong-dan:map' ? (
                  <div className="guscroll-open-body map-under-construction-wrapper" style={{ padding: '4px' }}>
                    <TuongTienTuuMapSection />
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
