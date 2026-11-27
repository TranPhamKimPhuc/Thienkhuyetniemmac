import { useEffect, useState } from 'react'
import { supabaseFetch } from '../services/supabase'
import './UserAnnouncements.css'

const READ_EVENTS_KEY = 'hsqlq_user_read_event_ids'

function getReadEventIds() {
  try {
    const raw = localStorage.getItem(READ_EVENTS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function markEventAsRead(id) {
  if (!id) return
  try {
    const current = getReadEventIds()
    if (!current.includes(id)) {
      localStorage.setItem(READ_EVENTS_KEY, JSON.stringify([...current, id]))
    }
  } catch {
    // ignore
  }
}

export function formatPostTime(isoString) {
  const date = isoString ? new Date(isoString) : new Date()
  if (Number.isNaN(date.getTime())) return '--/--/----'
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} · ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`
}

/* =========================================================
   1. MODAL BÀI THẺ TRE DỌC (BAMBOO SLIP VERTICAL SCROLL)
   Hiển thị khi User bấm vào đọc thông báo ở Giới Thiệu hoặc trong Hòm Thư Sự Kiện
   ========================================================= */
export function BambooSlipModal({ post, onClose }) {
  if (!post) return null
  const isEv = post.is_event || post.category === 'to-chuc-su-kien'

  return (
    <div
      className="ubamboo-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ubamboo-modal-title"
    >
      <article
        className="ubamboo-scroll-slip"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Thanh trục trên của thẻ tre (Thiên Trục) */}
        <div className="ubamboo-rod ubamboo-rod--top" aria-hidden="true">
          <span className="ubamboo-rod-cap" />
          <span className="ubamboo-rod-bar" />
          <span className="ubamboo-rod-cap" />
        </div>

        {/* Thân thẻ tre dọc kết nối bằng các đường chỉ tơ */}
        <div className="ubamboo-body">
          {/* Dây tơ buộc thẻ tre trên & dưới */}
          <div className="ubamboo-binding-cord ubamboo-binding-cord--top" aria-hidden="true" />
          <div className="ubamboo-binding-cord ubamboo-binding-cord--bottom" aria-hidden="true" />

          <button
            type="button"
            className="ubamboo-close-btn"
            onClick={onClose}
            aria-label="Đóng thẻ tre"
          >
            ✕
          </button>

          <span className="ubamboo-kicker">
            {isEv
              ? '✦ Chiếu Thư Tổ Chức Sự Kiện ✦'
              : '✦ Cáo Thị Thiên Khuyết Niệm Mặc ✦'}
          </span>

          <h2 id="ubamboo-modal-title" className="ubamboo-title">
            {post.title}
          </h2>

          <div className="ubamboo-meta">
            <span>Ban hành: {post.author_name || 'Đài Quản Trị'}</span>
            <span>·</span>
            <span>{formatPostTime(post.created_at)}</span>
          </div>

          {isEv && (post.event_time || post.event_location) && (
            <div className="ubamboo-event-highlight">
              {post.event_time && (
                <div>
                  <strong>⏰ Thời gian tổ chức:</strong> {post.event_time}
                </div>
              )}
              {post.event_location && (
                <div>
                  <strong>📍 Địa điểm diễn ra:</strong> {post.event_location}
                </div>
              )}
            </div>
          )}

          <div className="ubamboo-content-slats">
            {String(post.content || '')
              .split('\n')
              .map((line, idx) => (
                <p key={idx} className="ubamboo-paragraph">
                  {line || '\u00A0'}
                </p>
              ))}
          </div>

          <div className="ubamboo-footer-seal">
            <span className="ubamboo-seal-stamp">ẤN TÍN ĐÀI QUẢN TRỊ</span>
          </div>
        </div>

        {/* Thanh trục dưới của thẻ tre (Địa Trục) */}
        <div className="ubamboo-rod ubamboo-rod--bottom" aria-hidden="true">
          <span className="ubamboo-rod-cap" />
          <span className="ubamboo-rod-bar" />
          <span className="ubamboo-rod-cap" />
        </div>
      </article>
    </div>
  )
}

/* =========================================================
   2. DANH SÁCH THÔNG BÁO Ở TRANG CHỦ -> GIỚI THIỆU
   Khi Admin đăng thông báo, bên Trang Chủ · Giới Thiệu của User sẽ nhìn thấy ngay.
   User bấm vào đọc sẽ mở Bài Thẻ Tre Dọc chi tiết nội dung.
   ========================================================= */
export function HomeIntroAnnouncements({ posts = [], loading = false, onOpenPost }) {
  if (!loading && posts.length === 0) return null

  return (
    <section className="uintro-ann-block" aria-label="Bảng Cáo Thị & Thông Báo Triều Đình">
      <div className="uintro-ann-header">
        <div className="uintro-ann-title-row">
          <span className="uintro-ann-diamond" aria-hidden="true" />
          <h2 className="uintro-ann-heading">Cáo Thị & Chiếu Thư Mới Ban Hành</h2>
        </div>
        <span className="uintro-ann-hint">
          Nhấn vào từng cáo thị để mở Thẻ Tre Dọc đọc toàn văn
        </span>
      </div>

      {loading ? (
        <p className="uintro-ann-loading">Đang khai mở bảng cáo thị từ Đài Quản Trị...</p>
      ) : (
        <div className="uintro-ann-list">
          {posts.map((post) => {
            const isEv = post.is_event || post.category === 'to-chuc-su-kien'
            return (
              <button
                key={post.id}
                type="button"
                className={`uintro-ann-item ${
                  isEv ? 'uintro-ann-item--event' : ''
                }`}
                onClick={() => onOpenPost?.(post)}
              >
                <div className="uintro-ann-item-left">
                  <span className="uintro-ann-tag">
                    {isEv ? '✉ Sự Kiện' : '📜 Cáo Thị'}
                  </span>
                  <div className="uintro-ann-text-group">
                    <strong className="uintro-ann-item-title">{post.title}</strong>
                    <span className="uintro-ann-item-summary">
                      {post.summary || post.content}
                    </span>
                  </div>
                </div>

                <div className="uintro-ann-item-right">
                  <span className="uintro-ann-date">
                    {formatPostTime(post.created_at)}
                  </span>
                  <span className="uintro-ann-read-cta">Mở thẻ tre ▸</span>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}

/* =========================================================
   3. HÒM THƯ SỰ KIỆN NHỎ Ở GÓC DƯỚI BÊN PHẢI TRANG USER
   Chỉ nhận các bài thông báo liên quan đến Tổ Chức Sự Kiện từ Admin.
   Khi bấm vào thư trong hòm thư sẽ mở Bài Thẻ Tre Dọc chi tiết sự kiện.
   ========================================================= */
export function EventMailboxWidget({ eventPosts = [], onOpenEventPost }) {
  const [isOpen, setIsOpen] = useState(false)
  const [readIds, setReadIds] = useState(() => getReadEventIds())

  useEffect(() => {
    setReadIds(getReadEventIds())
  }, [eventPosts])

  const unreadCount = eventPosts.filter((ev) => !readIds.includes(ev.id)).length

  const handleSelectEvent = (ev) => {
    markEventAsRead(ev.id)
    setReadIds(getReadEventIds())
    setIsOpen(false)
    onOpenEventPost?.(ev)
  }

  return (
    <div className="umailbox-widget">
      {/* Hộp danh sách thư sự kiện bung lên khi nhấn vào Hòm Thư */}
      {isOpen && (
        <div className="umailbox-popover" role="dialog" aria-label="Hòm thư thông báo sự kiện">
          <header className="umailbox-popover-head">
            <div>
              <span className="umailbox-popover-kicker">Đài Quản Trị Gửi Tới</span>
              <h3 className="umailbox-popover-title">Hòm Thư Tổ Chức Sự Kiện</h3>
            </div>
            <button
              type="button"
              className="umailbox-popover-close"
              onClick={() => setIsOpen(false)}
              aria-label="Đóng hòm thư"
            >
              ✕
            </button>
          </header>

          <div className="umailbox-popover-body">
            {eventPosts.length === 0 ? (
              <p className="umailbox-empty">
                Hiện chưa có thư thông báo tổ chức sự kiện nào từ Đài Quản Trị.
              </p>
            ) : (
              <div className="umailbox-letters-list">
                {eventPosts.map((ev) => {
                  const isUnread = !readIds.includes(ev.id)
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      className={`umailbox-letter-item ${
                        isUnread ? 'umailbox-letter-item--unread' : ''
                      }`}
                      onClick={() => handleSelectEvent(ev)}
                    >
                      <div className="umailbox-letter-top">
                        <span className="umailbox-letter-badge">
                          {isUnread ? '✦ Thư mới' : 'Đã xem'}
                        </span>
                        <span className="umailbox-letter-time">
                          {formatPostTime(ev.created_at)}
                        </span>
                      </div>

                      <strong className="umailbox-letter-title">{ev.title}</strong>

                      {(ev.event_time || ev.event_location) && (
                        <span className="umailbox-letter-schedule">
                          {ev.event_time ? `⏰ ${ev.event_time}` : ''}
                          {ev.event_time && ev.event_location ? ' · ' : ''}
                          {ev.event_location ? `📍 ${ev.event_location}` : ''}
                        </span>
                      )}

                      <span className="umailbox-letter-open-hint">
                        Nhấn để mở Thẻ Tre Dọc xem chi tiết ▸
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Nút Hòm Thư nhỏ nổi ở góc dưới bên phải màn hình */}
      <button
        type="button"
        className={`umailbox-trigger-btn ${
          unreadCount > 0 ? 'umailbox-trigger-btn--has-unread' : ''
        }`}
        onClick={() => setIsOpen((v) => !v)}
        aria-label="Hòm thư thông báo sự kiện tổ chức"
      >
        <svg
          className="umailbox-svg-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="2.5" y="4.5" width="19" height="15" rx="2.2" />
          <path d="M2.5 7l9.5 6 9.5-6" />
        </svg>
        <span className="umailbox-trigger-label">Hòm Thư Sự Kiện</span>
        {eventPosts.length > 0 && (
          <span className="umailbox-count-badge">
            {unreadCount > 0 ? unreadCount : eventPosts.length}
          </span>
        )}
      </button>
    </div>
  )
}

/* =========================================================
   4. BẢNG THÔNG BÁO THẺ TRE CUỘN NGANG (TRANG CHỦ -> THÔNG BÁO)
   Tất cả thông báo từ Admin hiển thị dưới dạng thẻ tre cuộn ngang.
   Di chuột (hover) hoặc bấm chạm sẽ bung rộng cuộn tre ra (unroll horizontal)
   để hiển thị văn tự, ấn tín và nút mở thẻ tre đọc toàn văn.
   ========================================================= */
export function HorizontalBambooAnnouncements({ posts = [], loading = false, onOpenPost }) {
  const [filter, setFilter] = useState('all') // 'all' | 'announcement' | 'event'
  const [pinnedId, setPinnedId] = useState(null)

  const filteredPosts = posts.filter((post) => {
    const isEv = post.is_event || post.category === 'to-chuc-su-kien'
    if (filter === 'event') return isEv
    if (filter === 'announcement') return !isEv
    return true
  })

  return (
    <div className="hz-bamboo-wrapper">
      {/* Tiêu đề & thanh lọc danh mục */}
      <div className="hz-bamboo-header">
        <div className="hz-bamboo-header-left">
          <div className="hz-bamboo-title-badge">
            <span className="hz-bamboo-badge-icon">📜</span>
            <span>BÁCH TỊCH CÁO THỊ · TRÚC GIẢN KHAI PHONG</span>
          </div>
          <p className="hz-bamboo-guide">
            ✦ Di chuột qua từng cuộn thẻ tre để <strong>bung cuộn ngang</strong> khai mở văn tự · Nhấp để xem toàn văn ✦
          </p>
        </div>

        <div className="hz-bamboo-filters">
          <button
            type="button"
            className={`hz-filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            Tất cả ({posts.length})
          </button>
          <button
            type="button"
            className={`hz-filter-btn ${filter === 'announcement' ? 'active' : ''}`}
            onClick={() => setFilter('announcement')}
          >
            Chiếu Thư ({posts.filter((p) => !p.is_event && p.category !== 'to-chuc-su-kien').length})
          </button>
          <button
            type="button"
            className={`hz-filter-btn ${filter === 'event' ? 'active' : ''}`}
            onClick={() => setFilter('event')}
          >
            Sự Kiện ({posts.filter((p) => p.is_event || p.category === 'to-chuc-su-kien').length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="hz-bamboo-loading">
          <span className="hz-bamboo-spinner" />
          <p>Đang khai phong thư khố triều đình, thỉnh chư vị kiên tâm chờ đợi...</p>
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="hz-bamboo-empty">
          <p>Hiện không có chiếu thư nào trong mục này.</p>
        </div>
      ) : (
        <div className="hz-bamboo-scrolls-grid">
          {filteredPosts.map((post) => {
            const isEv = post.is_event || post.category === 'to-chuc-su-kien'
            const isPinned = pinnedId === post.id
            return (
              <div
                key={post.id}
                className={`hz-scroll-container ${isPinned ? 'is-pinned' : ''}`}
                onClick={() => setPinnedId(isPinned ? null : post.id)}
              >
                {/* Cuộn thẻ tre ngang */}
                <div className="hz-scroll-roll">
                  {/* Trục cuộn bên trái (Tả Trục) */}
                  <div className="hz-scroll-spindle hz-scroll-spindle--left" aria-hidden="true">
                    <span className="hz-spindle-finial hz-spindle-finial--top" />
                    <span className="hz-spindle-shaft" />
                    <span className="hz-spindle-finial hz-spindle-finial--bottom" />
                  </div>

                  {/* Phần vỏ cuộn khi cuộn tròn (Rolled bamboo sleeve) */}
                  <div className="hz-scroll-rolled-sleeve">
                    <div className="hz-scroll-ribbon-band" aria-hidden="true">
                      <span className="hz-scroll-jade-pendant">✦</span>
                    </div>

                    <div className="hz-scroll-rolled-label">
                      <span className={`hz-rolled-tag ${isEv ? 'hz-rolled-tag--event' : ''}`}>
                        {isEv ? '✉ SỰ KIỆN' : '📜 CHIẾU THƯ'}
                      </span>
                      <h3 className="hz-rolled-title">{post.title}</h3>
                      <span className="hz-rolled-date">{formatPostTime(post.created_at)}</span>
                      <span className="hz-rolled-unroll-hint">
                        <span>Bung cuộn tre</span>
                        <span className="hz-hint-arrow">▸</span>
                      </span>
                    </div>
                  </div>

                  {/* Mặt nan tre bung rộng ra khi Hover hoặc Pin */}
                  <div className="hz-scroll-unrolled-sheet">
                    {/* Dây tơ đan ngang trên & dưới */}
                    <div className="hz-slat-binding hz-slat-binding--top" aria-hidden="true" />
                    <div className="hz-slat-binding hz-slat-binding--bottom" aria-hidden="true" />

                    {/* Nội dung chiếu thư trên thẻ tre */}
                    <div className="hz-sheet-content">
                      <div className="hz-sheet-header">
                        <span className="hz-sheet-kicker">
                          {isEv ? '✦ CHIẾU THƯ TỔ CHỨC SỰ KIỆN ✦' : '✦ HOÀNG TRIỀU CÁO THỊ ✦'}
                        </span>
                        <h3 className="hz-sheet-title">{post.title}</h3>
                        <div className="hz-sheet-meta">
                          <span>Ban bởi: {post.author_name || 'Đài Quản Trị'}</span>
                          <span>·</span>
                          <span>{formatPostTime(post.created_at)}</span>
                        </div>
                      </div>

                      {isEv && (post.event_time || post.event_location) && (
                        <div className="hz-sheet-event-box">
                          {post.event_time && (
                            <div>
                              ⏰ <strong>Thời gian:</strong> {post.event_time}
                            </div>
                          )}
                          {post.event_location && (
                            <div>
                              📍 <strong>Địa điểm:</strong> {post.event_location}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="hz-sheet-body">
                        <p className="hz-sheet-paragraph">
                          {post.summary || post.content}
                        </p>
                      </div>

                      <div className="hz-sheet-footer">
                        <div className="hz-sheet-seal">
                          <span>ẤN ĐÀI QUẢN TRỊ</span>
                        </div>
                        <button
                          type="button"
                          className="hz-sheet-read-btn"
                          onClick={(e) => {
                            e.stopPropagation()
                            onOpenPost?.(post)
                          }}
                        >
                          <span>Khai Mở Toàn Văn Thẻ Tre</span>
                          <span className="hz-btn-gem">✦</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Trục cuộn bên phải (Hữu Trục) */}
                  <div className="hz-scroll-spindle hz-scroll-spindle--right" aria-hidden="true">
                    <span className="hz-spindle-finial hz-spindle-finial--top" />
                    <span className="hz-spindle-shaft" />
                    <span className="hz-spindle-finial hz-spindle-finial--bottom" />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
