import { useEffect, useState } from 'react'
import './CoTrangHero.css'

// Deterministic particle layout so the render is stable between reloads
const PARTICLES = Array.from({ length: 20 }, (_, i) => {
  const seed = (i * 9301 + 49297) % 233280
  const r = seed / 233280
  return {
    left: `${(i * 37 + r * 23) % 100}%`,
    size: `${2 + ((i * 7) % 3)}px`,
    duration: `${14 + ((i * 5) % 10)}s`,
    delay: `${-((i * 3.1) % 18)}s`,
    drift: `${(i % 2 === 0 ? 1 : -1) * (12 + ((i * 11) % 28))}px`,
  }
})

// 4 vertical curtain panels (left-to-right on screen: index 0, 1, 2, 3)
// Order of dropping & lifting is strictly LEFT-TO-RIGHT: panel 0 -> 1 -> 2 -> 3
const CURTAIN_PANELS = [
  { index: 0, orderFromLeft: 0, toneClass: 'cotrang-panel--1' },
  { index: 1, orderFromLeft: 1, toneClass: 'cotrang-panel--2' },
  { index: 2, orderFromLeft: 2, toneClass: 'cotrang-panel--3' },
  { index: 3, orderFromLeft: 3, toneClass: 'cotrang-panel--4' },
]

const LOADING_DURATION_MS = 3000

function CurtainWaveMotif({ index }) {
  const gradId = `panel-wave-grad-${index}`
  return (
    <svg
      className="cotrang-panel-waves"
      viewBox="0 0 260 640"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fbe3e6" stopOpacity="0.48" />
          <stop offset="50%" stopColor="#e8b8be" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#d9c6a8" stopOpacity="0.28" />
        </linearGradient>
      </defs>

      {/* Inner vertical border lines */}
      <rect
        x="12"
        y="18"
        width="236"
        height="604"
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth="1.1"
      />
      <rect
        x="18"
        y="24"
        width="224"
        height="592"
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth="0.6"
        strokeOpacity="0.65"
      />

      {/* Corner Fretwork (Hồi Văn 回纹) */}
      <g
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth="1.4"
        strokeLinecap="square"
      >
        <path d="M 24 54 V 30 H 48 V 42 H 34" />
        <path d="M 236 54 V 30 H 212 V 42 H 226" />
        <path d="M 24 586 V 610 H 48 V 598 H 34" />
        <path d="M 236 586 V 610 H 212 V 598 H 226" />
      </g>

      {/* Classical Chinese Rolling Wave & Cloud Linework (inspired by reference palette cards) */}
      <g
        fill="none"
        stroke={`url(#${gradId})`}
        strokeLinecap="round"
        transform={`translate(0, ${(index % 2) * 36 - 18})`}
      >
        {/* Upper flowing wave arcs */}
        <path
          d="M -10 145 C 45 110, 95 118, 135 152 C 175 186, 225 182, 270 148"
          strokeWidth="1.8"
        />
        <path
          d="M -10 156 C 45 122, 95 129, 135 163 C 175 197, 225 193, 270 159"
          strokeWidth="1.1"
        />
        <path
          d="M 55 130 C 78 102, 118 106, 126 132 C 132 148, 112 156, 102 144"
          strokeWidth="1.5"
        />

        {/* Lower multi-layered cresting waves & foam rings */}
        <path
          d="M -15 450 C 35 405, 105 408, 148 452 C 188 492, 232 486, 275 446"
          strokeWidth="2.1"
        />
        <path
          d="M -15 462 C 35 418, 105 420, 148 464 C 188 504, 232 498, 275 458"
          strokeWidth="1.3"
        />
        <path
          d="M -15 474 C 35 430, 105 432, 148 476 C 188 516, 232 510, 275 470"
          strokeWidth="0.9"
        />
        {/* Cresting wave curls */}
        <path
          d="M 42 422 C 66 388, 112 392, 122 424 C 128 444, 104 454, 92 438 C 84 426, 98 414, 108 424"
          strokeWidth="1.7"
        />
        <path
          d="M 152 468 C 176 436, 222 440, 230 468 C 236 486, 214 494, 202 480"
          strokeWidth="1.5"
        />

        {/* Sea-foam droplets (浪花珠) matching reference artwork */}
        <circle cx="38" cy="396" r="3.5" strokeWidth="1.2" />
        <circle cx="52" cy="384" r="2.2" strokeWidth="1.1" />
        <circle cx="128" cy="394" r="4" strokeWidth="1.2" />
        <circle cx="142" cy="404" r="2.5" strokeWidth="1.1" />
        <circle cx="195" cy="428" r="3.2" strokeWidth="1.2" />
        <circle cx="212" cy="418" r="2" strokeWidth="1" />
        <circle cx="84" cy="102" r="3" strokeWidth="1.1" />
        <circle cx="154" cy="118" r="2.4" strokeWidth="1" />
      </g>
    </svg>
  )
}

function CoTrangHero({ onReady, onDone }) {
  // phase: 'idle' -> 'dropping' (Cảnh 1) -> 'loading' (Cảnh 2: 5s) -> 'lifting' (Cảnh 3)
  const [phase, setPhase] = useState('idle')

  useEffect(() => {
    if (phase === 'idle') return undefined

    // Cảnh 1: 4 panels drop slowly from Left to Right (3 * 450ms delay + 2.2s drop = ~3.6s)
    if (phase === 'dropping') {
      const t1 = setTimeout(() => {
        if (onReady) onReady()
        setPhase('loading')
      }, 3600)
      return () => clearTimeout(t1)
    }

    // Cảnh 2: Misty scene runs for 5 seconds
    if (phase === 'loading') {
      const t2 = setTimeout(() => {
        setPhase('lifting')
      }, LOADING_DURATION_MS)
      return () => clearTimeout(t2)
    }

    // Cảnh 3: 4 panels lift slowly from Left to Right to reveal main website (~3.55s)
    if (phase === 'lifting') {
      const t3 = setTimeout(() => {
        if (onDone) onDone()
      }, 3550)
      return () => clearTimeout(t3)
    }

    return undefined
  }, [phase, onReady, onDone])

  const handleEnter = () => {
    if (phase !== 'idle') return
    setPhase('dropping')
  }

  const hideIntroBackdrop = phase === 'loading' || phase === 'lifting'

  return (
    <section
      className={`cotrang-hero cotrang-hero--${phase}${hideIntroBackdrop ? ' cotrang-hero--transparent' : ''}`}
      aria-label="Thiên Khuyết Niệm Mặc"
    >
      {/* Intro backdrop & title (hidden once the 4 curtains have fully covered the screen) */}
      {!hideIntroBackdrop && (
        <>
          <div className="cotrang-halo" aria-hidden="true" />

          <div className="cotrang-mist cotrang-mist--1" aria-hidden="true" />
          <div className="cotrang-mist cotrang-mist--2" aria-hidden="true" />
          <div className="cotrang-mist cotrang-mist--3" aria-hidden="true" />

          <div className="cotrang-particles" aria-hidden="true">
            {PARTICLES.map((p, i) => (
              <span
                key={i}
                className="cotrang-particle"
                style={{
                  left: p.left,
                  width: p.size,
                  height: p.size,
                  animationDuration: p.duration,
                  animationDelay: p.delay,
                  '--drift': p.drift,
                }}
              />
            ))}
          </div>

          <div className="cotrang-title-wrap">
            <div className="cotrang-title-float">
              <div className="cotrang-title-reveal">
                <button
                  type="button"
                  className="cotrang-title-btn"
                  onClick={handleEnter}
                  disabled={phase !== 'idle'}
                  aria-label="Vào Thiên Khuyết Niệm Mặc - Nhấn để bắt đầu"
                >
                  <img
                    className="cotrang-title-img"
                    src="/media/thien-khuyet-niem-mac.png"
                    alt="Thiên Khuyết Niệm Mặc"
                    draggable="false"
                  />
                </button>
                <div className="cotrang-sheen" aria-hidden="true" />
              </div>
            </div>
          </div>

          <div className="cotrang-vignette" aria-hidden="true" />
        </>
      )}

      {/* 4-Panel Left-to-Right Sequential Scroll Curtains (4 màn nhỏ thả chậm từ trái qua phải) */}
      <div className="cotrang-curtains" aria-hidden="true">
        {CURTAIN_PANELS.map((panel) => (
          <div
            key={panel.index}
            className={`cotrang-panel ${panel.toneClass}`}
            style={{
              '--order-from-left': panel.orderFromLeft,
            }}
          >
            <div className="cotrang-panel-body">
              <CurtainWaveMotif index={panel.index} />
            </div>

            {/* Individual bottom scroll rod & jade tassel for each of the 4 panels */}
            <div className="cotrang-panel-rod">
              <span className="cotrang-panel-rod-cap" />
              <span className="cotrang-panel-rod-bar" />
              <span className="cotrang-panel-rod-cap" />

              <div className="cotrang-panel-tassel">
                <svg viewBox="0 0 32 74" className="cotrang-panel-tassel-svg">
                  <line x1="16" y1="0" x2="16" y2="15" stroke="#e4c3a3" strokeWidth="1.8" />
                  <polygon
                    points="16,12 23,19 16,26 9,19"
                    fill="#7c3640"
                    stroke="#f6dde0"
                    strokeWidth="1.5"
                  />
                  <circle cx="16" cy="19" r="2.2" fill="#fbe8ea" />
                  <rect x="11.5" y="27" width="9" height="4" rx="1.5" fill="#e4c3a3" />
                  <path
                    d="M 12.5 31 L 10 68 M 14.8 31 L 14 71 M 16 31 L 16 72 M 17.2 31 L 18 71 M 19.5 31 L 22 68"
                    stroke="#eebec4"
                    strokeWidth="1.2"
                    strokeOpacity="0.88"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export default CoTrangHero
