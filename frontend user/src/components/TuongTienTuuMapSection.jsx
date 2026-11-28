import React, { useState, useRef, useEffect, useMemo } from 'react'
import './TuongTienTuuMapSection.css'

/* =========================================================
   DỮ LIỆU ĐỊA LÝ & CHIẾN LƯỢC TƯƠNG TIẾN TỬU (将进酒)
   Phản ánh trung thực 6 Đại Cương Vực và mạng lưới thành trì,
   quan ải, thủy hệ từ 2 bản đồ nguyên tác.
   ========================================================= */

export const TUONG_TIEN_TUU_REGIONS = [
  {
    id: 'khuat-do',
    name: 'Tám Thành Khuất Đô',
    shortName: 'Khuất Đô',
    chinese: '阒都 · 八城',
    badge: '👑',
    color: '#d4495b',
    ruler: 'Hoàng Đế Đại Chu · Thái Hậu · Bát Đại Thế Gia · Cẩm Y Vệ',
    forces: 'Cấm Quân (Tiêu Trì Dã thống lĩnh) · Bát Lực Doanh · Cẩm Y Vệ',
    quote: 'Khuất Đô là chiếc lồng son tráng lệ nhất thiên hạ, giam lỏng mãnh hổ và phượng hoàng.',
    description:
      'Kinh đô hoa lệ của vương triều Đại Chu, trung tâm chính trị quyền lực tối cao. Được bao bọc bởi Tám Thành vệ tinh (Xuân, Tuyên, Tha, Dịch, Thuyền, Tân, Vụ, Đan) và các cảng biển Vĩnh Nghi, Vĩnh Tuyên. Nơi đây từng giam giữ Thẩm Trạch Xuyên sau thảm án Trà Thạch.',
    focusCoords: { x: 38, y: 39, zoom: 1.6 },
  },
  {
    id: 'ly-bac',
    name: 'Ly Bắc (Thiết Kỵ Trấn Biên)',
    shortName: 'Ly Bắc',
    chinese: '离北 · 铁骑',
    badge: '🐎',
    color: '#3978a8',
    ruler: 'Ly Bắc Vương Tiêu Phương Trí · Thế Tử Tiêu Ký Minh · Tổng Đốc Tiêu Trì Dã',
    forces: 'Ly Bắc Thiết Kỵ (Thiết kỵ vô địch thiên hạ, giáp nặng đao dài)',
    quote: 'Chỉ cần cờ sói của Thiết kỵ Ly Bắc còn cắm trên thảo nguyên, mười hai bộ Bác Linh quyết không qua nổi Hồng Nhạn.',
    description:
      'Vùng thảo nguyên và núi tuyết bao la giáp mạn bắc dãy Hồng Nhạn. Nơi đồn trú của Thiết Kỵ Ly Bắc với Ba Đại Doanh Liễu Dương, Đường lương Ly Bắc, Biên Bắc và ba trạm tiền tiêu Sa Nhất, Sa Nhị, Sa Tam canh giữ sa mạc.',
    focusCoords: { x: 74, y: 22, zoom: 1.5 },
  },
  {
    id: 'trung-bac',
    name: 'Sáu Châu Trung Bắc',
    shortName: 'Trung Bắc',
    chinese: '中博 · 六州',
    badge: '🛡️',
    color: '#8b5a9f',
    ruler: 'Phủ Quân Thẩm Trạch Xuyên (Thẩm Lan Chu) · Đôn Châu · Trà Châu',
    forces: 'Trung Bắc Dũng Sĩ · Đoan Châu Vệ Đội · Cấm Quân ngoại viện',
    quote: 'Từ hố chôn Trà Thạch bước lên, ta muốn vùng đất ngập máu này nở ra hoa nở thơm ngát.',
    description:
      'Gồm Đoan Châu, Trà Châu, Tỉ Châu, Đôn Châu, Đăng Châu, Phàn Châu. Từng chịu thảm kịch Trà Thạch khi bốn vạn quân Trung Bắc bị giặc Ngoại Xâm thảm sát. Sau này trở thành bàn đạp hùng mạnh nhất giúp Thẩm Trạch Xuyên quật khởi xoay vần càn khôn.',
    focusCoords: { x: 62, y: 56, zoom: 1.5 },
  },
  {
    id: 'khai-dong',
    name: 'Năm Quận Khải Đông',
    shortName: 'Khải Đông',
    chinese: '启东 · 五郡',
    badge: '⚔️',
    color: '#b84236',
    ruler: 'Đại Tướng Quân Thích Trúc Âm · Tổng Binh Lục Quảng Bạch',
    forces: 'Khải Đông Biên Kỵ (Chiến kỵ linh hoạt thiện chiến vùng thảo trạch)',
    quote: 'Nữ soái nắm trong tay mười vạn trọng binh, Tỏa Thiên Quan một tấc núi sông không nhượng.',
    description:
      'Gồm 5 quận chiến lược: Quận Trừ, Quận Thương, Quận Sách, Quận Xích, Quận Biên. Nơi canh phòng mạn đông nam với huyết mạch Tỏa Thiên Quan và bức tường thiên nhiên Dãy Thiên Phi Khuyết. Thích gia nhiều đời trung liệt bảo vệ bờ cõi.',
    focusCoords: { x: 68, y: 72, zoom: 1.4 },
  },
  {
    id: 'quyet-tay',
    name: 'Quyết Tây (Vựa Lúa Thiên Hạ)',
    shortName: 'Quyết Tây',
    chinese: '厥西 · 粮仓',
    badge: '🌾',
    color: '#d69e3d',
    ruler: 'Bố Chánh Sứ Giang Thanh Sơn · Thương nhân muối lúa',
    forces: 'Tuần Phủ Quân · Vệ Dân Đoàn đê La Mộc',
    quote: 'Quyết Tây no đủ, thiên hạ định tâm; La Mộc đê vững, muôn dân an cư.',
    description:
      'Vựa lương thực màu mỡ giàu có nhất vương triều, nơi cung cấp lúa gạo nuôi dưỡng quan quân và kinh thành. Có công trình đê La Mộc vĩ đại và mạng lưới kênh đào giao thương sầm uất.',
    focusCoords: { x: 34, y: 66, zoom: 1.4 },
  },
  {
    id: 'hong-nhan',
    name: 'Dãy Hồng Nhạn (Hồng Nhạn Sơn)',
    shortName: 'Hồng Nhạn',
    chinese: '鸿雁山脉',
    badge: '🏔️',
    color: '#5a6b7c',
    ruler: 'Phong Hỏa Đài · Đô Đốc Trấn Bắc Lục Quảng Bạch (Lạc Hà Quan)',
    forces: 'Binh đồn trú quan ải · Phong hỏa dịch binh',
    quote: 'Hồng Nhạn tuyết trắng ngàn năm phủ, súng ngựa phong trần chí anh hùng.',
    description:
      'Dãy núi tuyết trùng điệp sừng sững tựa bức tường thành phương Bắc ngăn cách thảo nguyên mênh mông với nội lục. Có Lạc Hà Quan ở mạn tây và các trạm dịch canh gác sấm sét ngày đêm.',
    focusCoords: { x: 50, y: 14, zoom: 1.4 },
  },
]

export const TUONG_TIEN_TUU_HOTSPOTS = [
  // 1. TÁM THÀNH KHUẤT ĐÔ & PHỤC VÙNG
  {
    id: 'khuat-do-city',
    name: 'Khuất Đô (Kinh Sư)',
    regionId: 'khuat-do',
    type: 'capital',
    icon: '👑',
    x: 37.8,
    y: 38.8,
    importance: 'major',
    subTitle: 'Đại Chu Đế Thành · Minh Lý Đường',
    desc: 'Trung tâm quyền lực, nơi cư ngụ của bậc Cửu Ngũ Chí Tôn, thái hậu và bát đại thế gia dòng dõi ngàn vàng.',
  },
  {
    id: 'lac-ha-quan',
    name: 'Lạc Hà Quan',
    regionId: 'hong-nhan',
    type: 'pass',
    icon: '⛩️',
    x: 30.6,
    y: 17.2,
    importance: 'major',
    subTitle: 'Hùng Quan Dưới Chân Núi Hồng Nhạn',
    desc: 'Quan ải hiểm yếu trọng trấn do Lục Quảng Bạch canh giữ, ngăn ngừa rợ thảo nguyên đánh bọc sườn Khuất Đô.',
  },
  {
    id: 'song-bang',
    name: 'Sông Băng',
    regionId: 'khuat-do',
    type: 'river',
    icon: '🌊',
    x: 48.6,
    y: 28.5,
    importance: 'major',
    subTitle: 'Dòng Sông Băng Lạnh Buốt Cốt Tủy',
    desc: 'Huyết mạch đường thủy mùa hạ, đóng băng thành đường kỵ mã vào mùa đông, nối Tám Thành với mạn bắc.',
  },
  {
    id: 'thanh-xuan',
    name: 'Thành Xuân',
    regionId: 'khuat-do',
    type: 'town',
    icon: '🏰',
    x: 32.2,
    y: 33.5,
    importance: 'minor',
    subTitle: '1 trong 8 Thành Vệ Tinh',
    desc: 'Thành trì trù phú bảo vệ cửa ngõ phía Tây Bắc của Khuất Đô.',
  },
  {
    id: 'thanh-tuyen',
    name: 'Thành Tuyên',
    regionId: 'khuat-do',
    type: 'town',
    icon: '🏰',
    x: 35.8,
    y: 31.5,
    importance: 'minor',
    subTitle: 'Thành Trì Trọng Yếu Phía Bắc',
    desc: 'Nơi tập kết quân dụng và xe ngựa của các đại gia tộc kinh kỳ.',
  },
  {
    id: 'thanh-tha',
    name: 'Thành Tha',
    regionId: 'khuat-do',
    type: 'town',
    icon: '🏰',
    x: 39.8,
    y: 33.2,
    importance: 'minor',
    subTitle: 'Cửa Ngõ Đông Bắc',
    desc: 'Điểm nút tuần phòng liên kết Khuất Đô và Sông Băng.',
  },
  {
    id: 'thanh-dich',
    name: 'Thành Dịch',
    regionId: 'khuat-do',
    type: 'town',
    icon: '🏰',
    x: 27.5,
    y: 28.5,
    importance: 'minor',
    subTitle: 'Tiền Tiêu Tây Bắc',
    desc: 'Trấn thủ tuyến vận chuyển ngựa và lương thảo sang mạn Tây.',
  },
  {
    id: 'cang-vinh-nghi',
    name: 'Cảng Vĩnh Nghi',
    regionId: 'khuat-do',
    type: 'port',
    icon: '⚓',
    x: 25.2,
    y: 24.2,
    importance: 'minor',
    subTitle: 'Cảng Biển Cửa Sông Mạn Bắc',
    desc: 'Bến cảng giao thương sầm uất nối với hải thuyền duyên hải.',
  },
  {
    id: 'nui-phong',
    name: 'Núi Phong',
    regionId: 'khuat-do',
    type: 'mountain',
    icon: '⛰️',
    x: 34.2,
    y: 43.8,
    importance: 'minor',
    subTitle: 'Phong Sơn Hiểm Trở',
    desc: 'Dãy núi gồ ghề bao bọc bảo vệ sườn nam của kinh đô Khuất Đô.',
  },

  // 2. LY BẮC & CHIẾN TUYẾN THIẾT KỴ
  {
    id: 'ba-dai-doanh',
    name: 'Ba Đại Doanh Liễu Dương',
    regionId: 'ly-bac',
    type: 'military',
    icon: '⚔️',
    x: 67.2,
    y: 22.4,
    importance: 'major',
    subTitle: 'Đại Doanh Trại Của Thiết Kỵ Ly Bắc',
    desc: 'Nơi đồn trú và rèn binh luyện mã của Thiết Kỵ Ly Bắc dưới trướng Tiêu gia. Ngựa chiến ngàn dặm, giáp thép sáng rực.',
  },
  {
    id: 'duong-luong-ly-bac',
    name: 'Đường Lương Ly Bắc',
    regionId: 'ly-bac',
    type: 'supply',
    icon: '🌾',
    x: 67.5,
    y: 27.8,
    importance: 'minor',
    subTitle: 'Tuyến Vận Lương Huyết Mạch',
    desc: 'Con đường vận chuyển quân nhu và lương thực thiết yếu từ nội địa ra tuyến đầu Liễu Dương.',
  },
  {
    id: 'bien-bac',
    name: 'Biên Bắc',
    regionId: 'ly-bac',
    type: 'pass',
    icon: '🛡️',
    x: 74.2,
    y: 31.8,
    importance: 'minor',
    subTitle: 'Tiền Tiêu Biên Giới Phía Bắc',
    desc: 'Vọng gác tối cao của Ly Bắc trước biển cát sa mạc Bác Linh.',
  },
  {
    id: 'song-tra-thach',
    name: 'Sông Trà Thạch',
    regionId: 'ly-bac',
    type: 'river',
    icon: '🩸',
    x: 83.5,
    y: 23.5,
    importance: 'major',
    subTitle: 'Hố Chôn Lịch Sử Đẫm Máu',
    desc: 'Dòng sông biên giới nơi bốn vạn quân dân Trung Bắc bị vùi thây, khởi nguồn cho toàn bộ sóng gió hận thù của Tương Tiến Tửu.',
  },
  {
    id: 'sa-nhat',
    name: 'Sa Nhất',
    regionId: 'ly-bac',
    type: 'military',
    icon: '🚩',
    x: 82.2,
    y: 10.5,
    importance: 'minor',
    subTitle: 'Trạm Tiền Tiêu Thứ Nhất Trên Cát',
    desc: 'Vọng lâu quan sát tuần sát ngựa chiến tiền tiêu trên sa mạc.',
  },
  {
    id: 'sa-nhi',
    name: 'Sa Nhị',
    regionId: 'ly-bac',
    type: 'military',
    icon: '🚩',
    x: 78.8,
    y: 18.2,
    importance: 'minor',
    subTitle: 'Trạm Tiền Tiêu Thứ Hai',
    desc: 'Trạm hỏa đài báo động khi kỵ binh giặc xâm nhập.',
  },
  {
    id: 'sa-tam',
    name: 'Sa Tam',
    regionId: 'ly-bac',
    type: 'military',
    icon: '🚩',
    x: 79.2,
    y: 28.5,
    importance: 'minor',
    subTitle: 'Trạm Tiền Tiêu Thứ Ba',
    desc: 'Cửa ải đón tiếp đoàn tiếp tế và tuần tra giáp Sông Trà Thạch.',
  },

  // 3. SÁU CHÂU TRUNG BẮC
  {
    id: 'doan-chau',
    name: 'Đoan Châu',
    regionId: 'trung-bac',
    type: 'town',
    icon: '🏯',
    x: 64.2,
    y: 64.5,
    importance: 'major',
    subTitle: 'Căn Cứ Đầu Não Của Phủ Quân',
    desc: 'Nơi Thẩm Trạch Xuyên xây dựng nền tảng quyền lực, quy tụ nhân sĩ trung trinh và luyện binh mã tinh nhuệ.',
  },
  {
    id: 'tra-chau',
    name: 'Trà Châu',
    regionId: 'trung-bac',
    type: 'town',
    icon: '🍵',
    x: 58.2,
    y: 57.8,
    importance: 'minor',
    subTitle: 'Châu Phủ Giao Thương Trà & Lụa',
    desc: 'Vùng đồi trà trù phú được giải phóng khỏi ách cường hào tham nhũng.',
  },
  {
    id: 'phan-chau',
    name: 'Phàn Châu',
    regionId: 'trung-bac',
    type: 'town',
    icon: '🏰',
    x: 59.5,
    y: 69.8,
    importance: 'minor',
    subTitle: 'Châu Phủ Mạn Nam Trung Bắc',
    desc: 'Cửa ngõ tiếp giáp dải núi Thiên Phi Khuyết và Năm Quận Khải Đông.',
  },
  {
    id: 'thien-phi-khuyet',
    name: 'Thiên Phi Khuyết',
    regionId: 'trung-bac',
    type: 'mountain',
    icon: '🏔️',
    x: 58.6,
    y: 53.6,
    importance: 'major',
    subTitle: 'Dãy Núi Hiểm Trở Chia Đôi Bắc Nam',
    desc: 'Bức tường đá tự nhiên sừng sững ngăn cách giữa Sáu Châu Trung Bắc và Năm Quận Khải Đông.',
  },

  // 4. NĂM QUẬN KHẢI ĐÔNG
  {
    id: 'toa-thien-quan',
    name: 'Tỏa Thiên Quan',
    regionId: 'khai-dong',
    type: 'pass',
    icon: '⛩️',
    x: 76.8,
    y: 61.2,
    importance: 'major',
    subTitle: 'Đại Hùng Quan Khải Đông',
    desc: 'Hùng quan chọc trời trấn thủ phía Đông, do Đại tướng quân Thích Trúc Âm chỉ huy Khải Đông Biên Kỵ tử thủ bảo vệ bờ cõi.',
  },
  {
    id: 'quan-tru',
    name: 'Quận Trừ',
    regionId: 'khai-dong',
    type: 'town',
    icon: '🛡️',
    x: 52.8,
    y: 64.5,
    importance: 'minor',
    subTitle: '1 trong 5 Quận Khải Đông',
    desc: 'Quận thành đồn trú cung ứng quân trang chiến mã cho tiền tuyến.',
  },
  {
    id: 'quan-thuong',
    name: 'Quận Thương',
    regionId: 'khai-dong',
    type: 'town',
    icon: '🛡️',
    x: 57.8,
    y: 70.2,
    importance: 'minor',
    subTitle: 'Quận Thành Trọng Yếu',
    desc: 'Nơi tập hợp thương nhân và doanh trại hậu cần quân sự Khải Đông.',
  },
  {
    id: 'quan-bien',
    name: 'Quận Biên',
    regionId: 'khai-dong',
    type: 'town',
    icon: '🛡️',
    x: 69.5,
    y: 72.5,
    importance: 'minor',
    subTitle: 'Biên Quận Giáp Hải Duyên',
    desc: 'Phòng tuyến hỗ trợ đắc lực cho Tỏa Thiên Quan khi chiến tranh bùng nổ.',
  },
]

export default function TuongTienTuuMapSection() {
  // Chế độ xem: 'overview' (Đại Cục Sơn Hà - Ảnh 1) | 'detail' (Vi Mô Phủ Thành - Ảnh 2) | '3d' (Sa bàn 3D)
  const [viewMode, setViewMode] = useState('overview')

  // Trạng thái thu phóng & kéo rê bản đồ (Zoom & Pan)
  const [scale, setScale] = useState(1)
  const [translate, setTranslate] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })

  // Bộ lọc hiển thị mốc (Filter layer)
  const [activeFilter, setActiveFilter] = useState('all') // 'all' | 'capital' | 'military' | 'river' | 'town'

  // Điểm mốc đang được chọn / xem chi tiết
  const [selectedHotspot, setSelectedHotspot] = useState(null)
  const [selectedRegion, setSelectedRegion] = useState(null)

  // Tìm kiếm địa danh
  const [searchQuery, setSearchQuery] = useState('')

  const containerRef = useRef(null)

  // Xử lý kéo rê chuột (Pan)
  const handleMouseDown = (e) => {
    if (viewMode === '3d') return
    // Chỉ kích hoạt khi click chuột trái và không phải click vào nút bấm
    if (e.button !== 0) return
    if (e.target.closest('.tuong-map-hotspot') || e.target.closest('.tuong-map-tool-btn')) return

    setIsDragging(true)
    setDragStart({ x: e.clientX - translate.x, y: e.clientY - translate.y })
  }

  const handleMouseMove = (e) => {
    if (!isDragging || viewMode === '3d') return
    setTranslate({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    })
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  // Cuộn chuột để Zoom in / Zoom out mượt mà
  const handleWheel = (e) => {
    if (viewMode === '3d') return
    e.preventDefault()
    const zoomFactor = e.deltaY < 0 ? 1.15 : 0.88
    setScale((prev) => Math.min(3.2, Math.max(0.75, prev * zoomFactor)))
  }

  // Nút điều khiển zoom
  const handleZoomIn = () => setScale((prev) => Math.min(3.2, prev + 0.25))
  const handleZoomOut = () => setScale((prev) => Math.max(0.75, prev - 0.25))
  const handleResetZoom = () => {
    setScale(1)
    setTranslate({ x: 0, y: 0 })
    setSelectedHotspot(null)
    setSelectedRegion(null)
  }

  // Nhảy nhanh đến một cương vực
  const handleJumpToRegion = (region) => {
    setSelectedRegion(region)
    setSelectedHotspot(null)
    if (region.focusCoords) {
      const containerW = containerRef.current?.clientWidth || 900
      const containerH = containerRef.current?.clientHeight || 600

      const targetX = (50 - region.focusCoords.x) * (containerW / 100) * 0.8
      const targetY = (50 - region.focusCoords.y) * (containerH / 100) * 0.8

      setScale(region.focusCoords.zoom)
      setTranslate({ x: targetX, y: targetY })
    }
  }

  // Chọn điểm mốc
  const handleSelectHotspot = (spot, e) => {
    e?.stopPropagation()
    setSelectedHotspot(spot)
    const foundReg = TUONG_TIEN_TUU_REGIONS.find((r) => r.id === spot.regionId)
    if (foundReg) setSelectedRegion(foundReg)
  }

  // Lọc danh sách điểm mốc theo bộ lọc và tìm kiếm
  const visibleHotspots = useMemo(() => {
    return TUONG_TIEN_TUU_HOTSPOTS.filter((spot) => {
      // Bộ lọc loại hình
      if (activeFilter === 'capital' && spot.type !== 'capital') return false
      if (activeFilter === 'military' && spot.type !== 'military' && spot.type !== 'pass') return false
      if (activeFilter === 'river' && spot.type !== 'river' && spot.type !== 'port') return false
      if (activeFilter === 'town' && spot.type !== 'town' && spot.type !== 'supply') return false

      // Tìm kiếm từ khóa
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase()
        const matchName = spot.name.toLowerCase().includes(q)
        const matchSub = spot.subTitle?.toLowerCase().includes(q)
        const matchDesc = spot.desc?.toLowerCase().includes(q)
        return matchName || matchSub || matchDesc
      }

      // Ở chế độ tổng quan, ưu tiên hiện mốc major; ở chế độ chi tiết hiện toàn bộ
      if (viewMode === 'overview' && spot.importance === 'minor') return false

      return true
    })
  }, [activeFilter, searchQuery, viewMode])

  return (
    <div className="tuong-map-wrapper">
      {/* =========================================================
          1. THANH ĐIỀU HƯỚNG HOÀNG TRIỀU & CHỌN CHẾ ĐỘ XEM
          ========================================================= */}
      <header className="tuong-map-header">
        <div className="tuong-map-title-row">
          <div className="tuong-map-logo-group">
            <span className="tuong-map-seal-icon" aria-hidden="true">將</span>
            <div className="tuong-map-title-texts">
              <h2 className="tuong-map-title">ĐỒ BẢN SƠN HÀ · TƯƠNG TIẾN TỬU</h2>
              <span className="tuong-map-subtitle">
                Cửu Châu Lãnh Thổ · Thiết Kỵ Ly Bắc · Bát Thành Khuất Đô · Lục Châu Trung Bắc · Tỏa Thiên Quan
              </span>
            </div>
          </div>

          {/* CHUYỂN ĐỔI CHẾ ĐỘ XEM: ĐẠI CỤC / CHI TIẾT / SA BÀN 3D */}
          <div className="tuong-map-mode-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'overview'}
              className={`tuong-mode-tab ${viewMode === 'overview' ? 'tuong-mode-tab--active' : ''}`}
              onClick={() => {
                setViewMode('overview')
                handleResetZoom()
              }}
            >
              <span className="tuong-tab-symbol">🌟</span>
              <span>Đại Cục Sơn Hà (Ảnh 1)</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'detail'}
              className={`tuong-mode-tab ${viewMode === 'detail' ? 'tuong-mode-tab--active' : ''}`}
              onClick={() => {
                setViewMode('detail')
                handleResetZoom()
              }}
            >
              <span className="tuong-tab-symbol">📜</span>
              <span>Vi Mô Phủ Thành (Ảnh 2)</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={viewMode === '3d'}
              className={`tuong-mode-tab ${viewMode === '3d' ? 'tuong-mode-tab--active' : ''}`}
              onClick={() => setViewMode('3d')}
            >
              <span className="tuong-tab-symbol">🏯</span>
              <span>Sa Bàn 3D</span>
            </button>
          </div>
        </div>

        {/* DÒNG TIÊU ĐIỂM: ĐỊNH VỊ NHANH 6 CƯƠNG VỰC */}
        {viewMode !== '3d' && (
          <div className="tuong-map-regions-bar">
            <span className="tuong-bar-kicker">❖ CƯƠNG VỰC TRỌNG YẾU:</span>
            <div className="tuong-regions-scroll">
              {TUONG_TIEN_TUU_REGIONS.map((reg) => {
                const isActive = selectedRegion?.id === reg.id
                return (
                  <button
                    key={reg.id}
                    type="button"
                    className={`tuong-reg-pill ${isActive ? 'tuong-reg-pill--active' : ''}`}
                    onClick={() => handleJumpToRegion(reg)}
                    title={reg.name}
                  >
                    <span className="tuong-reg-badge">{reg.badge}</span>
                    <span>{reg.shortName}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </header>

      {/* =========================================================
          2. KHU VỰC BẢN ĐỒ CHÍNH (CANVAS / INTERACTIVE PARCHMENT)
          ========================================================= */}
      <div className="tuong-map-stage-frame">
        {/* Họa tiết đồng cổ 4 góc cung đình */}
        <span className="tuong-corner tuong-corner--tl" aria-hidden="true" />
        <span className="tuong-corner tuong-corner--tr" aria-hidden="true" />
        <span className="tuong-corner tuong-corner--bl" aria-hidden="true" />
        <span className="tuong-corner tuong-corner--br" aria-hidden="true" />

        {viewMode === '3d' ? (
          /* =========================================================
             CHẾ ĐỘ SA BÀN 3D (THREE.JS)
             ========================================================= */
          <div className="tuong-3d-iframe-wrap">
            <iframe
              id="tuong-tien-tuu-3d-iframe"
              src="/ban-do-3d/index.html"
              title="Sa Bàn Sơn Hà Cổ Phong 3D — Tương Tiến Tửu"
              className="tuong-3d-iframe"
            />
          </div>
        ) : (
          /* =========================================================
             CHẾ ĐỘ BẢN ĐỒ CỔ TRANH 2D (NGUYÊN BẢN TƯƠNG TIẾN TỬU)
             ========================================================= */
          <div
            ref={containerRef}
            className={`tuong-parchment-viewport ${isDragging ? 'tuong-parchment-viewport--dragging' : ''}`}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
          >
            {/* Lớp nền canvas có thể zoom & pan */}
            <div
              className="tuong-map-pan-layer"
              style={{
                transform: `translate(${translate.x}px, ${translate.y}px) scale(${scale})`,
                transformOrigin: '50% 50%',
              }}
            >
              {/* Ảnh bản đồ cổ Tương Tiến Tửu nguyên tác */}
              <div className="tuong-map-image-wrapper">
                <img
                  src={
                    viewMode === 'overview'
                      ? '/media/tuong-tien-tuu-map-overview.jpg'
                      : '/media/tuong-tien-tuu-map-detail-aligned.jpg'
                  }
                  alt={
                    viewMode === 'overview'
                      ? 'Bản Đồ Đại Cục Tương Tiến Tửu'
                      : 'Bản Đồ Vi Mô Châu Huyện Tương Tiến Tửu'
                  }
                  className="tuong-map-parchment-img"
                  draggable={false}
                />

                {/* Các điểm mốc Hotspots tương tác đặt nổi trên mặt bản đồ */}
                <div className="tuong-map-hotspots-overlay" aria-label="Các điểm chiến lược">
                  {visibleHotspots.map((spot) => {
                    const isSelected = selectedHotspot?.id === spot.id
                    return (
                      <div
                        key={spot.id}
                        className={`tuong-map-hotspot tuong-map-hotspot--${spot.type} tuong-map-hotspot--${spot.importance} ${
                          isSelected ? 'tuong-map-hotspot--selected' : ''
                        }`}
                        style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                        onClick={(e) => handleSelectHotspot(spot, e)}
                        title={`${spot.name} (${spot.subTitle})`}
                      >
                        <span className="tuong-hotspot-pin">
                          <span className="tuong-hotspot-pulse" aria-hidden="true" />
                          <span className="tuong-hotspot-core">{spot.icon}</span>
                        </span>
                        <span className="tuong-hotspot-label">{spot.name}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* BÁT QUÁI LA BÀN CHỈ HƯỚNG CỔ PHONG Ở GÓC BẢN ĐỒ */}
            <div className="tuong-compass-rose" aria-hidden="true">
              <span className="tuong-compass-direction tuong-compass-direction--n">Bắc (Ly Bắc)</span>
              <span className="tuong-compass-direction tuong-compass-direction--s">Nam (Khải Đông)</span>
              <span className="tuong-compass-direction tuong-compass-direction--w">Tây</span>
              <span className="tuong-compass-direction tuong-compass-direction--e">Đông</span>
              <div className="tuong-compass-needle" />
            </div>

            {/* ẤN CHƯƠNG THIÊN KHUYẾT NIỆM MẠC CHÌM */}
            <div className="tuong-watermark-seal" aria-hidden="true">
              <span className="tuong-seal-text">天闕念莫</span>
              <span className="tuong-seal-sub">將進酒 · 輿圖</span>
            </div>

            {/* BỘ ĐIỀU KHIỂN NỔI BÊN PHẢI BẢN ĐỒ */}
            <div className="tuong-floating-controls" aria-label="Bộ điều khiển thu phóng">
              <button
                type="button"
                className="tuong-ctrl-btn"
                onClick={handleZoomIn}
                title="Phóng To Bản Đồ (+)"
              >
                +
              </button>
              <button
                type="button"
                className="tuong-ctrl-btn tuong-ctrl-btn--reset"
                onClick={handleResetZoom}
                title="Đặt lại góc nhìn toàn đồ (100%)"
              >
                {Math.round(scale * 100)}%
              </button>
              <button
                type="button"
                className="tuong-ctrl-btn"
                onClick={handleZoomOut}
                title="Thu Nhỏ Bản Đồ (-)"
              >
                −
              </button>
            </div>

            {/* THANH BỘ LỌC VÀ TÌM KIẾM BÊN DƯỚI */}
            <div className="tuong-bottom-filter-bar">
              <div className="tuong-filter-pills">
                <span className="tuong-filter-label">Bộ Lọc:</span>
                {[
                  { id: 'all', label: 'Toàn Bộ' },
                  { id: 'capital', label: '👑 Kinh Đô & Cương Vực' },
                  { id: 'military', label: '⚔️ Doanh Trại & Quan Ải' },
                  { id: 'river', label: '🌊 Sông Ngòi & Cảng Biển' },
                  { id: 'town', label: '🏰 Thành Trì & Phủ Huyện' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`tuong-filter-btn ${activeFilter === f.id ? 'tuong-filter-btn--active' : ''}`}
                    onClick={() => setActiveFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Ô TÌM KIẾM ĐỊA DANH */}
              <div className="tuong-search-wrap">
                <input
                  type="text"
                  className="tuong-search-input"
                  placeholder="Tìm thành, quan ải, sông..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="tuong-search-clear"
                    onClick={() => setSearchQuery('')}
                    title="Xóa tìm kiếm"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* =========================================================
            3. CUỘN CHIẾU THÔNG TIN ĐỊA DANH (LORE PARCHMENT CARD)
            Hiển thị khi click vào điểm mốc hoặc cương vực
            ========================================================= */}
        {(selectedHotspot || selectedRegion) && (
          <aside className="tuong-lore-drawer" aria-label="Thông tin địa danh">
            <div className="tuong-lore-card">
              <button
                type="button"
                className="tuong-lore-close-btn"
                onClick={() => {
                  setSelectedHotspot(null)
                  setSelectedRegion(null)
                }}
                title="Đóng cuộn chiếu"
              >
                ✕
              </button>

              <div className="tuong-lore-header">
                <span className="tuong-lore-badge">
                  {selectedHotspot ? selectedHotspot.icon : selectedRegion?.badge}
                </span>
                <div className="tuong-lore-titles">
                  <h3 className="tuong-lore-title">
                    {selectedHotspot ? selectedHotspot.name : selectedRegion?.name}
                  </h3>
                  <span className="tuong-lore-subtitle">
                    {selectedHotspot ? selectedHotspot.subTitle : selectedRegion?.chinese}
                  </span>
                </div>
              </div>

              <div className="tuong-lore-body">
                {selectedHotspot && (
                  <p className="tuong-lore-desc">{selectedHotspot.desc}</p>
                )}

                {selectedRegion && (
                  <>
                    <div className="tuong-lore-field">
                      <span className="tuong-lore-field-label">⚔️ Trấn Thủ / Cai Quản:</span>
                      <strong className="tuong-lore-field-val">{selectedRegion.ruler}</strong>
                    </div>

                    <div className="tuong-lore-field">
                      <span className="tuong-lore-field-label">🛡️ Quân Lực Đồn Trú:</span>
                      <strong className="tuong-lore-field-val">{selectedRegion.forces}</strong>
                    </div>

                    {selectedRegion.quote && (
                      <blockquote className="tuong-lore-quote">
                        "{selectedRegion.quote}"
                      </blockquote>
                    )}

                    <p className="tuong-lore-desc" style={{ marginTop: '10px' }}>
                      {selectedRegion.description}
                    </p>
                  </>
                )}
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* CHÚ THÍCH DƯỚI BẢN ĐỒ */}
      <footer className="tuong-map-footer">
        <span>✦ Hướng dẫn: Giữ chuột trái kéo rê để thám hiểm · Cuộn chuột hoặc bấm nút [+] [−] để thu phóng · Bấm vào địa danh để mở cuộn chiếu tường giải.</span>
      </footer>
    </div>
  )
}
