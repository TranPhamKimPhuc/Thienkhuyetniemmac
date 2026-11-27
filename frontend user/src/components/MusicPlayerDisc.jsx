import { useEffect, useRef, useState } from 'react'
import './MusicPlayerDisc.css'

export default function MusicPlayerDisc() {
  const audioRef = useRef(null)
  const [isPlaying, setIsPlaying] = useState(false)
  // Ghi nhận khi người dùng chủ động bấm tắt nhạc để không tự bật lại ngoài ý muốn
  const userManuallyPausedRef = useRef(false)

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
    }
  }, [])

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
  }

  return (
    <div className="umusic-widget">
      <audio
        ref={audioRef}
        src="/media/bgm-thien-khuyet.mp3"
        loop
        preload="auto"
      />

      {/* Nốt nhạc bay lên khi đĩa đang quay */}
      {isPlaying && (
        <div className="umusic-notes" aria-hidden="true">
          <span className="umusic-note umusic-note--1">♪</span>
          <span className="umusic-note umusic-note--2">♫</span>
          <span className="umusic-note umusic-note--3">♪</span>
        </div>
      )}

      <button
        type="button"
        className={`umusic-disc-btn ${isPlaying ? 'is-playing' : 'is-paused'}`}
        onClick={handleToggleMusic}
        aria-label={isPlaying ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
        title={isPlaying ? 'Đang phát nhạc nền · Nhấn để tạm dừng' : 'Nhạc nền đang tắt · Nhấn để phát'}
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

      {/* Nhãn trạng thái nhỏ hiện khi di chuột */}
      <span className="umusic-tooltip" aria-hidden="true">
        {isPlaying ? '✦ Nhạc Nền · Nhấn để tắt' : '✦ Nhạc Nền · Nhấn để phát'}
      </span>
    </div>
  )
}
