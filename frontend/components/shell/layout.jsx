'use client'

import { useEffect, useRef } from 'react'
import {
  Home as HomeIcon, Compass, Library as LibraryIcon, Heart, Search, Clock3, Mic2,
  LogOut, Menu, X, ChevronLeft, ChevronRight, LogIn, ListMusic,
} from 'lucide-react'

export function BrandMark({ className = '' }) {
  return (
    <span className={`brand ${className}`}>
      <span className="brand-text">
        <span className="brand-word">
          <span className="sr-only">Songana</span>
          <span aria-hidden="true">S</span>
          <span className="brand-disc" aria-hidden="true" />
          <span aria-hidden="true">ngana</span>
        </span>
        <span className="brand-tag">Music · Studio</span>
      </span>
    </span>
  )
}

export function Sidebar({ page, navigate, user, onLogout, open, close, counts }) {
  const main = [
    { id: 'home', label: 'Home', icon: HomeIcon },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'explore', label: 'Explore', icon: Compass },
  ]
  const yours = [
    { id: 'library', label: 'Library', icon: LibraryIcon },
    { id: 'liked', label: 'Liked songs', icon: Heart, count: counts.liked },
    { id: 'recent', label: 'Recently played', icon: Clock3, count: counts.recent },
    { id: 'queue', label: 'Queue', icon: ListMusic, count: counts.queue },
  ]
  if (user?.role === 'artist') yours.push({ id: 'studio', label: 'Artist studio', icon: Mic2 })

  const item = ({ id, label, icon: Icon, count }) => (
    <button
      key={id}
      className={`nav-link ${page === id ? 'active' : ''}`}
      aria-current={page === id ? 'page' : undefined}
      onClick={() => { navigate(id); close() }}
    >
      <Icon /> <span>{label}</span>
      {count > 0 && <em className="nav-count">{count}</em>}
    </button>
  )

  return (
    <>
      <div className={`scrim ${open ? 'show' : ''}`} onClick={close} />
      <aside className={`sidebar glass ${open ? 'open' : ''}`}>
        <div className="sidebar-top">
          <BrandMark />
          <button className="icon-btn mobile-only" onClick={close} aria-label="Close navigation"><X /></button>
        </div>

        <nav className="nav-group" aria-label="Main">
          <span className="kicker">Navigate</span>
          {main.map(item)}
        </nav>

        <nav className="nav-group" aria-label="Your music">
          <span className="kicker">Your space</span>
          {yours.map(item)}
        </nav>

        <div className="sidebar-promo">
          <span className="kicker">Shortcuts</span>
          <p><kbd>Space</kbd> play / pause</p>
          <p><kbd>Shift</kbd>+<kbd>→</kbd> next track</p>
          <p><kbd>/</kbd> search</p>
        </div>

        <div className="sidebar-bottom">
          <div className="avatar">{user ? user.username?.[0]?.toUpperCase() : '?'}</div>
          <div className="profile-text">
            <strong>{user?.username || 'Guest'}</strong>
            <span>{user ? (user.role === 'artist' ? 'Artist account' : 'Listener') : 'Not signed in'}</span>
          </div>
          {user ? (
            <button className="icon-btn" onClick={onLogout} aria-label="Log out"><LogOut /></button>
          ) : (
            <button className="icon-btn" onClick={() => navigate('login')} aria-label="Sign in"><LogIn /></button>
          )}
        </div>
      </aside>
    </>
  )
}

export function Topbar({ query, setQuery, navigate, page, back, forward, canBack, canForward, onMenu, user }) {
  const inputRef = useRef(null)

  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <header className="topbar">
      <button className="icon-btn mobile-only" onClick={onMenu} aria-label="Open navigation"><Menu /></button>
      <div className="history desktop-only">
        <button className="icon-btn round" onClick={back} disabled={!canBack} aria-label="Go back"><ChevronLeft /></button>
        <button className="icon-btn round" onClick={forward} disabled={!canForward} aria-label="Go forward"><ChevronRight /></button>
      </div>

      <label className="search-box">
        <Search />
        <input
          ref={inputRef}
          value={query}
          aria-label="Search songs, artists, albums"
          placeholder="Search songs, artists, albums"
          onChange={(e) => {
            setQuery(e.target.value)
            if (page !== 'search') navigate('search')
          }}
        />
        {query ? (
          <button className="icon-btn tiny" onClick={() => setQuery('')} aria-label="Clear search"><X /></button>
        ) : (
          <kbd className="desktop-only">/</kbd>
        )}
      </label>

      <div className="topbar-right">
        {user ? (
          <span className="status-pill"><i /> Online</span>
        ) : (
          <>
            <button className="btn btn-ghost desktop-only" onClick={() => navigate('register')}>Sign up</button>
            <button className="btn btn-primary" onClick={() => navigate('login')}>Sign in</button>
          </>
        )}
      </div>
    </header>
  )
}
