'use client'

import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, Headphones, Mic2, ArrowLeft, ShieldCheck, Zap, AudioWaveform } from 'lucide-react'
import { authApi } from '../../lib/api'
import { BrandMark } from './layout'
import { Visualizer } from './player'

export function AuthPage({ mode, navigate, onLogin }) {
  const isLogin = mode !== 'register'
  const [identity, setIdentity] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('user')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (isLogin ? !identity || !password : !username || !email || !password) {
      setError('Please fill in every field.')
      return
    }
    if (!isLogin && password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    try {
      setLoading(true)
      const res = isLogin
        ? await authApi.login({ email: identity.trim(), username: identity.trim(), password })
        : await authApi.register({ username: username.trim(), email: email.trim(), password, role })
      onLogin(res.data.user)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reach the server. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="aurora" aria-hidden="true"><i /><i /><i /></div>

      <aside className="auth-visual">
        <button className="back-link" onClick={() => navigate('home')}><ArrowLeft /> Back to app</button>
        <div className="auth-visual-body">
          <BrandMark className="brand-lg" />
          <h2>The art of <em>listening.</em></h2>
          <ul className="auth-points">
            <li><Zap /> Instant streaming from independent artists</li>
            <li><AudioWaveform /> Live queue, shuffle and repeat controls</li>
            <li><ShieldCheck /> Secure, cookie-based sessions</li>
          </ul>
        </div>
        <Visualizer playing bars={40} className="auth-visualizer" />
      </aside>

      <main className="auth-main">
        <form className="auth-card glass" onSubmit={submit} noValidate>
          <BrandMark className="mobile-only" />
          <span className="kicker">{isLogin ? 'Welcome back' : 'Create your account'}</span>
          <h1>{isLogin ? 'Sign in' : 'Join Songana'}</h1>

          {!isLogin && (
            <div className="role-picker" role="radiogroup" aria-label="Account type">
              {[
                ['user', 'Listener', 'Stream & save music', Headphones],
                ['artist', 'Artist', 'Upload & publish', Mic2],
              ].map(([value, label, hint, Icon]) => (
                <button
                  type="button"
                  key={value}
                  role="radio"
                  aria-checked={role === value}
                  aria-label={`${label}: ${hint}`}
                  className={`role ${role === value ? 'on' : ''}`}
                  onClick={() => setRole(value)}
                >
                  <Icon />
                  <strong>{label}</strong>
                  <span>{hint}</span>
                </button>
              ))}
            </div>
          )}

          {isLogin ? (
            <label className="field">
              <span>Email or username</span>
              <input autoComplete="username" value={identity} onChange={(e) => setIdentity(e.target.value)} placeholder="you@example.com" />
            </label>
          ) : (
            <>
              <label className="field">
                <span>Username</span>
                <input autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="nightcrawler" />
              </label>
              <label className="field">
                <span>Email</span>
                <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </label>
            </>
          )}
          <label className="field">
            <span>Password</span>
            <div className="input-wrap">
              <input
                type={show ? 'text' : 'password'}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
              <button type="button" className="icon-btn tiny" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
                {show ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </label>

          {error && <p className="form-error" role="alert">{error}</p>}

          <button className="btn btn-primary btn-lg full" disabled={loading}>
            {loading ? 'Please wait…' : isLogin ? 'Sign in' : 'Create account'} <ArrowRight />
          </button>

          <p className="auth-switch">
            {isLogin ? 'New here?' : 'Already have an account?'}{' '}
            <button type="button" onClick={() => { setError(''); navigate(isLogin ? 'register' : 'login') }}>
              {isLogin ? 'Create an account' : 'Sign in'}
            </button>
          </p>
        </form>
      </main>
    </div>
  )
}
