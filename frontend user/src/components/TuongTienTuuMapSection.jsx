import React from 'react'
import './TuongTienTuuMapSection.css'

export default function TuongTienTuuMapSection() {
  const handleOpenFullscreen = () => {
    window.open('/ban-do-12chau/index.html', '_blank', 'noopener,noreferrer')
  }

  return (
    <section className="tuong-map-wrapper" aria-label="Bản đồ tương tác 12 Châu Đại Quốc">
      {/* 1. Header bản đồ */}
      <header className="tuong-map-header">
        <div className="tuong-map-title-row">
          <div className="tuong-map-logo-group">
            <span className="tuong-map-seal-icon" aria-hidden="true">國</span>
            <div className="tuong-map-title-texts">
              <h2 className="tuong-map-title">ĐẠI QUỐC · THẬP NHỊ CHÂU TOÀN ĐỒ</h2>
              <span className="tuong-map-subtitle">
                12 Châu Cương Thổ · Kinh Thành Thiên Đô · 38 Huyện · 32 Trấn · 4 Quan Ải · 5 Tuyến Chiến Lược
              </span>
            </div>
          </div>

          <div className="tuong-map-actions">
            <button
              type="button"
              className="tuong-action-btn"
              onClick={handleOpenFullscreen}
              title="Mở toàn màn hình trong tab mới để trải nghiệm đầy đủ"
            >
              <span>⛶</span> Mở Cửa Sổ Riêng
            </button>
          </div>
        </div>
      </header>

      {/* 2. Khung Sa bàn bản đồ 3D */}
      <div className="tuong-map-stage-frame">
        <span className="tuong-corner tuong-corner--tl" aria-hidden="true" />
        <span className="tuong-corner tuong-corner--tr" aria-hidden="true" />
        <span className="tuong-corner tuong-corner--bl" aria-hidden="true" />
        <span className="tuong-corner tuong-corner--br" aria-hidden="true" />

        <div className="tuong-3d-iframe-wrap">
          <iframe
            id="tuong-tien-tuu-3d-iframe"
            src="/ban-do-12chau/index.html"
            title="Đại Quốc · Thập Nhị Châu Toàn Đồ (Bản Đồ 3D Tương Tác)"
            className="tuong-3d-iframe"
          />
        </div>
      </div>

      <footer className="tuong-map-footer">
        ✦ Bản đồ tương tác thuần mã lệnh (Canvas Noise & Three.js 3D), hỗ trợ xoay 360°, phóng to/thu nhỏ, chuyển đổi 2D Tranh / 3D, đổi mùa và kích hoạt 5 tuyến chiến lược.
      </footer>
    </section>
  )
}
