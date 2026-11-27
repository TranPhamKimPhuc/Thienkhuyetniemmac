import { useEffect, useState } from 'react'
import {
  fetchAdminActivities,
  fetchUserActivities,
  clearAllActivityData,
  formatActivityDateTime,
  ADMIN_ACTION_FILTERS,
  USER_FOCUS_CATEGORIES,
} from '../services/activityLog'
import './ActivityHistorySection.css'

const ADMIN_ROLE_FILTER_OPTIONS = [
  { id: 'all', label: 'Tất cả tài khoản quản trị' },
  { id: 'quan-tri-vien', label: '01 · Quản Trị Viên' },
  { id: 'kiem-duyet-vien', label: '02 · Kiểm Duyệt Viên (Kiemduyetvien)' },
]

function matchAdminActionFilter(item, filterId) {
  if (filterId === 'all') return true
  const t = (item.action_type || '').toLowerCase()
  if (filterId === 'cap-tai-khoan') {
    return t.includes('tài khoản') || t.includes('cap-tai-khoan')
  }
  if (filterId === 'dang-bai-thong-bao') {
    return t.includes('đăng bài') || t.includes('thông báo') || t.includes('dang-bai')
  }
  if (filterId === 'duyet-ngan-kho') {
    return t.includes('tiền') || t.includes('ngân khố') || t.includes('duyet-ngan-kho')
  }
  if (filterId === 'phe-tau-su-kien') {
    return t.includes('phê tấu') || t.includes('sự kiện') || t.includes('phe-tau')
  }
  if (filterId === 'dang-nhap-dang-xuat') {
    return t.includes('đăng nhập') || t.includes('đăng xuất')
  }
  return true
}

/* Hoa văn góc cổ phong trang nhã cho cuốn Sổ Bộ / Châu Bản */
function AncientCornerOrnament({ className }) {
  return (
    <svg className={className} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path
        d="M1.5 26.5V5.5C1.5 3.29 3.29 1.5 5.5 1.5H26.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M5.5 20.5V8.5C5.5 6.84 6.84 5.5 8.5 5.5H20.5"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.7"
        strokeLinecap="round"
      />
      <rect
        x="4"
        y="4"
        width="3.5"
        height="3.5"
        transform="rotate(45 5.75 5.75)"
        fill="currentColor"
      />
    </svg>
  )
}

export default function ActivityHistorySection({ currentAdmin, refreshSignal = 0 }) {
  // 'admin' = Nhật ký Quản Trị Viên & Kiểm Duyệt Viên | 'user' = Giám sát Hoạt Động Thành Viên bên User
  const [activeLogTab, setActiveLogTab] = useState('admin')
  const [adminLogs, setAdminLogs] = useState([])
  const [userLogs, setUserLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [clearing, setClearing] = useState(false)
  const [confirmClearModal, setConfirmClearModal] = useState(false)
  const [adminRoleFilter, setAdminRoleFilter] = useState('all')
  const [adminActionFilter, setAdminActionFilter] = useState('all')
  const [userCategoryFilter, setUserCategoryFilter] = useState('all')

  // Chỉ Quản Trị Viên mới có quyền xóa toàn bộ lịch sử làm sạch data (Kiểm Duyệt Viên không có quyền này)
  const isQuanTriVien =
    currentAdmin &&
    (currentAdmin.roleId === 'quan-tri-vien' ||
      String(currentAdmin.username || '').trim().toLowerCase() === 'quản trị viên')

  const loadAllLogs = async () => {
    setLoading(true)
    const [aData, uData] = await Promise.all([
      fetchAdminActivities(),
      fetchUserActivities(),
    ])
    setAdminLogs(aData)
    setUserLogs(uData)
    setLoading(false)
  }

  const handleConfirmClearAll = async () => {
    if (!isQuanTriVien || clearing) return
    setClearing(true)
    try {
      await clearAllActivityData({ currentAdmin, target: 'all' })
      setAdminLogs([])
      setUserLogs([])
      setConfirmClearModal(false)
    } catch (err) {
      console.warn('[ClearLogs]', err.message)
    } finally {
      setClearing(false)
    }
  }

  useEffect(() => {
    loadAllLogs()
  }, [refreshSignal])

  const filteredAdminLogs = adminLogs.filter((item) => {
    const roleMatch = adminRoleFilter === 'all' || item.actor_role === adminRoleFilter
    const actionMatch = matchAdminActionFilter(item, adminActionFilter)
    return roleMatch && actionMatch
  })

  const filteredUserLogs = userLogs.filter((item) => {
    if (userCategoryFilter === 'all') return true
    return item.category === userCategoryFilter
  })

  return (
    <div className="actlog-section">
      {/* Tiêu đề & Đường viền chỉ vàng kem cổ phong */}
      <header className="actlog-header">
        <div className="actlog-header-top">
          <h1 className="actlog-title">Châu Bản Nhật Ký Trọng Yếu</h1>
          <div className="actlog-header-actions">
            {isQuanTriVien && (
              <button
                type="button"
                className="actlog-clear-btn"
                onClick={() => setConfirmClearModal(true)}
                disabled={clearing || (adminLogs.length === 0 && userLogs.length === 0)}
              >
                <span>✕</span>
                <span>Làm sạch bảng lịch sử</span>
              </button>
            )}
            <button type="button" className="actlog-refresh-btn" onClick={loadAllLogs}>
              <span className="actlog-refresh-icon" aria-hidden="true">↻</span>
              <span>Làm mới sổ bộ</span>
            </button>
          </div>
        </div>
        <p className="actlog-subtitle">
          Ghi chép quyết định duyệt tiền ngân khố, cấp tài khoản, phê tấu sự kiện, đăng cáo thị và lịch sử phiên trực
        </p>
        <div className="actlog-ornament-rule" aria-hidden="true">
          <span className="actlog-ornament-diamond" />
          <span className="actlog-ornament-line" />
          <span className="actlog-ornament-diamond" />
        </div>
      </header>

      {/* Thanh gộp gọn trên 1 hàng: Bên trái là 2 thẻ chuyển Sổ bộ, Bên phải là Mục thả xuống (Dropdown) theo thứ tự quan trọng */}
      <div className="actlog-control-ribbon">
        <div className="actlog-mode-tabs" role="tablist" aria-label="Chọn sổ nhật ký">
          <button
            type="button"
            role="tab"
            aria-selected={activeLogTab === 'admin'}
            className={`actlog-tab-pill ${activeLogTab === 'admin' ? 'actlog-tab-pill--active' : ''}`}
            onClick={() => setActiveLogTab('admin')}
          >
            <span className="actlog-tab-diamond" aria-hidden="true" />
            <span className="actlog-tab-text">Đài Quản Trị & Kiểm Duyệt</span>
            <span className="actlog-tab-badge">{adminLogs.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeLogTab === 'user'}
            className={`actlog-tab-pill ${activeLogTab === 'user' ? 'actlog-tab-pill--active' : ''}`}
            onClick={() => setActiveLogTab('user')}
          >
            <span className="actlog-tab-diamond" aria-hidden="true" />
            <span className="actlog-tab-text">Giám Sát Thành Viên (User)</span>
            <span className="actlog-tab-badge">{userLogs.length}</span>
          </button>
        </div>

        {/* Các mục thả xuống (Dropdown) xếp gọn bên phải */}
        <div className="actlog-dropdowns-inline">
          {activeLogTab === 'admin' ? (
            <>
              <div className="actlog-select-compact">
                <select
                  className="actlog-select"
                  value={adminRoleFilter}
                  onChange={(e) => setAdminRoleFilter(e.target.value)}
                  aria-label="Lọc theo tài khoản thực hiện"
                >
                  {ADMIN_ROLE_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <span className="actlog-select-chevron" aria-hidden="true">▾</span>
              </div>

              <div className="actlog-select-compact">
                <select
                  className="actlog-select"
                  value={adminActionFilter}
                  onChange={(e) => setAdminActionFilter(e.target.value)}
                  aria-label="Lọc theo thể loại hoạt động"
                >
                  {ADMIN_ACTION_FILTERS.map((act) => (
                    <option key={act.id} value={act.id}>
                      {act.label}
                    </option>
                  ))}
                </select>
                <span className="actlog-select-chevron" aria-hidden="true">▾</span>
              </div>
            </>
          ) : (
            <div className="actlog-select-compact actlog-select-compact--wide">
              <select
                className="actlog-select"
                value={userCategoryFilter}
                onChange={(e) => setUserCategoryFilter(e.target.value)}
                aria-label="Lọc theo thể loại hoạt động thành viên"
              >
                {USER_FOCUS_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
              <span className="actlog-select-chevron" aria-hidden="true">▾</span>
            </div>
          )}
        </div>
      </div>

      {/* =========================================================
          CUỘN SỔ CHÂU BẢN CỔ PHONG (KHÔNG TRÀN NGANG, GỌN GÀNG 4 CỘT RÕ RÀNG)
          - Có thanh Thiên Trục ở đỉnh & Địa Trục ở đáy
          - Bốn góc điểm hoa văn hồi văn cổ phong
          ========================================================= */}
      <div className="actlog-scroll-ledger">
        {/* Thanh trục cuộn trên (Thiên Trục) */}
        <div className="actlog-ledger-rod actlog-ledger-rod--top" aria-hidden="true">
          <span className="actlog-ledger-rod-cap" />
          <span className="actlog-ledger-rod-bar" />
          <span className="actlog-ledger-rod-cap" />
        </div>

        {/* Mặt sổ bộ mành trúc Hồng Đào */}
        <div className="actlog-ledger-body">
          <AncientCornerOrnament className="actlog-corner actlog-corner--tl" />
          <AncientCornerOrnament className="actlog-corner actlog-corner--tr" />
          <AncientCornerOrnament className="actlog-corner actlog-corner--bl" />
          <AncientCornerOrnament className="actlog-corner actlog-corner--br" />

          {activeLogTab === 'admin' ? (
            <table className="actlog-table">
              <thead>
                <tr>
                  <th className="actlog-col-time">Thời Điểm</th>
                  <th className="actlog-col-actor">Người Thực Hiện</th>
                  <th className="actlog-col-category">Thể Loại Trọng Yếu</th>
                  <th className="actlog-col-detail">Nội Dung Quyết Định & Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={4} className="actlog-empty-cell">
                      Đang tra cứu sổ châu bản từ hệ thống...
                    </td>
                  </tr>
                ) : filteredAdminLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="actlog-empty-cell">
                      Chưa có bản ghi hoạt động trọng yếu nào trong thể loại này.
                    </td>
                  </tr>
                ) : (
                  filteredAdminLogs.map((item) => {
                    const { dateStr, timeStr } = formatActivityDateTime(item.created_at)
                    const isAdminRole = item.actor_role === 'quan-tri-vien'
                    const roleTitle =
                      item.actor_title || (isAdminRole ? 'Quản Trị Viên' : 'Kiểm Duyệt Viên')
                    return (
                      <tr key={item.id} className="actlog-row">
                        {/* Cột 1: Thời điểm (Gộp gọn Giờ ở trên, Ngày tháng ở dưới) */}
                        <td className="actlog-cell-when">
                          <span className="actlog-when-time">{timeStr}</span>
                          <span className="actlog-when-date">{dateStr}</span>
                        </td>

                        {/* Cột 2: Người thực hiện (Gộp Chức danh + Tên tài khoản gọn gàng) */}
                        <td className="actlog-cell-who">
                          <span
                            className={`actlog-seal-badge ${
                              isAdminRole ? 'actlog-seal-badge--admin' : 'actlog-seal-badge--mod'
                            }`}
                          >
                            <span className="actlog-seal-dot" aria-hidden="true" />
                            {roleTitle}
                          </span>
                          <span className="actlog-who-account">
                            Ấn tín: <strong>{item.actor_username}</strong>
                          </span>
                        </td>

                        {/* Cột 3: Thể loại hoạt động */}
                        <td className="actlog-cell-cat">
                          <span className="actlog-type-tag">{item.action_type}</span>
                        </td>

                        {/* Cột 4: Chi tiết quyết định (Tự động xuống dòng mượt mà, không gây thanh cuộn ngang) */}
                        <td className="actlog-cell-detail">{item.action_detail}</td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          ) : (
            <table className="actlog-table">
              <thead>
                <tr>
                  <th className="actlog-col-time">Thời Điểm</th>
                  <th className="actlog-col-actor">Thành Viên & Thân Phận</th>
                  <th className="actlog-col-category">Nhóm Hoạt Động</th>
                  <th className="actlog-col-detail">Chi Tiết Tương Tác & Biến Động</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={4} className="actlog-empty-cell">
                      Đang tải sổ giám sát hoạt động thành viên bên User...
                    </td>
                  </tr>
                ) : filteredUserLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="actlog-empty-cell">
                      Chưa có hoạt động nào của thành viên bên User trong thể loại này.
                    </td>
                  </tr>
                ) : (
                  filteredUserLogs.map((item) => {
                    const { dateStr, timeStr } = formatActivityDateTime(item.created_at)
                    return (
                      <tr key={item.id} className="actlog-row">
                        <td className="actlog-cell-when">
                          <span className="actlog-when-time">{timeStr}</span>
                          <span className="actlog-when-date">{dateStr}</span>
                        </td>

                        <td className="actlog-cell-who">
                          <span className="actlog-seal-badge actlog-seal-badge--mod">
                            <span className="actlog-seal-dot" aria-hidden="true" />
                            {item.role_title}
                          </span>
                          <span className="actlog-who-account">
                            Danh hiệu:{' '}
                            <strong>
                              {item.display_name && item.display_name !== item.username
                                ? `${item.display_name} (${item.username})`
                                : item.username}
                            </strong>
                          </span>
                        </td>

                        <td className="actlog-cell-cat">
                          <span className="actlog-type-tag">{item.category_label}</span>
                        </td>

                        <td className="actlog-cell-detail">
                          {item.action_detail}
                          {item.amount_change ? (
                            <span className="actlog-amount-badge">{item.amount_change}</span>
                          ) : null}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Thanh trục cuộn dưới (Địa Trục) */}
        <div className="actlog-ledger-rod actlog-ledger-rod--bottom" aria-hidden="true">
          <span className="actlog-ledger-rod-cap" />
          <span className="actlog-ledger-rod-bar" />
          <span className="actlog-ledger-rod-cap" />
        </div>
      </div>

      {/* Hộp xác nhận xóa sạch toàn bộ dữ liệu lịch sử (chỉ dành riêng cho Quản Trị Viên) */}
      {isQuanTriVien && confirmClearModal && (
        <div
          className="actlog-confirm-backdrop"
          onClick={() => setConfirmClearModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="actlog-confirm-title"
        >
          <div className="actlog-confirm-box" onClick={(e) => e.stopPropagation()}>
            <span className="actlog-confirm-kicker">Đặc Quyền Quản Trị Viên</span>
            <h2 id="actlog-confirm-title" className="actlog-confirm-title">
              Làm Sạch Bảng Lịch Sử Hoạt Động?
            </h2>
            <p className="actlog-confirm-desc">
              Thao tác này chỉ dọn trống các bản ghi trong <strong>bảng lịch sử hoạt động</strong>, hoàn toàn không ảnh hưởng đến tài khoản thành viên (User), ngân khố, bài đăng hay bất kỳ tính năng nào khác.
            </p>
            <div className="actlog-confirm-actions">
              <button
                type="button"
                className="actlog-confirm-cancel"
                onClick={() => setConfirmClearModal(false)}
                disabled={clearing}
              >
                Giữ Lại Sổ Bộ
              </button>
              <button
                type="button"
                className="actlog-confirm-danger"
                onClick={handleConfirmClearAll}
                disabled={clearing}
              >
                {clearing ? 'Đang làm sạch...' : 'Xác Nhận Làm Sạch Lịch Sử'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
