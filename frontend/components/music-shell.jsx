'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { authApi, musicApi } from '../lib/api'
import { normalizeAlbum, normalizeSong } from '../lib/music-data'
import { usePersistentState } from '../lib/use-persistent-state'
import { Sidebar, Topbar } from './shell/layout'
import { Player } from './shell/player'
import { Toasts } from './shell/ui'
import { Home, Explore, SearchPage, Library, LikedSongs, Recent, Queue, AlbumDetail } from './shell/pages'
import { ArtistStudio } from './shell/studio'
import { AuthPage } from './shell/auth'

const AUTH_PAGES = ['login', 'register']

export default function MusicShell() {
  // ---------- navigation ----------
  const [history, setHistory] = useState({ stack: [{ page: 'home' }], index: 0 })
  const route = history.stack[history.index]
  const page = route.page
  const mainRef = useRef(null)

  const navigate = useCallback((nextPage, extra = {}) => {
    setHistory(({ stack, index }) => {
      const cur = stack[index]
      if (cur.page === nextPage && !extra.album) return { stack, index }
      const trimmed = stack.slice(0, index + 1)
      return { stack: [...trimmed, { page: nextPage, ...extra }], index: trimmed.length }
    })
    mainRef.current?.scrollTo?.({ top: 0 })
  }, [])
  const back = () => setHistory((h) => ({ ...h, index: Math.max(0, h.index - 1) }))
  const forward = () => setHistory((h) => ({ ...h, index: Math.min(h.stack.length - 1, h.index + 1) }))

  // ---------- data ----------
  const [user, setUser] = useState(null)
  const [songs, setSongs] = useState([])
  const [albums, setAlbums] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [mobileNav, setMobileNav] = useState(false)

  // ---------- toasts ----------
  const [toasts, setToasts] = useState([])
  const dismissToast = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const toast = useCallback((message, type = 'info') => {
    const id = Math.random().toString(36).slice(2)
    setToasts((t) => [...t.slice(-3), { id, message, type }])
    setTimeout(() => dismissToast(id), 3800)
  }, [dismissToast])

  const loadMusic = useCallback(async () => {
    try {
      const [m, a] = await Promise.all([musicApi.all(), musicApi.albums()])
      setSongs((m.data?.musics || []).map((s) => normalizeSong(s)).reverse())
      setAlbums((a.data?.albums || []).map(normalizeAlbum).reverse())
    } catch (err) {
      if (err.response?.status !== 401) toast('Could not load music from the server.', 'error')
      setSongs([])
      setAlbums([])
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    ;(async () => {
      try {
        const res = await authApi.me()
        setUser(res.data.user)
        await loadMusic()
      } catch {
        setUser(null)
        setLoading(false)
      }
    })()
  }, [loadMusic])

  // ---------- player state ----------
  const [activeSong, setActiveSong] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [playlist, setPlaylist] = useState([])
  const [upNext, setUpNext] = useState([])
  const [shuffle, setShuffle] = usePersistentState('sonora:shuffle', false)
  const [repeat, setRepeat] = usePersistentState('sonora:repeat', 'off')
  const [volume, setVolume] = usePersistentState('sonora:volume', 0.8)
  const [muted, setMuted] = useState(false)
  const [liked, setLiked] = usePersistentState('sonora:liked', [])
  const [recent, setRecent] = usePersistentState('sonora:recent', [])
  const [expanded, setExpanded] = useState(false)

  const start = useCallback((song) => {
    setActiveSong(song)
    setPlaying(true)
    setRecent((r) => [song.id, ...r.filter((id) => id !== song.id)].slice(0, 30))
  }, [setRecent])

  const playSong = useCallback((song, context, force = false) => {
    if (!song) return
    if (!force && activeSong?.id === song.id) {
      setPlaying((p) => !p)
      return
    }
    if (context?.length) setPlaylist(context)
    else setPlaylist((pl) => (pl.some((s) => s.id === song.id) ? pl : [song]))
    start(song)
  }, [activeSong, start])

  const shufflePlay = useCallback((list) => {
    if (!list?.length) return
    setShuffle(true)
    setPlaylist(list)
    start(list[Math.floor(Math.random() * list.length)])
  }, [setShuffle, start])

  const next = useCallback((auto = false) => {
    if (upNext.length) {
      const [first, ...rest] = upNext
      setUpNext(rest)
      start(first)
      return
    }
    const list = playlist.length ? playlist : songs
    if (!list.length) return
    const idx = list.findIndex((s) => s.id === activeSong?.id)
    if (shuffle && list.length > 1) {
      let r = idx
      while (r === idx) r = Math.floor(Math.random() * list.length)
      start(list[r])
      return
    }
    if (idx + 1 >= list.length && auto && repeat === 'off') {
      setPlaying(false)
      return
    }
    start(list[(idx + 1) % list.length])
  }, [upNext, playlist, songs, activeSong, shuffle, repeat, start])

  const prev = useCallback(() => {
    const list = playlist.length ? playlist : songs
    if (!list.length) return
    const idx = list.findIndex((s) => s.id === activeSong?.id)
    start(list[(idx - 1 + list.length) % list.length])
  }, [playlist, songs, activeSong, start])

  const toggleLike = useCallback((song) => {
    // Keep side effects out of the state updater: React may run updaters twice in dev.
    const has = liked.includes(song.id)
    setLiked((l) => (has ? l.filter((id) => id !== song.id) : [song.id, ...l.filter((id) => id !== song.id)]))
    toast(has ? `Removed “${song.title}” from Liked songs` : `Added “${song.title}” to Liked songs`, has ? 'info' : 'success')
  }, [liked, setLiked, toast])

  const player = useMemo(() => ({
    activeSong, playing, setPlaying, playSong, shufflePlay, next, prev, playlist,
    shuffle, setShuffle, repeat,
    cycleRepeat: () => setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off')),
    volume, setVolume, muted, setMuted,
    isLiked: (id) => liked.includes(id),
    likedCount: liked.length,
    toggleLike,
    upNext,
    addToQueue: (song) => { setUpNext((q) => [...q, song]); toast(`Queued “${song.title}”`, 'success') },
    removeFromQueue: (i) => setUpNext((q) => q.filter((_, idx) => idx !== i)),
    clearQueue: () => setUpNext([]),
  }), [activeSong, playing, playSong, shufflePlay, next, prev, playlist, shuffle, setShuffle, repeat, setRepeat,
    volume, setVolume, muted, liked, toggleLike, upNext, toast])

  // ---------- global keyboard shortcuts ----------
  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      // Space always toggles playback (Enter still activates focused buttons).
      if (e.code === 'Space' && activeSong) {
        e.preventDefault()
        setPlaying((p) => !p)
      }
      if (e.shiftKey && e.key === 'ArrowRight') next(false)
      if (e.shiftKey && e.key === 'ArrowLeft') prev()
      if (e.key === 'Escape') setExpanded(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeSong, next, prev])

  // ---------- auth ----------
  const handleLogin = async (account) => {
    setUser(account)
    toast(`Welcome, ${account.username}!`, 'success')
    navigate('home')
    setLoading(true)
    await loadMusic()
  }

  const handleLogout = async () => {
    try { await authApi.logout() } catch {}
    setUser(null)
    setActiveSong(null)
    setPlaying(false)
    setSongs([])
    setAlbums([])
    setUpNext([])
    navigate('home')
    toast('Signed out', 'info')
  }

  const openAlbum = async (album) => {
    navigate('album', { album })
    try {
      const res = await musicApi.album(album.id)
      const data = res.data?.album
      if (data && !Array.isArray(data)) {
        const fresh = normalizeAlbum(data)
        setHistory((h) => ({
          ...h,
          stack: h.stack.map((r) => (r.page === 'album' && r.album?.id === fresh.id ? { ...r, album: fresh } : r)),
        }))
      }
    } catch {}
  }

  // ---------- render ----------
  if (AUTH_PAGES.includes(page)) {
    return (
      <>
        <AuthPage mode={page} navigate={navigate} onLogin={handleLogin} />
        <Toasts toasts={toasts} dismiss={dismissToast} />
      </>
    )
  }

  const shared = { songs, albums, player, user, loading, navigate, openAlbum }
  let content
  switch (page) {
    case 'explore': content = <Explore {...shared} />; break
    case 'search': content = <SearchPage {...shared} query={query} setQuery={setQuery} />; break
    case 'library': content = <Library {...shared} />; break
    case 'liked': content = <LikedSongs {...shared} />; break
    case 'recent': content = <Recent {...shared} recent={recent} clearRecent={() => setRecent([])} />; break
    case 'queue': content = <Queue player={player} />; break
    case 'album': content = route.album ? <AlbumDetail album={route.album} player={player} onBack={back} /> : null; break
    case 'studio':
      content = user?.role === 'artist'
        ? <ArtistStudio user={user} songs={songs} albums={albums} player={player} onChanged={loadMusic} toast={toast} />
        : <Home {...shared} recent={recent} />
      break
    default: content = <Home {...shared} recent={recent} />
  }

  return (
    <div className="app-shell">
      <div className="aurora" aria-hidden="true"><i /><i /><i /></div>
      <Sidebar
        page={page}
        navigate={navigate}
        user={user}
        onLogout={handleLogout}
        open={mobileNav}
        close={() => setMobileNav(false)}
        counts={{ liked: liked.length, recent: recent.length, queue: upNext.length }}
      />
      <div className="main-column" ref={mainRef}>
        <Topbar
          query={query}
          setQuery={setQuery}
          navigate={navigate}
          page={page}
          back={back}
          forward={forward}
          canBack={history.index > 0}
          canForward={history.index < history.stack.length - 1}
          onMenu={() => setMobileNav(true)}
          user={user}
        />
        <main key={`${page}-${route.album?.id || ''}`} className="page-enter">{content}</main>
      </div>
      <Player
        player={player}
        expanded={expanded}
        onExpand={() => setExpanded(true)}
        onCollapse={() => setExpanded(false)}
        navigate={navigate}
      />
      <Toasts toasts={toasts} dismiss={dismissToast} />
    </div>
  )
}
