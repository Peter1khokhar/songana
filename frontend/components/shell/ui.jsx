'use client'

import { useEffect, useState } from 'react'
import { Play, Pause, Heart, ChevronRight, ListPlus, X, Check, AlertTriangle, Info } from 'lucide-react'
import { getArtwork } from '../../lib/music-data'

// Shows the uploaded poster when there is one; otherwise a generated cover.
export function Artwork({ seed, src, className = '', spinning = false, label }) {
  const art = getArtwork(seed)
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])
  if (src && !failed) {
    return (
      <div className={`artwork has-poster ${spinning ? 'is-spinning' : ''} ${className}`} aria-hidden={label ? undefined : 'true'} aria-label={label}>
        <img src={src} alt="" loading="lazy" draggable="false" onError={() => setFailed(true)} />
      </div>
    )
  }
  return (
    <div
      aria-hidden={label ? undefined : 'true'}
      aria-label={label}
      className={`artwork pattern-${art.pattern} ${spinning ? 'is-spinning' : ''} ${className}`}
      style={{ background: art.background, '--art-accent': art.accent }}
    >
      <span className="artwork-grid" />
      <span className="artwork-ring" />
      <span className="artwork-core" />
    </div>
  )
}

export function Equalizer({ active = true, className = '' }) {
  return (
    <span className={`equalizer ${active ? '' : 'paused'} ${className}`} aria-hidden="true">
      <i /><i /><i /><i />
    </span>
  )
}

export function SectionHeader({ title, kicker, action, onAction }) {
  return (
    <div className="section-header">
      <div>
        {kicker && <span className="kicker">{kicker}</span>}
        <h2>{title}</h2>
      </div>
      {action && (
        <button className="text-button" onClick={onAction}>
          {action} <ChevronRight />
        </button>
      )}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, text, action, onAction }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{Icon && <Icon />}</div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action && (
        <button className="btn btn-ghost" onClick={onAction}>{action}</button>
      )}
    </div>
  )
}

export function SongRow({ song, index, player }) {
  const { activeSong, playing, playSong, isLiked, toggleLike, addToQueue } = player
  const current = activeSong?.id === song.id
  const liked = isLiked(song.id)
  return (
    <div
      className={`song-row ${current ? 'current' : ''}`}
      onDoubleClick={() => playSong(song, player.context)}
    >
      <span className="track-index">
        {current && playing ? <Equalizer /> : <span className="num">{String(index + 1).padStart(2, '0')}</span>}
        <button
          className="row-play"
          onClick={() => playSong(song, player.context)}
          aria-label={`${current && playing ? 'Pause' : 'Play'} ${song.title}`}
        >
          {current && playing ? <Pause /> : <Play />}
        </button>
      </span>
      <Artwork seed={song.id} src={song.poster} className="row-art" />
      <div className="song-info">
        <strong>{song.title}</strong>
        <span>{song.artist}</span>
      </div>
      <span className="song-album">{song.album}</span>
      <span className="chip chip-sm song-genre">{song.genre}</span>
      <div className="row-actions">
        <button
          className={`icon-btn like-btn ${liked ? 'liked' : ''}`}
          onClick={() => toggleLike(song)}
          aria-label={liked ? `Remove ${song.title} from liked songs` : `Like ${song.title}`}
          aria-pressed={liked}
        >
          <Heart />
        </button>
        <button className="icon-btn" onClick={() => addToQueue(song)} aria-label={`Add ${song.title} to queue`}>
          <ListPlus />
        </button>
      </div>
    </div>
  )
}

export function SongList({ songs, player, context }) {
  const ctxPlayer = { ...player, context: context || songs }
  return (
    <div className="song-list">
      <div className="song-list-head" aria-hidden="true">
        <span>#</span><span /><span>Title</span><span className="song-album">Album</span><span className="song-genre">Genre</span><span />
      </div>
      {songs.map((song, i) => (
        <SongRow key={song.id} song={song} index={i} player={ctxPlayer} />
      ))}
    </div>
  )
}

export function SongCard({ song, player, context, index }) {
  const { activeSong, playing, playSong } = player
  const current = activeSong?.id === song.id
  return (
    <article className={`media-card ${current ? 'current' : ''}`}>
      <div className="media-art-wrap">
        <Artwork seed={song.id} src={song.poster} className="media-art" />
        <button
          className="fab"
          onClick={() => playSong(song, context)}
          aria-label={`${current && playing ? 'Pause' : 'Play'} ${song.title}`}
        >
          {current && playing ? <Pause /> : <Play />}
        </button>
        {current && playing && <Equalizer className="card-eq" />}
      </div>
      {index !== undefined && <span className="card-num">{String(index + 1).padStart(2, '0')}</span>}
      <strong>{song.title}</strong>
      <span>{song.artist}</span>
    </article>
  )
}

export function AlbumCard({ album, player, onOpen, index }) {
  return (
    <article
      className="media-card album-card"
      onClick={() => onOpen(album)}
      onKeyDown={(e) => e.key === 'Enter' && onOpen(album)}
      tabIndex={0}
      role="button"
      aria-label={`Open album ${album.title}`}
    >
      <div className="media-art-wrap">
        <div className="album-stack">
          <Artwork seed={album.id} src={album.poster || album.musics?.[0]?.poster} className="media-art" />
        </div>
        <button
          className="fab"
          aria-label={`Play ${album.title}`}
          onClick={(e) => {
            e.stopPropagation()
            if (album.musics?.[0]) player.playSong(album.musics[0], album.musics, true)
          }}
        >
          <Play />
        </button>
      </div>
      {index !== undefined && <span className="card-num">{String(index + 1).padStart(2, '0')}</span>}
      <strong>{album.title}</strong>
      <span>{album.artist} · {album.musics?.length || 0} tracks</span>
    </article>
  )
}

export function SkeletonGrid({ count = 5 }) {
  return (
    <div className="card-grid">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton-card">
          <div className="skeleton skeleton-art" />
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-line short" />
        </div>
      ))}
    </div>
  )
}

export function Modal({ open, title, onClose, children, footer }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal glass" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}

const TOAST_ICONS = { success: Check, error: AlertTriangle, info: Info }

export function Toasts({ toasts, dismiss }) {
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((t) => {
        const Icon = TOAST_ICONS[t.type] || Info
        return (
          <div key={t.id} className={`toast toast-${t.type}`}>
            <Icon />
            <span>{t.message}</span>
            <button className="icon-btn" onClick={() => dismiss(t.id)} aria-label="Dismiss"><X /></button>
          </div>
        )
      })}
    </div>
  )
}

const MARQUEE_WORDS = ['Independent artists', 'Electronic', 'Late-night sessions', 'Synthwave', 'Curated releases', 'Ambient', 'Hip-Hop', 'Lo-fi', 'Indie']

export function Marquee({ words = MARQUEE_WORDS }) {
  const row = [...words, ...words]
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee-track">
        {row.map((w, i) => (
          <span key={i}>{w}<b>✦</b></span>
        ))}
      </div>
    </div>
  )
}
