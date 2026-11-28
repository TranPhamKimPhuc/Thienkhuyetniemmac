import { useEffect, useState } from 'react'
import { supabaseFetch } from '../services/supabase'
import { recordAdminActivity, formatActivityDateTime } from '../services/activityLog'
import './AnnouncementPostSection.css'

export const ANNOUNCEMENT_TYPES = [
  {
    id: 'thong-bao-chung',
    label: '01 · Cáo Thị / Thông Báo Triều Đình (Hiển thị tại Trang Chủ · Giới Thiệu)',
    isEvent: false,
  },
  {
    id: 'to-chuc-su-kien',
    label: '02 · Chiếu Thư Tổ Chức Sự Kiện (Hiển thị Trang Chủ + Gửi vào Hòm Thư Sự Kiện góc dưới phải của User)',
    isEvent: true,
  },
]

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

export default function AnnouncementPostSection({ currentAdmin, onActivityLogged }) {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterCategory, setFilterCategory] = useState('all')

  // Biểu mẫu đăng bài thông báo / tổ chức sự kiện
  const [postType, setPostType] = useState('thong-bao-chung')
  const [title, setTitle] = useState('')
  const [summary, setSummary] = useState('')
  const [content, setContent] = useState('')
  const [eventTime, setEventTime] = useState('')
  const [eventLocation, setEventLocation] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)

  // Xem trước bài thẻ tre dọc ngay bên trang Admin
  const [previewSlipPost, setPreviewSlipPost] = useState(null)

  const loadPosts = async () => {
    setLoading(true)
    try {
      const rows = await supabaseFetch('posts', {
        method: 'GET',
        query: 'select=*&order=created_at.desc',
      })
      const validPosts = Array.isArray(rows)
        ? rows.filter((p) => p.category !== 'don-rut-thue-dan')
        : []
      setPosts(validPosts)
    } catch (err) {
      console.warn('[AnnouncementPostSection] Lỗi tải danh sách thông báo:', err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPosts()
  }, [])

  const isEventSelected = postType === 'to-chuc-su-kien'

  const handlePublishPost = async (e) => {
    e.preventDefault()
    const cleanTitle = title.trim()
    const cleanContent = content.trim()
    const cleanSummary =
      summary.trim() ||
      (cleanContent.length > 110 ? `${cleanContent.slice(0, 110)}...` : cleanContent)

    if (!cleanTitle || !cleanContent) {
      setFeedback({
        type: 'error',
        text: 'Vui lòng nhập đầy đủ Tiêu đề cáo thị và Nội dung chi tiết trên thẻ tre.',
      })
      return
    }

    setSubmitting(true)
    setFeedback(null)

    const authorLabel = currentAdmin
      ? `${currentAdmin.roleTitle} (${currentAdmin.username})`
      : 'Đài Quản Trị'

    try {
      const created = await supabaseFetch('posts', {
        method: 'POST',
        body: {
          author_name: authorLabel,
          category: postType,
          title: cleanTitle,
          summary: cleanSummary,
          content: cleanContent,
          is_event: isEventSelected,
          event_time: isEventSelected ? eventTime.trim() : '',
          event_location: isEventSelected ? eventLocation.trim() : '',
          status: 'approved',
        },
      })

      const newPost = Array.isArray(created) ? created[0] : created
      if (newPost) {
        setPosts((prev) => [newPost, ...prev])
      }

      // Ghi nhận vào Châu Bản Nhật Ký Trọng Yếu: Đăng bài thông báo nội dung gì
      await recordAdminActivity({
        user: currentAdmin,
        actionType: 'Đăng bài thông báo',
        actionDetail: isEventSelected
          ? `Ban hành Chiếu Thư Tổ Chức Sự Kiện "${cleanTitle}" (Hiển thị tại Trang Chủ · Giới Thiệu & gửi vào Hòm Thư Sự Kiện của toàn bộ User)`
          : `Ban hành Cáo Thị Thông Báo "${cleanTitle}" hiển thị tại Trang Chủ · Giới Thiệu cho bên User đọc trên thẻ tre dọc`,
      })
      onActivityLogged?.()

      setTitle('')
      setSummary('')
      setContent('')
      setEventTime('')
      setEventLocation('')
      setFeedback({
        type: 'success',
        text: isEventSelected
          ? `Đã đăng thông báo sự kiện "${cleanTitle}" lên Trang Chủ · Giới Thiệu và gửi thẳng tới Hòm Thư Sự Kiện góc dưới phải của bên User!`
          : `Đã đăng thông báo "${cleanTitle}" lên mục Giới Thiệu ở Trang Chủ của bên User!`,
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        text: `Không thể đăng bài thông báo: ${err.message}`,
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeletePost = async (postItem) => {
    if (!postItem?.id) return
    try {
      await supabaseFetch('posts', {
        method: 'DELETE',
        query: `id=eq.${encodeURIComponent(postItem.id)}`,
      })
      setPosts((prev) => prev.filter((p) => p.id !== postItem.id))

      await recordAdminActivity({
        user: currentAdmin,
        actionType: 'Đăng bài thông báo',
        actionDetail: `Thu hồi & gỡ bài thông báo "${postItem.title}" khỏi Trang Chủ User`,
      })
      onActivityLogged?.()
    } catch (err) {
      console.warn('[DeletePost]', err.message)
    }
  }

  const filteredPosts = posts.filter((item) => {
    if (filterCategory === 'all') return true
    if (filterCategory === 'to-chuc-su-kien') {
      return item.is_event || item.category === 'to-chuc-su-kien'
    }
    return !item.is_event && item.category !== 'to-chuc-su-kien'
  })

  return (
    <div className="annpost-section">
      {/* Đầu trang Đăng Bài Thông Báo */}
      <header className="annpost-header">
        <div className="annpost-header-top">
          <h1 className="annpost-title">Ban Hành Cáo Thị & Thông Báo Sự Kiện</h1>
          <button type="button" className="annpost-refresh-btn" onClick={loadPosts}>
            ↻ Làm mới cáo thị
          </button>
        </div>

        <p className="annpost-subtitle">
          Bài đăng sẽ hiển thị tại mục Giới Thiệu ở Trang Chủ bên User (bấm vào mở Thẻ Tre Dọc chi tiết); các bài Tổ Chức Sự Kiện sẽ được gửi thêm vào Hòm Thư Sự Kiện góc dưới phải của User
        </p>

        <div className="annpost-ornament-rule" aria-hidden="true">
          <span className="annpost-ornament-diamond" />
          <span className="annpost-ornament-line" />
          <span className="annpost-ornament-diamond" />
        </div>
      </header>

      {/* Khung Sổ Soạn Thảo Cáo Thị / Thông Báo Sự Kiện */}
      <div className="annpost-scroll-card">
        <div className="annpost-rod annpost-rod--top" aria-hidden="true">
          <span className="annpost-rod-cap" />
          <span className="annpost-rod-bar" />
          <span className="annpost-rod-cap" />
        </div>

        <div className="annpost-card-body">
          <AncientCornerOrnament className="annpost-corner annpost-corner--tl" />
          <AncientCornerOrnament className="annpost-corner annpost-corner--tr" />
          <AncientCornerOrnament className="annpost-corner annpost-corner--bl" />
          <AncientCornerOrnament className="annpost-corner annpost-corner--br" />

          <div className="annpost-card-heading">
            <span className="annpost-card-kicker">Nội Các Ban Chiếu · Thẻ Tre Hoàng Thành</span>
            <h2 className="annpost-card-title">Soạn Bài Thông Báo & Tổ Chức Sự Kiện</h2>
          </div>

          <form className="annpost-form-grid" onSubmit={handlePublishPost}>
            <label className="annpost-field" style={{ gridColumn: '1 / -1' }}>
              <span className="annpost-label">Phân Loại Bài Đăng Thông Báo *</span>
              <div className="annpost-select-wrap">
                <select
                  className="annpost-select"
                  value={postType}
                  onChange={(e) => setPostType(e.target.value)}
                >
                  {ANNOUNCEMENT_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <span className="annpost-select-chevron" aria-hidden="true">▾</span>
              </div>
            </label>

            <label className="annpost-field">
              <span className="annpost-label">Tiêu Đề Cáo Thị / Tên Sự Kiện *</span>
              <input
                type="text"
                className="annpost-input"
                placeholder="Ví dụ: Đại Yến Thưởng Hoa Đào Xuân · Khai Mở Thi Đình..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </label>

            <label className="annpost-field">
              <span className="annpost-label">Tóm Lược Ngắn (Hiện ngoài danh sách Giới Thiệu)</span>
              <input
                type="text"
                className="annpost-input"
                placeholder="Để trống sẽ tự động trích đoạn đầu của nội dung..."
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
              />
            </label>

            {/* Nếu là bài Tổ chức sự kiện: hiển thị thêm Thời gian & Địa điểm tổ chức để gửi vào Hòm Thư Sự Kiện của User */}
            {isEventSelected && (
              <>
                <label className="annpost-field">
                  <span className="annpost-label">Thời Gian Tổ Chức Sự Kiện (Gửi vào Hòm Thư User)</span>
                  <input
                    type="text"
                    className="annpost-input"
                    placeholder="Ví dụ: Giờ Tuất (20:00) · Rằm Tháng Chạp..."
                    value={eventTime}
                    onChange={(e) => setEventTime(e.target.value)}
                  />
                </label>

                <label className="annpost-field">
                  <span className="annpost-label">Địa Điểm Diễn Ra Sự Kiện</span>
                  <input
                    type="text"
                    className="annpost-input"
                    placeholder="Ví dụ: Ngự Hoa Viên · Bích Thủy Đình..."
                    value={eventLocation}
                    onChange={(e) => setEventLocation(e.target.value)}
                  />
                </label>
              </>
            )}

            <label className="annpost-field" style={{ gridColumn: '1 / -1' }}>
              <span className="annpost-label">
                Nội Dung Chi Tiết (Khi User bấm vào đọc sẽ trải mở trên Thẻ Tre Dọc) *
              </span>
              <textarea
                rows={5}
                className="annpost-textarea"
                placeholder="Nhập toàn văn nội dung cáo thị hoặc thể lệ sự kiện để khắc lên thẻ tre dọc..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
              />
            </label>

            {feedback && (
              <div
                className={`annpost-alert ${
                  feedback.type === 'success'
                    ? 'annpost-alert--success'
                    : 'annpost-alert--error'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <div className="annpost-form-actions">
              <button
                type="submit"
                className="annpost-submit-btn"
                disabled={submitting}
              >
                {submitting
                  ? 'Đang ban hành...'
                  : isEventSelected
                  ? '✦ Đăng Lên Trang Chủ & Gửi Vào Hòm Thư Sự Kiện Của User'
                  : '✦ Ban Hành Cáo Thị Lên Trang Chủ User'}
              </button>
            </div>
          </form>
        </div>

        <div className="annpost-rod annpost-rod--bottom" aria-hidden="true">
          <span className="annpost-rod-cap" />
          <span className="annpost-rod-bar" />
          <span className="annpost-rod-cap" />
        </div>
      </div>

      {/* Bảng Danh Sách Cáo Thị & Sự Kiện Đã Đăng */}
      <div className="annpost-scroll-card">
        <div className="annpost-rod annpost-rod--top" aria-hidden="true">
          <span className="annpost-rod-cap" />
          <span className="annpost-rod-bar" />
          <span className="annpost-rod-cap" />
        </div>

        <div className="annpost-card-body">
          <AncientCornerOrnament className="annpost-corner annpost-corner--tl" />
          <AncientCornerOrnament className="annpost-corner annpost-corner--tr" />
          <AncientCornerOrnament className="annpost-corner annpost-corner--bl" />
          <AncientCornerOrnament className="annpost-corner annpost-corner--br" />

          <div className="annpost-table-topbar">
            <div>
              <span className="annpost-card-kicker">Châu Bản Cáo Thị Đã Ban Hành</span>
              <h3 className="annpost-card-title">
                Danh Sách Bài Đăng Thông Báo & Sự Kiện ({filteredPosts.length})
              </h3>
            </div>

            <div className="annpost-select-wrap annpost-select-wrap--compact">
              <select
                className="annpost-select"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                aria-label="Lọc theo loại bài đăng"
              >
                <option value="all">Tất cả bài đăng thông báo</option>
                <option value="to-chuc-su-kien">01 · Tổ chức sự kiện (Gửi Hòm Thư User)</option>
                <option value="thong-bao-chung">02 · Cáo thị / Thông báo chung</option>
              </select>
              <span className="annpost-select-chevron" aria-hidden="true">▾</span>
            </div>
          </div>

          <table className="annpost-table">
            <thead>
              <tr>
                <th style={{ width: '130px' }}>Thời Điểm</th>
                <th style={{ width: '185px' }}>Loại Cáo Thị</th>
                <th>Tiêu Đề & Nội Dung Khắc Thẻ Tre</th>
                <th style={{ width: '175px', textAlign: 'right' }}>Thao Tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="annpost-empty">
                    Đang tải danh sách bài đăng thông báo từ Supabase...
                  </td>
                </tr>
              ) : filteredPosts.length === 0 ? (
                <tr>
                  <td colSpan={4} className="annpost-empty">
                    Chưa có bài đăng thông báo nào. Hãy soạn bài thông báo hoặc sự kiện đầu tiên ở khung phía trên.
                  </td>
                </tr>
              ) : (
                filteredPosts.map((post) => {
                  const { dateStr, timeStr } = formatActivityDateTime(post.created_at)
                  const isEv = post.is_event || post.category === 'to-chuc-su-kien'
                  return (
                    <tr key={post.id} className="annpost-row">
                      <td>
                        <span className="annpost-time">{timeStr}</span>
                        <span className="annpost-date">{dateStr}</span>
                      </td>
                      <td>
                        <span
                          className={`annpost-type-badge ${
                            isEv ? 'annpost-type-badge--event' : 'annpost-type-badge--general'
                          }`}
                        >
                          {isEv ? '✉ Tổ Chức Sự Kiện' : '📜 Cáo Thị Triều Đình'}
                        </span>
                        <span className="annpost-author-sub">
                          Người đăng: {post.author_name || 'Đài Quản Trị'}
                        </span>
                      </td>
                      <td>
                        <div className="annpost-post-meta">
                          <strong className="annpost-post-title">{post.title}</strong>
                          {isEv && (post.event_time || post.event_location) ? (
                            <span className="annpost-event-meta">
                              {post.event_time ? `⏰ ${post.event_time}` : ''}
                              {post.event_time && post.event_location ? ' · ' : ''}
                              {post.event_location ? `📍 ${post.event_location}` : ''}
                            </span>
                          ) : null}
                          <p className="annpost-post-excerpt">
                            {post.summary || post.content}
                          </p>
                        </div>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="annpost-row-actions">
                          <button
                            type="button"
                            className="annpost-preview-btn"
                            onClick={() => setPreviewSlipPost(post)}
                          >
                            Xem thẻ tre
                          </button>
                          <button
                            type="button"
                            className="annpost-delete-btn"
                            onClick={() => handleDeletePost(post)}
                          >
                            Gỡ bài
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="annpost-rod annpost-rod--bottom" aria-hidden="true">
          <span className="annpost-rod-cap" />
          <span className="annpost-rod-bar" />
          <span className="annpost-rod-cap" />
        </div>
      </div>

      {/* Modal Xem Trước Bài Thẻ Tre Dọc (Giống hệt thẻ tre dọc hiển thị bên trang User) */}
      {previewSlipPost && (
        <div
          className="annpost-bamboo-backdrop"
          onClick={() => setPreviewSlipPost(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="annpost-bamboo-scroll-slip"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="annpost-bamboo-top-rod" aria-hidden="true">
              <span className="annpost-rod-cap" />
              <span className="annpost-rod-bar" />
              <span className="annpost-rod-cap" />
            </div>

            <div className="annpost-bamboo-body">
              <button
                type="button"
                className="annpost-bamboo-close"
                onClick={() => setPreviewSlipPost(null)}
                aria-label="Đóng thẻ tre"
              >
                ✕
              </button>

              <span className="annpost-bamboo-kicker">
                {previewSlipPost.is_event || previewSlipPost.category === 'to-chuc-su-kien'
                  ? '✦ Chiếu Thư Tổ Chức Sự Kiện ✦'
                  : '✦ Cáo Thị Thiên Khuyết Niệm Mặc ✦'}
              </span>

              <h2 className="annpost-bamboo-title">{previewSlipPost.title}</h2>

              <div className="annpost-bamboo-meta">
                <span>Ban hành: {previewSlipPost.author_name || 'Đài Quản Trị'}</span>
                <span>·</span>
                <span>{formatActivityDateTime(previewSlipPost.created_at).fullStr}</span>
              </div>

              {(previewSlipPost.event_time || previewSlipPost.event_location) && (
                <div className="annpost-bamboo-event-box">
                  {previewSlipPost.event_time && (
                    <div><strong>Thời gian:</strong> {previewSlipPost.event_time}</div>
                  )}
                  {previewSlipPost.event_location && (
                    <div><strong>Địa điểm:</strong> {previewSlipPost.event_location}</div>
                  )}
                </div>
              )}

              <div className="annpost-bamboo-slats-content">
                {String(previewSlipPost.content || '')
                  .split('\n')
                  .map((line, i) => (
                    <p key={i} className="annpost-bamboo-paragraph">
                      {line || '\u00A0'}
                    </p>
                  ))}
              </div>

              <div className="annpost-bamboo-seal-footer">
                <span className="annpost-imperial-stamp">ẤN TÍN ĐÀI QUẢN TRỊ</span>
              </div>
            </div>

            <div className="annpost-bamboo-bottom-rod" aria-hidden="true">
              <span className="annpost-rod-cap" />
              <span className="annpost-rod-bar" />
              <span className="annpost-rod-cap" />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
