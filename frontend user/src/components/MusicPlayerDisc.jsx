import { useEffect, useRef, useState } from 'react'
import './MusicPlayerDisc.css'

const BGM_TRACKS = [
  {
    id: 'track-1',
    title: 'Thiên Khuyết Khúc · Kỳ Nhất',
    src: '/media/bgm-thien-khuyet.mp3',
  },
  {
    id: 'track-2',
    title: 'Thong Thả Nhân Gian · Kỳ Nhị',
    src: '/media/bgm-thien-khuyet-2.mp3',
  },
]

export default function MusicPlayerDisc() {
  const audioRef = useRef(null)
  // Khi bắt đầu vào trang sẽ chọn ngẫu nhiên 1 bài trong danh sách để phát, hết bài tự chuyển bài kế tiếp
  const [trackIndex, setTrackIndex] = useState(() =>
    Math.floor(Math.random() * BGM_TRACKS.length)
  )
  const [isPlaying, setIsPlaying] = useState(false)
  const [showMobileToast, setShowMobileToast] = useState(false)
  // Ghi nhận khi người dùng chủ động bấm tắt nhạc để không tự bật lại ngoài ý muốn
  const userManuallyPausedRef = useRef(false)
  const toastTimerRef = useRef(null)

  const currentTrack = BGM_TRACKS[trackIndex] || BGM_TRACKS[0]

  const triggerTrackToast = () => {
    setShowMobileToast(true)
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => {
      setShowMobileToast(false)
    }, 2400)
  }

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    audio.volume = 0.65

    const tryAutoPlay = async () => {
      if (userManuallyPausedRef.current) return
      try {
        await audio.play()
        setIsPlaying(true)
      } catch {
        // Trình duyệt chặn autoplay trước khi có tương tác đầu tiên -> đợi cú chạm/click đầu tiên
        setIsPlaying(false)
      }
    }

    tryAutoPlay()

    const handleFirstInteraction = () => {
      if (userManuallyPausedRef.current) return
      if (audio.paused) {
        audio
          .play()
          .then(() => {
            setIsPlaying(true)
          })
          .catch(() => {})
      }
    }

    window.addEventListener('click', handleFirstInteraction, { passive: true })
    window.addEventListener('touchstart', handleFirstInteraction, { passive: true })
    window.addEventListener('keydown', handleFirstInteraction, { passive: true })

    return () => {
      window.removeEventListener('click', handleFirstInteraction)
      window.removeEventListener('touchstart', handleFirstInteraction)
      window.removeEventListener('keydown', handleFirstInteraction)
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  // Tự động phát khi chuyển sang bài kế tiếp (nếu người dùng không chủ động tắt)
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || userManuallyPausedRef.current) return
    audio
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => {})
  }, [trackIndex])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const onPlay = () => setIsPlaying(true)
    const onPause = () => setIsPlaying(false)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    return () => {
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
    }
  }, [])

  const handleTrackEnded = () => {
    setTrackIndex((prev) => (prev + 1) % BGM_TRACKS.length)
  }

  const handleToggleMusic = (e) => {
    e.stopPropagation()
    const audio = audioRef.current
    if (!audio) return

    if (!audio.paused) {
      userManuallyPausedRef.current = true
      audio.pause()
      setIsPlaying(false)
    } else {
      userManuallyPausedRef.current = false
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false))
    }
    triggerTrackToast()
  }

  const handleNextTrack = (e) => {
    e.stopPropagation()
    userManuallyPausedRef.current = false
    setTrackIndex((prev) => (prev + 1) % BGM_TRACKS.length)
    triggerTrackToast()
  }

  return (
    <div className="umusic-widget">
      <audio
        ref={audioRef}
        src={currentTrack.src}
        preload="auto"
        onEnded={handleTrackEnded}
      />

      {/* Nốt nhạc bay lên khi đĩa đang quay */}
      {isPlaying && (
        <div className="umusic-notes" aria-hidden="true">
          <span className="umusic-note umusic-note--1">♪</span>
          <span className="umusic-note umusic-note--2">♫</span>
          <span className="umusic-note umusic-note--3">♪</span>
        </div>
      )}

      <div className="umusic-disc-group">
        <button
          type="button"
          className={`umusic-disc-btn ${isPlaying ? 'is-playing' : 'is-paused'}`}
          onClick={handleToggleMusic}
          aria-label={isPlaying ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
          title={
            isPlaying
              ? `${currentTrack.title} · Nhấn vào đĩa để tắt nhạc`
              : 'Nhạc nền đang tắt · Nhấn vào đĩa để phát'
          }
        >
          {/* Kim gạt đĩa nhạc cổ điển */}
          <span
            className={`umusic-tonearm ${isPlaying ? 'umusic-tonearm--active' : ''}`}
            aria-hidden="true"
          />

          {/* Thân đĩa nhạc xoay tròn */}
          <span className="umusic-disc">
            <span className="umusic-disc-grooves" />
            <span className="umusic-disc-sheen" />
            <span className="umusic-disc-label">
              <span className="umusic-disc-ring" />
              {isPlaying ? (
                <svg
                  className="umusic-center-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M9 18V5l12-2v13" />
                  <circle cx="6" cy="18" r="3" />
                  <circle cx="18" cy="16" r="3" />
                </svg>
              ) : (
                <svg
                  className="umusic-center-icon umusic-center-icon--muted"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M9 18V5l12-2v13" />
                  <circle cx="6" cy="18" r="3" />
                  <circle cx="18" cy="16" r="3" />
                  <line x1="3" y1="3" x2="21" y2="21" stroke="#ff8a98" strokeWidth="2.5" />
                </svg>
              )}
            </span>
          </span>
        </button>

        {/* Nút chuyển bài luôn hiển thị cạnh góc dưới đĩa nhạc (dùng được cả trên Mobile & PC) */}
        <button
          type="button"
          className="umusic-next-floating-btn"
          onClick={handleNextTrack}
          title="Đổi sang bài nhạc kế tiếp"
          aria-label="Đổi bài nhạc kế tiếp"
        >
          <svg
            viewBox="0 0 24 24"
            width="11"
            height="11"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M5 4l10 8-10 8V4zm12 0h2v16h-2V4z" />
          </svg>
        </button>
      </div>

      {/* Nhãn tên bài nhạc hiện khi di chuột (PC) hoặc khi vừa bấm chuyển bài (Mobile) */}
      <div className={`umusic-controls-pill ${showMobileToast ? 'is-visible' : ''}`}>
        <span className="umusic-tooltip-text">
          {isPlaying ? `✦ ${currentTrack.title}` : '✦ Đã tắt nhạc'}
        </span>
      </div>
    </div>
  )
}
