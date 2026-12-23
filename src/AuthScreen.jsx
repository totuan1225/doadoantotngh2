import React, { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api.js'
import sportAnalyticMark from './assets/sport-analytic-mark.png'
import './auth-screen.css'
import './auth-theme.css'

const TRANSITION_MS = 950

function clamp01(v) {
  return Math.max(0, Math.min(1, v))
}

function lerp(a, b, t) {
  return a + (b - a) * t
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

function easeInOutQuart(t) {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2
}

function sampleCubicBezier(p0, p1, p2, p3, steps) {
  const pts = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const u = 1 - t
    const tt = t * t
    const uu = u * u
    const uuu = uu * u
    const ttt = tt * t
    pts.push([
      uuu * p0[0] + 3 * uu * t * p1[0] + 3 * u * tt * p2[0] + ttt * p3[0],
      uuu * p0[1] + 3 * uu * t * p1[1] + 3 * u * tt * p2[1] + ttt * p3[1],
    ])
  }
  return pts
}

function computeWaveClipPath(progress, direction) {
  let lTop, lCp1x, lCp1y, lCp2x, lCp2y, lBotX, lBotY
  let rTop, rCp1x, rCp1y, rCp2x, rCp2y, rBotX, rBotY

  if (direction === -1) {
    // Register -> Login
    const a = easeInOutCubic(clamp01(progress / 0.6))
    const b = easeInOutQuart(clamp01((progress - 0.42) / 0.58))

    const nosePush = Math.sin(a * Math.PI)
    lTop = lerp(54, -4, Math.pow(a, 0.65))
    lBotX = lerp(102, -4, Math.pow(a, 1.5))
    lBotY = lerp(82, 102, Math.min(1, a * 1.4))
    lCp1x = lerp(51, -4, clamp01(a * 1.15)) - nosePush * 36
    lCp1y = lerp(44, 30, nosePush)
    lCp2x = lerp(74, -4, Math.pow(a, 1.25)) - nosePush * 8
    lCp2y = lerp(81, 52, nosePush)

    const rNose = Math.sin(b * Math.PI) * 14
    rTop = lerp(102, 46, b)
    rBotX = lerp(102, -2, b)
    rBotY = lerp(lerp(82, 102, Math.min(1, a * 1.4)), 82, b)
    rCp1x = lerp(102, 49, b) - rNose
    rCp1y = 44
    rCp2x = lerp(102, 26, b) - rNose * 0.6
    rCp2y = 81
  } else {
    // Login -> Register (exact mirror)
    const a = easeInOutCubic(clamp01(progress / 0.6))
    const b = easeInOutQuart(clamp01((progress - 0.42) / 0.58))

    const nosePush = Math.sin(a * Math.PI)
    rTop = lerp(46, 104, Math.pow(a, 0.65))
    rBotX = lerp(-2, 104, Math.pow(a, 1.5))
    rBotY = lerp(82, 102, Math.min(1, a * 1.4))
    rCp1x = lerp(49, 104, clamp01(a * 1.15)) + nosePush * 36
    rCp1y = lerp(44, 30, nosePush)
    rCp2x = lerp(26, 104, Math.pow(a, 1.25)) + nosePush * 8
    rCp2y = lerp(81, 52, nosePush)

    const lNose = Math.sin(b * Math.PI) * 14
    lTop = lerp(-2, 54, b)
    lBotX = lerp(-2, 102, b)
    lBotY = lerp(lerp(82, 102, Math.min(1, a * 1.4)), 82, b)
    lCp1x = lerp(-2, 51, b) + lNose
    lCp1y = 44
    lCp2x = lerp(-2, 74, b) + lNose * 0.6
    lCp2y = 81
  }

  const rightEdge = sampleCubicBezier([rTop, -2], [rCp1x, rCp1y], [rCp2x, rCp2y], [rBotX, rBotY], 26)
  const leftEdge = sampleCubicBezier([lBotX, lBotY], [lCp2x, lCp2y], [lCp1x, lCp1y], [lTop, -2], 26)
  const poly = rightEdge.concat(leftEdge).map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(', ')
  return `polygon(${poly})`
}

function EyeIcon({ open }) {
  return open ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export default function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [revealedMode, setRevealedMode] = useState('login')
  const [isAnimating, setIsAnimating] = useState(false)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showLoginPw, setShowLoginPw] = useState(false)
  const [showRegPw, setShowRegPw] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const cardRef = useRef(null)
  const waveRef = useRef(null)
  const rafRef = useRef(null)
  const timerRef = useRef(null)

  const isRegister = mode === 'register'

  useEffect(() => {
    if (waveRef.current) {
      waveRef.current.style.clipPath = computeWaveClipPath(0, 1)
    }
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const switchMode = useCallback(
    (targetMode) => {
      if (isAnimating || targetMode === mode || busy) return
      setError('')

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const isMobile = window.innerWidth <= 780
      const direction = targetMode === 'register' ? 1 : -1

      setIsAnimating(true)
      setMode(targetMode)
      setRevealedMode(null)

      if (isMobile || reduced) {
        if (waveRef.current) {
          waveRef.current.style.clipPath = computeWaveClipPath(1, direction)
        }
        timerRef.current = setTimeout(() => {
          setRevealedMode(targetMode)
          setIsAnimating(false)
        }, 120)
        return
      }

      let revealed = false
      const start = performance.now()

      const tick = (now) => {
        const p = clamp01((now - start) / TRANSITION_MS)
        if (waveRef.current) {
          waveRef.current.style.clipPath = computeWaveClipPath(p, direction)
        }
        if (!revealed && p >= 0.66) {
          revealed = true
          setRevealedMode(targetMode)
        }
        if (p < 1) {
          rafRef.current = requestAnimationFrame(tick)
        } else {
          rafRef.current = null
          setIsAnimating(false)
        }
      }

      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      rafRef.current = requestAnimationFrame(tick)
    },
    [busy, isAnimating, mode],
  )

  async function submit(event, submitMode) {
    event.preventDefault()
    if (isAnimating || busy) return
    if (submitMode === 'register' && Array.from(password).length < 10) {
      setError('Mật khẩu cần ít nhất 10 ký tự.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const user =
        submitMode === 'register'
          ? await api.register({ name, email, password })
          : await api.login({ email, password })
      onAuthenticated(user)
    } catch (err) {
      setError(err?.message || 'Không thể xác thực tài khoản.')
    } finally {
      setBusy(false)
    }
  }

  function handleMouseMove(e) {
    const card = cardRef.current
    if (!card || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const rect = card.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    card.querySelectorAll('[data-parallax]').forEach((el) => {
      const depth = Number(el.getAttribute('data-parallax') || 14)
      el.style.translate = `${(nx * depth).toFixed(1)}px ${(ny * depth).toFixed(1)}px`
    })
  }

  function handleMouseLeave() {
    const card = cardRef.current
    if (!card) return
    card.querySelectorAll('[data-parallax]').forEach((el) => {
      el.style.translate = '0px 0px'
    })
  }

  const loginVisible = revealedMode === 'login'
  const registerVisible = revealedMode === 'register'

  return (
    <main className="auth-screen">
      <div className="auth-shell theme-orbis">
        <div
          ref={cardRef}
          className="auth-card"
          data-mode={mode}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          {/* Mobile header */}
          <div className="mobile-hero" aria-hidden="true">
            <div className="brand-row" style={{ marginBottom: 10 }}>
              <img src={sportAnalyticMark} alt="" />
              <span className="auth-brand-name">
                <span className="auth-brand-sport">Sport</span>
                <span className="auth-brand-analytic">Analytic</span>
              </span>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800 }}>
              {isRegister ? 'HELLO, PLAYER' : 'WELCOME BACK'}
            </h2>
            <p style={{ fontSize: 12, opacity: 0.85, marginTop: 4 }}>
              {isRegister ? 'YOUR GAME, READY TO GROW' : "YOUR TEAM'S WEEK, IN ONE PLACE"}
            </p>
          </div>

          {/* TWO-COLUMN FORMS */}
          <div className="forms-grid">
            {/* LEFT COLUMN: REGISTER */}
            <div
              className={`form-col ${registerVisible ? 'panel-visible' : 'panel-hidden'}`}
              style={{ '--form-display': isRegister ? 'flex' : 'none' }}
              aria-hidden={!isRegister}
            >
              <div className="form-inner">
                <h1 className="form-title stagger-item s1">Tạo tài khoản</h1>
                <p className="form-sub stagger-item s1">
                  Theo dõi tiến bộ và lưu lại từng trận đấu.
                </p>

                <form className="field-stack" onSubmit={(e) => submit(e, 'register')}>
                  <div className="stagger-item s2">
                    <label className="soft-field">
                      <svg className="soft-field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                      <div className="soft-field-body">
                        <span className="soft-field-label">Họ và tên</span>
                        <input
                          type="text"
                          autoComplete="name"
                          required
                          maxLength={120}
                          tabIndex={isRegister ? 0 : -1}
                          className="soft-field-input"
                          placeholder="Nguyễn Văn A"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                        />
                      </div>
                    </label>
                  </div>

                  <div className="stagger-item s3">
                    <label className="soft-field">
                      <svg className="soft-field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                        <rect x="2" y="4" width="20" height="16" rx="2" />
                        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                      </svg>
                      <div className="soft-field-body">
                        <span className="soft-field-label">Email</span>
                        <input
                          type="email"
                          autoComplete="email"
                          required
                          maxLength={255}
                          tabIndex={isRegister ? 0 : -1}
                          className="soft-field-input"
                          placeholder="ban@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                        />
                      </div>
                    </label>
                  </div>

                  <div className="stagger-item s4">
                    <label className="soft-field">
                      <svg className="soft-field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                        <rect x="3" y="11" width="18" height="11" rx="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                      <div className="soft-field-body">
                        <span className="soft-field-label">Mật khẩu (ít nhất 10 ký tự)</span>
                        <input
                          type={showRegPw ? 'text' : 'password'}
                          autoComplete="new-password"
                          required
                          minLength={10}
                          maxLength={128}
                          tabIndex={isRegister ? 0 : -1}
                          className="soft-field-input"
                          placeholder="Ít nhất 10 ký tự"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                      </div>
                      <button
                        type="button"
                        tabIndex={isRegister ? 0 : -1}
                        className="show-btn"
                        onClick={() => setShowRegPw((prev) => !prev)}
                        aria-label={showRegPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        title={showRegPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      >
                        <EyeIcon open={showRegPw} />
                      </button>
                    </label>
                  </div>

                  {isRegister && error && (
                    <div className="auth-error stagger-item s5" role="alert">
                      {error}
                    </div>
                  )}

                  <div className="stagger-item s5" style={{ marginTop: 4 }}>
                    <button
                      disabled={busy || isAnimating}
                      tabIndex={isRegister ? 0 : -1}
                      type="submit"
                      className="cta-btn"
                    >
                      {busy ? 'Đang xử lý…' : 'Tạo tài khoản'}
                    </button>
                  </div>
                </form>

                <div className="form-footer stagger-item s6">
                  <span>Đã có tài khoản? </span>
                  <button
                    type="button"
                    tabIndex={isRegister ? 0 : -1}
                    className="link-btn"
                    onClick={() => switchMode('login')}
                  >
                    Đăng nhập
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: LOGIN */}
            <div
              className={`form-col ${loginVisible ? 'panel-visible' : 'panel-hidden'}`}
              style={{ '--form-display': !isRegister ? 'flex' : 'none' }}
              aria-hidden={isRegister}
            >
              <div className="form-inner">
                <h1 className="form-title stagger-item s1">Đăng nhập</h1>
                <p className="form-sub form-sub-accent stagger-item s1">
                  Dùng email để tiếp tục vào SportAnalytic.
                </p>

                <form className="field-stack" onSubmit={(e) => submit(e, 'login')}>
                  <div className="stagger-item s2">
                    <label className="soft-field">
                      <svg className="soft-field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                        <rect x="2" y="4" width="20" height="16" rx="2" />
                        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                      </svg>
                      <div className="soft-field-body">
                        <span className="soft-field-label">Email</span>
                        <input
                          type="email"
                          autoComplete="email"
                          required
                          maxLength={255}
                          tabIndex={!isRegister ? 0 : -1}
                          className="soft-field-input"
                          placeholder="ban@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                        />
                      </div>
                    </label>
                  </div>

                  <div className="stagger-item s3">
                    <label className="soft-field">
                      <svg className="soft-field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                        <rect x="3" y="11" width="18" height="11" rx="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                      <div className="soft-field-body">
                        <span className="soft-field-label">Mật khẩu</span>
                        <input
                          type={showLoginPw ? 'text' : 'password'}
                          autoComplete="current-password"
                          required
                          minLength={1}
                          maxLength={128}
                          tabIndex={!isRegister ? 0 : -1}
                          className="soft-field-input"
                          placeholder="••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                      </div>
                      <button
                        type="button"
                        tabIndex={!isRegister ? 0 : -1}
                        className="show-btn"
                        onClick={() => setShowLoginPw((prev) => !prev)}
                        aria-label={showLoginPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        title={showLoginPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      >
                        <EyeIcon open={showLoginPw} />
                      </button>
                    </label>
                  </div>

                  {!isRegister && error && (
                    <div className="auth-error stagger-item s4" role="alert">
                      {error}
                    </div>
                  )}

                  <div className="stagger-item s4" style={{ marginTop: 4 }}>
                    <button
                      disabled={busy || isAnimating}
                      tabIndex={!isRegister ? 0 : -1}
                      type="submit"
                      className="cta-btn"
                    >
                      {busy ? 'Đang xử lý…' : 'Đăng nhập'}
                    </button>
                  </div>
                </form>

                <div className="form-footer stagger-item s5">
                  <span>Chưa có tài khoản? </span>
                  <button
                    type="button"
                    tabIndex={!isRegister ? 0 : -1}
                    className="link-btn"
                    onClick={() => switchMode('register')}
                  >
                    Tạo tài khoản
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ANIMATED BLUE LIQUID WAVE LAYER */}
          <div ref={waveRef} className="wave-layer" aria-hidden="true" />

          {/* HERO TEXT LAYER */}
          <div className={`hero-panel hero-left ${loginVisible ? 'hero-visible' : 'hero-hidden'}`} aria-hidden="true">
            <div className="brand-row">
              <img src={sportAnalyticMark} alt="" />
              <span className="auth-brand-name">
                <span className="auth-brand-sport">Sport</span>
                <span className="auth-brand-analytic">Analytic</span>
              </span>
            </div>
            <h2 className="hero-title">WELCOME BACK</h2>
            <p className="hero-kicker">YOUR TEAM&apos;S WEEK, IN ONE PLACE</p>
            <p className="hero-desc">
              Hiểu rõ từng pha bóng và theo dõi hành trình tiến bộ của bạn.
            </p>
          </div>

          <div className={`hero-panel hero-right ${registerVisible ? 'hero-visible' : 'hero-hidden'}`} aria-hidden="true">
            <div className="brand-row">
              <img src={sportAnalyticMark} alt="" />
              <span className="auth-brand-name">
                <span className="auth-brand-sport">Sport</span>
                <span className="auth-brand-analytic">Analytic</span>
              </span>
            </div>
            <h2 className="hero-title">HELLO, PLAYER</h2>
            <p className="hero-kicker">YOUR GAME, READY TO GROW</p>
            <p className="hero-desc">
              Hiểu rõ từng pha bóng và theo dõi hành trình tiến bộ của bạn.
            </p>
          </div>

          {/* 3D SPHERES LAYER (ABOVE WAVE BOUNDARY) */}
          <div className="spheres-layer" aria-hidden="true">
            {/* Login Spheres */}
            <div
              data-parallax="24"
              className={`sphere-wrap ${loginVisible ? 'sphere-visible' : 'sphere-hidden'}`}
              style={{
                left: '-4.8%',
                bottom: '-14%',
                width: 'clamp(200px, 23vw, 340px)',
                height: 'clamp(200px, 23vw, 340px)',
              }}
            >
              <div className="sphere-obj bob-1" />
            </div>
            <div
              data-parallax="16"
              className={`sphere-wrap ${loginVisible ? 'sphere-visible' : 'sphere-hidden'}`}
              style={{
                left: '23.5%',
                bottom: '18%',
                width: 'clamp(165px, 18.5vw, 270px)',
                height: 'clamp(165px, 18.5vw, 270px)',
              }}
            >
              <div className="sphere-obj bob-2" />
            </div>
            <div
              data-parallax="10"
              className={`sphere-wrap ${loginVisible ? 'sphere-visible' : 'sphere-hidden'}`}
              style={{
                right: '-2.5%',
                bottom: '-4.5%',
                width: 'clamp(88px, 9.5vw, 145px)',
                height: 'clamp(88px, 9.5vw, 145px)',
              }}
            >
              <div className="sphere-obj bob-3" />
            </div>

            {/* Register Spheres (exact mirror) */}
            <div
              data-parallax="24"
              className={`sphere-wrap ${registerVisible ? 'sphere-visible' : 'sphere-hidden'}`}
              style={{
                right: '-4.8%',
                bottom: '-14%',
                width: 'clamp(200px, 23vw, 340px)',
                height: 'clamp(200px, 23vw, 340px)',
              }}
            >
              <div className="sphere-obj bob-1" />
            </div>
            <div
              data-parallax="16"
              className={`sphere-wrap ${registerVisible ? 'sphere-visible' : 'sphere-hidden'}`}
              style={{
                right: '23.5%',
                bottom: '18%',
                width: 'clamp(165px, 18.5vw, 270px)',
                height: 'clamp(165px, 18.5vw, 270px)',
              }}
            >
              <div className="sphere-obj bob-2" />
            </div>
            <div
              data-parallax="10"
              className={`sphere-wrap ${registerVisible ? 'sphere-visible' : 'sphere-hidden'}`}
              style={{
                left: '-2.5%',
                bottom: '-4.5%',
                width: 'clamp(88px, 9.5vw, 145px)',
                height: 'clamp(88px, 9.5vw, 145px)',
              }}
            >
              <div className="sphere-obj bob-3" />
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
