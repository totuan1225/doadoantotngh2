import React, { useState } from 'react'
import { api } from './api.js'
import './auth-screen.css'

export default function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const isRegister = mode === 'register'

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const user = isRegister
        ? await api.register({ name, email, password })
        : await api.login({ email, password })
      onAuthenticated(user)
    } catch (err) {
      setError(err?.message || 'Không thể xác thực tài khoản.')
    } finally {
      setBusy(false)
    }
  }

  function changeMode() {
    setError('')
    setMode(isRegister ? 'login' : 'register')
  }

  return (
    <main className="auth-screen">
      <div className="auth-frame">
        <p className="auth-caption">PICKLEIQ <span>·</span> PHÂN TÍCH TỪNG PHA BÓNG</p>
        <div className="auth-backdrop">
          <section className="auth-card" data-mode={mode}>
            <div className="auth-welcome" aria-hidden="true">
              <div className="auth-brand"><span className="auth-brand-mark">••</span> PickleIQ</div>
              <div className="auth-welcome-copy">
                <h2>{isRegister ? 'HELLO, PLAYER' : 'WELCOME BACK'}</h2>
                <p className="auth-eyebrow">{isRegister ? 'YOUR GAME, READY TO GROW' : 'YOUR TEAM’S WEEK, IN ONE PLACE'}</p>
                <p className="auth-welcome-description">
                  Hiểu rõ từng pha bóng và theo dõi hành trình tiến bộ của bạn.
                </p>
              </div>
              <span className="auth-orb auth-orb-main" />
              <span className="auth-orb auth-orb-corner" />
              <span className="auth-orb auth-orb-small" />
              <svg className="auth-ball-arc" viewBox="0 0 240 90" aria-hidden="true">
                <path className="auth-arc-line" d="M4 76 C56 12 165 8 232 62" />
                <g className="auth-rally-ball">
                  <circle r="8" />
                  <circle cx="-3" cy="-2" r="1.2" />
                  <circle cx="3" cy="-2.5" r="1.2" />
                  <circle cx="1" cy="3" r="1.2" />
                  <animateMotion dur="3.8s" repeatCount="indefinite"
                    path="M4 76 C56 12 165 8 232 62 C165 8 56 12 4 76" />
                </g>
              </svg>
            </div>

            <form className="auth-form" onSubmit={submit}>
              {isRegister && (
                <div className="auth-step"><span>01</span> TẠO TÀI KHOẢN</div>
              )}
              <h1>{isRegister ? 'Tạo hồ sơ người chơi' : 'Đăng nhập'}</h1>
              <p className="auth-form-intro">
                {isRegister
                  ? 'Theo dõi tiến bộ và lưu lại từng trận đấu.'
                  : 'Dùng email để tiếp tục vào PickleIQ.'}
              </p>

              {isRegister && (
                <label className="auth-field">
                  <span>Họ và tên</span>
                  <input autoComplete="name" required maxLength={120} value={name}
                    onChange={(event) => setName(event.target.value)} />
                </label>
              )}
              <label className="auth-field">
                <span>Email</span>
                <input type="email" autoComplete="email" required maxLength={255} value={email}
                  onChange={(event) => setEmail(event.target.value)} />
              </label>
              <label className="auth-field">
                <span>Mật khẩu</span>
                <input type="password" autoComplete={isRegister ? 'new-password' : 'current-password'}
                  required minLength={isRegister ? 10 : 1} maxLength={128} value={password}
                  onChange={(event) => setPassword(event.target.value)} />
                {isRegister && <small>Ít nhất 10 ký tự.</small>}
              </label>

              {error && <div className="auth-error" role="alert">{error}</div>}
              <button disabled={busy} type="submit" className="auth-submit">
                <span>{busy ? 'Đang xử lý…' : isRegister ? 'Bắt đầu với PickleIQ' : 'Đăng nhập'}</span>
              </button>
              <p className="auth-switch">
                {isRegister ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'}{' '}
                <button type="button" onClick={changeMode}>
                  {isRegister ? 'Đăng nhập' : 'Tạo tài khoản'}
                </button>
              </p>
            </form>
          </section>
        </div>
      </div>
    </main>
  )
}
