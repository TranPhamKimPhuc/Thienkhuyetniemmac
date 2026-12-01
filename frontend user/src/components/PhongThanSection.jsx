import { useEffect, useState } from 'react'
import { supabaseFetch } from '../services/supabase'
import './PhongThanSection.css'

/* 2 BẢNG PHONG THẦN & 6 MỤC CHÍNH HIỂN THỊ TRÊN TRANG PHONG THẦN CỦA BÊN USER
   - Di chuyển hoàn toàn bằng thanh nhánh nhỏ bên trái
   - Tên bảng đưa lên trên đầu
   - Bảng Phong Thần I: Khi di chuột qua thẻ có hiệu ứng NỞ HOA LẤP LÁNH (Blooming Blossom & Sparkles)
   - Bảng Phong Thần II: Khi di chuột qua thẻ có hiệu ứng TỐI MÀU & MƯA NHẸ (Darkening Mist & Gentle Rain) */
export const PHONG_THAN_BOARDS = [
  {
    id: 'bang-1',
    title: 'Bảng Phong Thần I · Nhã Phong Đài',
    effectMode: 'blossom',
    categories: [
      {
        id: 'tu-dai-danh-canh',
        order: '01',
        title: 'Tứ Đại Danh Cảnh',
        criteria: 'Sơn hà tuyệt sắc lưu thiên cổ, một nét phong hoa động cửu trùng.',
      },
      {
        id: 'thien-tac-chi-hop',
        order: '02',
        title: 'Thiên Tác Chi Hợp',
        criteria: 'Tơ hồng nguyệt lão se duyên định, cầm sắt giao hòa vạn kiếp chung.',
        isCouple: true,
      },
      {
        id: 'van-dan-tu-kiet',
        order: '03',
        title: 'Văn Đàn Tứ Kiệt',
        criteria: 'Bút điểm sương mai ngời cẩm tú, vạn quyển thi thư rạng đất trời.',
      },
      {
        id: 'phu-gia-dich-quoc',
        order: '04',
        title: 'Phú Giả Địch Quốc',
        criteria: 'Kim ngân vạn hộc khuynh thiên hạ, phú quý vinh hoa nhất kinh thành.',
        isWealthLeaderboard: true,
      },
    ],
  },
  {
    id: 'bang-2',
    title: 'Bảng Phong Thần II · Kỳ Nhân Các',
    effectMode: 'rain',
    categories: [
      {
        id: 'tu-hung',
        order: '05',
        title: 'Tứ Hung',
        criteria: 'Uy chấn thiên nhai kinh nhật nguyệt, một bước phong ba dậy cửu châu.',
      },
      {
        id: 'phong-nguyet-tu-cong-tu',
        order: '06',
        title: 'Phong Nguyệt Tứ Công Tử',
        criteria: 'Vung nhẹ thiên kim cười thế sự, áo gấm đêm trường rợp bóng hoa.',
      },
      {
        id: 'tuy-sinh-mong-tu',
        order: '07',
        title: 'Túy Sinh Mộng Tử',
        criteria: 'Ba ngàn vò rượu say nhân thế, gối mộng trường canh mặc tỉnh mê.',
      },
    ],
  },
]

const ROLE_LABELS = {
  'hoang-de': 'Vua (Hoàng Đế)',
  'hoang-that': 'Người Hoàng Thất',
  'quan-trieu-dinh': 'Quan Triều Đình',
  'the-gia': 'Người Thế Gia',
  'the-gia-quan-lai': 'Quan Lại Thuộc Thế Gia',
  'nguoi-dan': 'Người Dân',
  'khach-quan': 'Khách Quan Ghé Thăm',
}

const SLOT_TITLES = [
  { slot: 1, label: 'Đệ Nhất', plaqueLabel: 'ĐỆ NHẤT', staggerClass: 'pthan-card--stagger-low' },
  { slot: 2, label: 'Đệ Nhị', plaqueLabel: 'ĐỆ NHỊ', staggerClass: 'pthan-card--stagger-high' },
  { slot: 3, label: 'Đệ Tam', plaqueLabel: 'ĐỆ TAM', staggerClass: 'pthan-card--stagger-low' },
  { slot: 4, label: 'Đệ Tứ', plaqueLabel: 'ĐỆ TỨ', staggerClass: 'pthan-card--stagger-high' },
]

/* Vòng la bàn tinh tú & trăng vàng cổ phong phía sau dãy thẻ bài */
function CelestialCompassBackdrop() {
  return (
    <svg
      className="pthan-celestial-ring"
      viewBox="0 0 600 600"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="300"
        cy="300"
        r="272"
        stroke="rgba(245, 224, 184, 0.22)"
        strokeWidth="1.2"
        strokeDasharray="4 8"
      />
      <circle
        cx="300"
        cy="300"
        r="244"
        stroke="rgba(245, 224, 184, 0.34)"
        strokeWidth="1.5"
      />
      <circle
        cx="300"
        cy="300"
        r="224"
        stroke="rgba(251, 218, 222, 0.2)"
        strokeWidth="1"
        strokeDasharray="2 5"
      />
      <circle
        cx="300"
        cy="300"
        r="182"
        stroke="rgba(245, 224, 184, 0.16)"
        strokeWidth="1"
      />
      <line x1="300" y1="16" x2="300" y2="584" stroke="rgba(245, 224, 184, 0.14)" strokeWidth="1" />
      <line x1="16" y1="300" x2="584" y2="300" stroke="rgba(245, 224, 184, 0.14)" strokeWidth="1" />
      <line x1="98" y1="98" x2="502" y2="502" stroke="rgba(245, 224, 184, 0.1)" strokeWidth="1" />
      <line x1="502" y1="98" x2="98" y2="502" stroke="rgba(245, 224, 184, 0.1)" strokeWidth="1" />
    </svg>
  )
}

/* Chim én vàng kim & sóng mây lượn ở chân bảng */
function GoldenWavesAndBirds() {
  return (
    <svg
      className="pthan-golden-waves"
      viewBox="0 0 988 110"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="pthanWaveGold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f5e6b8" stopOpacity="0.08" />
          <stop offset="30%" stopColor="#fce2c4" stopOpacity="0.48" />
          <stop offset="70%" stopColor="#e8b4bc" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#f5e6b8" stopOpacity="0.08" />
        </linearGradient>
      </defs>

      <path
        d="M -20,88 C 140,32 290,104 480,62 C 660,22 820,92 1010,44 L 1010,115 L -20,115 Z"
        fill="url(#pthanWaveGold)"
        opacity="0.32"
      />
      <path
        d="M -20,76 C 165,24 315,96 500,52 C 685,12 835,84 1010,36"
        stroke="url(#pthanWaveGold)"
        strokeWidth="1.8"
      />
      <path
        d="M -20,95 C 190,48 360,108 545,68 C 720,32 855,95 1010,58"
        stroke="rgba(252, 226, 196, 0.35)"
        strokeWidth="1.1"
        strokeDasharray="5 6"
      />

      <path
        d="M 118,52 C 132,38 148,38 158,48 C 146,46 135,50 126,60 C 122,56 120,54 118,52 Z"
        fill="#fce2c4"
        fillOpacity="0.72"
      />
      <path
        d="M 824,34 C 838,20 854,20 864,30 C 852,28 841,32 832,42 C 828,38 826,36 824,34 Z"
        fill="#fce2c4"
        fillOpacity="0.72"
      />
      <path
        d="M 868,48 C 878,38 890,38 898,45 C 888,44 880,47 874,54 Z"
        fill="#fce2c4"
        fillOpacity="0.52"
      />
    </svg>
  )
}

/* Hiệu ứng NỞ HOA ĐÀO LẤP LÁNH khi di chuột vào thẻ của Bảng Phong Thần I */
function BloomingBlossomOverlay() {
  return (
    <div className="pthan-fx-blossom" aria-hidden="true">
      {/* Hoa đào 5 cánh nở bung ở góc trên & góc dưới thẻ */}
      <svg className="pthan-bloom-flower pthan-bloom-flower--top" viewBox="0 0 64 64" fill="none">
        <g fill="rgba(255, 226, 232, 0.85)" stroke="#fce2c4" strokeWidth="0.8">
          <path d="M32 8 C37 16 39 24 32 30 C25 24 27 16 32 8 Z" />
          <path d="M54 24 C46 29 38 31 34 25 C40 18 48 19 54 24 Z" />
          <path d="M46 50 C38 45 34 38 37 32 C44 35 48 42 46 50 Z" />
          <path d="M18 50 C16 42 20 35 27 32 C30 38 26 45 18 50 Z" />
          <path d="M10 24 C16 19 24 18 30 25 C26 31 18 29 10 24 Z" />
        </g>
        <circle cx="32" cy="29" r="3.5" fill="#fce2c4" />
      </svg>

      <svg className="pthan-bloom-flower pthan-bloom-flower--bottom" viewBox="0 0 64 64" fill="none">
        <g fill="rgba(255, 218, 226, 0.78)" stroke="#fce2c4" strokeWidth="0.8">
          <path d="M32 8 C37 16 39 24 32 30 C25 24 27 16 32 8 Z" />
          <path d="M54 24 C46 29 38 31 34 25 C40 18 48 19 54 24 Z" />
          <path d="M46 50 C38 45 34 38 37 32 C44 35 48 42 46 50 Z" />
          <path d="M18 50 C16 42 20 35 27 32 C30 38 26 45 18 50 Z" />
          <path d="M10 24 C16 19 24 18 30 25 C26 31 18 29 10 24 Z" />
        </g>
        <circle cx="32" cy="29" r="3.2" fill="#fce2c4" />
      </svg>

      {/* Các hạt ánh kim & cánh hoa lấp lánh bay lên */}
      <span className="pthan-sparkle pthan-sparkle--1" />
      <span className="pthan-sparkle pthan-sparkle--2" />
      <span className="pthan-sparkle pthan-sparkle--3" />
      <span className="pthan-sparkle pthan-sparkle--4" />
      <span className="pthan-sparkle pthan-sparkle--5" />
      <span className="pthan-petal pthan-petal--1" />
      <span className="pthan-petal pthan-petal--2" />
      <span className="pthan-petal pthan-petal--3" />
    </div>
  )
}

/* Hiệu ứng TỐI MÀU & MƯA NHẸ khi di chuột vào thẻ của Bảng Phong Thần II */
function DarkRainOverlay() {
  return (
    <div className="pthan-fx-rain" aria-hidden="true">
      <div className="pthan-rain-shroud" />
      <span className="pthan-raindrop pthan-raindrop--1" />
      <span className="pthan-raindrop pthan-raindrop--2" />
      <span className="pthan-raindrop pthan-raindrop--3" />
      <span className="pthan-raindrop pthan-raindrop--4" />
      <span className="pthan-raindrop pthan-raindrop--5" />
      <span className="pthan-raindrop pthan-raindrop--6" />
      <span className="pthan-raindrop pthan-raindrop--7" />
      <span className="pthan-raindrop pthan-raindrop--8" />
    </div>
  )
}

export default function PhongThanSection({ activeCategoryId = 'tu-dai-danh-canh' }) {
  const [nominations, setNominations] = useState([])
  const [loading, setLoading] = useState(true)
  const [votingId, setVotingId] = useState(null)

  const loadPhongThanData = async () => {
    setLoading(true)
    try {
      const rows = await supabaseFetch('phong_than_nominations', {
        method: 'GET',
        query: 'select=*&order=slot_order.asc,votes_count.desc,created_at.desc',
      })
      setNominations(Array.isArray(rows) ? rows : [])
    } catch (err) {
      console.warn('[PhongThanSection] Lỗi tải Bảng Phong Thần:', err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPhongThanData()
  }, [])

  const handleVote = async (item) => {
    if (!item?.id || votingId === item.id) return
    setVotingId(item.id)
    const nextVotes = (Number(item.votes_count) || 0) + 1
    try {
      await supabaseFetch('phong_than_nominations', {
        method: 'PATCH',
        query: `id=eq.${encodeURIComponent(item.id)}`,
        body: { votes_count: nextVotes },
      })
      setNominations((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, votes_count: nextVotes } : row))
      )
    } catch (err) {
      console.warn('[VotePhongThan]', err.message)
    } finally {
      setVotingId(null)
    }
  }

  // Tìm Bảng Phong Thần (Bảng I hoặc Bảng II) & Mục đang được chọn từ thanh nhánh bên trái
  const currentBoard =
    PHONG_THAN_BOARDS.find((b) =>
      b.categories.some((c) => c.id === activeCategoryId)
    ) || PHONG_THAN_BOARDS[0]

  const activeCategory =
    currentBoard.categories.find((c) => c.id === activeCategoryId) ||
    currentBoard.categories[0]

  const isBoardOne = currentBoard.id === 'bang-1'

  const approvedInCategory = nominations
    .filter((n) => n.category_id === activeCategory.id && n.status === 'approved')
    .sort((a, b) => (a.slot_order || 1) - (b.slot_order || 1))

  const fourSlots = SLOT_TITLES.map((slotMeta, idx) => {
    const exactMatch = approvedInCategory.find(
      (item) => Number(item.slot_order) === slotMeta.slot
    )
    const fallbackMatch = !exactMatch ? approvedInCategory[idx] : null
    return {
      ...slotMeta,
      holder: exactMatch || fallbackMatch || null,
    }
  })

  return (
    <div
      className={`pthan-stage-showcase ${
        isBoardOne ? 'pthan-stage--board-1' : 'pthan-stage--board-2'
      }`}
    >
      {/* Vòng tinh bàn vàng kim mờ phía sau dãy thẻ bài */}
      <CelestialCompassBackdrop />

      {/* =========================================================
          TÊN BẢNG ĐƯA LÊN TRÊN ĐẦU (ĐÃ XÓA NÚT ĐỀ CỬ / BÌNH CHỌN & DÃY 3 NÚT NGANG)
          ========================================================= */}
      <header className="pthan-top-emblem">
        <div className="pthan-footer-kicker-row">
          <span className="pthan-floret" aria-hidden="true">✿</span>
          <span className="pthan-footer-board-name">{currentBoard.title}</span>
          <span className="pthan-floret" aria-hidden="true">✿</span>
        </div>

        <h1 className="pthan-top-calligraphy">
          {activeCategory.title}
        </h1>

        <p className="pthan-footer-criteria">
          ✿ {activeCategory.criteria} ✿
        </p>
      </header>

      {/* =========================================================
          DÃY 4 THẺ BÀI DỌC XẾP SOLE CAO - THẤP
          - Bảng 1: Di chuột vào thẻ có hiệu ứng NỞ HOA LẤP LÁNH (BloomingBlossomOverlay)
          - Bảng 2: Di chuột vào thẻ có hiệu ứng TỐI MÀU & MƯA NHẸ (DarkRainOverlay)
          ========================================================= */}
      <div className="pthan-cards-parade" role="list" aria-label={activeCategory.title}>
        {fourSlots.map(({ slot, label, plaqueLabel, staggerClass, holder }) => (
          <article
            key={slot}
            role="listitem"
            className={`pthan-portrait-card ${staggerClass} ${
              isBoardOne ? 'pthan-portrait-card--blossom' : 'pthan-portrait-card--rain'
            } ${holder ? 'pthan-portrait-card--filled' : 'pthan-portrait-card--vacant'}`}
          >
            {/* Khung viền vàng kim ngoài vát 4 góc */}
            <div className="pthan-card-outer-bezel">
              {/* Khung viền mảnh bên trong + Lớp nền LÀM MỜ hoặc HÌNH ẢNH do Admin đưa lên */}
              <div
                className={`pthan-card-frosted-canvas ${
                  holder?.image_url ? 'pthan-card-frosted-canvas--has-img' : ''
                }`}
              >
                {/* Nếu Admin có chèn hình ảnh cho thẻ này thì hiển thị hình ảnh chân dung / danh cảnh phía sau */}
                {holder?.image_url ? (
                  <div className="pthan-card-artwork-wrap" aria-hidden="true">
                    <img
                      src={holder.image_url}
                      alt=""
                      className="pthan-card-artwork-img"
                    />
                    <div className="pthan-card-artwork-shade" />
                  </div>
                ) : null}

                {/* Lớp hiệu ứng khi di chuột: Bảng 1 nở hoa lấp lánh | Bảng 2 tối màu & mưa nhẹ */}
                {isBoardOne ? <BloomingBlossomOverlay /> : <DarkRainOverlay />}

                {/* Ánh trăng & sương mây làm mờ phía trên đỉnh thẻ + dây chuông tua rua rủ xuống */}
                <div className="pthan-card-mist-header" aria-hidden="true">
                  <span className="pthan-hanging-drop pthan-hanging-drop--1" />
                  <span className="pthan-hanging-drop pthan-hanging-drop--2" />
                  <span className="pthan-hanging-drop pthan-hanging-drop--3" />
                </div>

                {/* Vòng hào quang mờ ở tâm thẻ */}
                <div className="pthan-card-blur-orb" aria-hidden="true" />

                {/* Nội dung chính giữa tấm kính làm mờ */}
                <div className="pthan-card-center-body">
                  <span className="pthan-slot-kicker">{label}</span>

                  {loading ? (
                    <p className="pthan-vacant-text">Đang khai mở...</p>
                  ) : holder ? (
                    <>
                      <h2 className="pthan-holder-main-name">
                        {holder.display_name || holder.username}
                        {holder.partner_username ? (
                          <span className="pthan-couple-heart">
                            ♥ {holder.partner_display_name || holder.partner_username}
                          </span>
                        ) : null}
                      </h2>

                      <span className="pthan-holder-subrole">
                        {ROLE_LABELS[holder.role] || 'Danh Sĩ Kinh Kỳ'}
                      </span>

                      <div className="pthan-card-divider" aria-hidden="true">
                        <span className="pthan-card-divider-dot" />
                      </div>

                      {/* Điển tích từ Mạng Xã Hội */}
                      {holder.trigger_reason ? (
                        <p className="pthan-holder-reason">
                          {holder.trigger_reason}
                        </p>
                      ) : null}

                      {/* Lời phê / Ghi chú của Quản Trị Viên hiển thị trên bảng cho bên User đọc */}
                      {holder.admin_public_note ? (
                        <div className="pthan-admin-scroll-note">
                          <span className="pthan-admin-note-tag">Châu Phê Đài Quản Trị</span>
                          <p className="pthan-admin-note-content">
                            “{holder.admin_public_note}”
                          </p>
                        </div>
                      ) : null}
                    </>
                  ) : (
                    <div className="pthan-vacant-box">
                      <span className="pthan-vacant-seal">Hư Vị Dĩ Đãi</span>
                      <p className="pthan-vacant-text">
                        Danh vị đang để trống chờ Quản Trị Viên sắc phong từ bình chọn & điển tích của thành viên
                      </p>
                    </div>
                  )}
                </div>

                {/* Thẻ bài dọc nhỏ ở góc dưới bên trái: ĐỆ NHẤT, ĐỆ NHỊ, ĐỆ TAM, ĐỆ TỨ */}
                <div className="pthan-corner-plaque">
                  <span className="pthan-plaque-rank">{plaqueLabel}</span>
                  <span className="pthan-plaque-line" aria-hidden="true" />
                  {holder ? (
                    <button
                      type="button"
                      className="pthan-plaque-vote-btn"
                      onClick={() => handleVote(holder)}
                      disabled={votingId === holder.id}
                      title="Nhấn để bình chọn / tán thưởng"
                    >
                      <span>❀</span>
                      <span>{holder.votes_count || 0}</span>
                    </button>
                  ) : (
                    <span className="pthan-plaque-empty">Chờ xét</span>
                  )}
                </div>
              </div>
            </div>

            {/* Dây tua rua nhỏ thả dưới đáy thẻ bài */}
            <div className="pthan-card-bottom-tassel" aria-hidden="true">
              <span className="pthan-tassel-line" />
              <span className="pthan-tassel-bead" />
            </div>
          </article>
        ))}
      </div>

      {/* Sóng mây vàng kim & cánh chim én ở chân bảng */}
      <footer className="pthan-grand-footer" aria-hidden="true">
        <GoldenWavesAndBirds />
      </footer>
    </div>
  )
}
