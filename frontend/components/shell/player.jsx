'use client'

import { useEffect, useRef, useState } from 'react'
import {
  Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Repeat1, Heart,
  Volume2, Volume1, VolumeX, Maximize2, ChevronDown, ListMusic,
} from 'lucide-react'
import { Artwork, Equalizer } from './ui'
import { formatTime, getArtwork } from '../../lib/music-data'

// Animated spectrum. Driven by a smooth noise function rather than the Web Audio API,
// so it works with cross-origin audio files that do not send CORS headers.
export function Visualizer({ playing, bars = 48, className = '', color }) {
  const canvasRef = useRef(null)
  const playingRef = useRef(playing)
  playingRef.current = playing

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let frame
    let energy = 0
    const levels = new Array(bars).fill(0)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const resize = () => {
      const dpr = window.devicePixelRatio || 1
      canvas.width = canvas.clientWidth * dpr
      canvas.height = canvas.clientHeight * dpr
    }
    resize()
    window.addEventListener('resize', resize)

    const draw = (t) => {
      const { width, height } = canvas
      ctx.clearRect(0, 0, width, height)
      energy += ((playingRef.current ? 1 : 0.06) - energy) * 0.05
      const gap = width / bars
      const barW = Math.max(2, gap * 0.55)
      const grad = ctx.createLinearGradient(0, height, 0, 0)
      grad.addColorStop(0, '#68B2A0')
      grad.addColorStop(1, '#2C6975')
      ctx.fillStyle = grad
      for (let i = 0; i < bars; i += 1) {
        const time = reduced ? 0 : t / 1000
        const wave =
          0.5 + 0.5 * Math.sin(time * 3.1 + i * 0.45) * Math.cos(time * 1.7 + i * 0.13) +
          0.25 * Math.sin(time * 7 + i * 1.3)
        const shape = Math.sin((i / bars) * Math.PI) * 0.7 + 0.3
        const target = Math.max(0.04, Math.min(1, wave * shape)) * energy
        levels[i] += (target - levels[i]) * 0.25
        const h = Math.max(height * 0.03, levels[i] * height)
        const x = i * gap + (gap - barW) / 2
        ctx.beginPath()
        ctx.roundRect ? ctx.roundRect(x, height - h, barW, h, barW / 2) : ctx.rect(x, height - h, barW, h)
        ctx.fill()
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
    }
  }, [bars, color])

  return <canvas ref={canvasRef} className={`visualizer ${className}`} aria-hidden="true" />
}

function VolumeIcon({ volume, muted }) {
  if (muted || volume === 0) return <VolumeX />
  if (volume < 0.5) return <Volume1 />
  return <Volume2 />
}

function Range({ value, max, onChange, label, className = '' }) {
  const pct = max ? (value / max) * 100 : 0
  return (
    <input
      type="range"
      className={`range ${className}`}
      min="0"
      max={max || 0}
      step="any"
      value={Math.min(value, max || 0)}
      onChange={(e) => onChange(Number(e.target.value))}
      aria-label={label}
      style={{ '--pct': `${pct}%` }}
    />
  )
}

export function Player({ player, onExpand, expanded, onCollapse, navigate }) {
  const {
    activeSong: song, playing, setPlaying, next, prev, shuffle, setShuffle, repeat, cycleRepeat,
    volume, setVolume, muted, setMuted, isLiked, toggleLike, upNext,
  } = player
  const audioRef = useRef(null)
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState(0)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    if (!song?.uri) {
      audio.removeAttribute('src')
      return
    }
    if (audio.src !== song.uri) {
      audio.src = song.uri
      setProgress(0)
      setDuration(0)
    }
    if (playing) audio.play().catch(() => setPlaying(false))
  }, [song?.uri]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !song?.uri) return
    if (playing) audio.play().catch(() => setPlaying(false))
    else audio.pause()
  }, [playing]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume
      audioRef.current.muted = muted
    }
  }, [volume, muted])

  // Restart the current track when "previous" is pressed a few seconds in.
  const handlePrev = () => {
    const audio = audioRef.current
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0
      setProgress(0)
    } else prev()
  }

  const handleEnded = () => {
    const audio = audioRef.current
    if (repeat === 'one' && audio) {
      audio.currentTime = 0
      audio.play().catch(() => {})
    } else next(true)
  }

  const seek = (value) => {
    if (audioRef.current) audioRef.current.currentTime = value
    setProgress(value)
  }

  // Expose seek for keyboard shortcuts.
  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      const audio = audioRef.current
      if (!audio || !song) return
      if (e.key === 'ArrowRight' && !e.shiftKey) seek(Math.min(audio.currentTime + 5, audio.duration || 0))
      if (e.key === 'ArrowLeft' && !e.shiftKey) seek(Math.max(audio.currentTime - 5, 0))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [song])

  const liked = song && isLiked(song.id)
  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat
  const accent = song ? getArtwork(song.id).accent : undefined

  const controls = (big = false) => (
    <div className={`control-buttons ${big ? 'big' : ''}`}>
      <button className={`ctrl ${shuffle ? 'on' : ''}`} onClick={() => setShuffle(!shuffle)} aria-label="Shuffle" aria-pressed={shuffle}><Shuffle /></button>
      <button className="ctrl" onClick={handlePrev} aria-label="Previous track" disabled={!song}><SkipBack /></button>
      <button className="ctrl-main" onClick={() => song && setPlaying(!playing)} aria-label={playing ? 'Pause' : 'Play'} disabled={!song}>
        {playing ? <Pause /> : <Play />}
      </button>
      <button className="ctrl" onClick={() => next(false)} aria-label="Next track" disabled={!song}><SkipForward /></button>
      <button className={`ctrl ${repeat !== 'off' ? 'on' : ''}`} onClick={cycleRepeat} aria-label={`Repeat: ${repeat}`}><RepeatIcon /></button>
    </div>
  )

  const progressBar = (
    <div className="progress-line">
      <span>{formatTime(progress)}</span>
      <Range value={progress} max={duration} onChange={seek} label="Seek" />
      <span>{formatTime(duration)}</span>
    </div>
  )

  return (
    <>
      <audio
        ref={audioRef}
        preload="metadata"
        onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onEnded={handleEnded}
      />

      <footer className={`player glass ${song ? '' : 'is-empty'}`}>
        <div className="player-glow" style={{ '--glow': accent || '#68B2A0' }} />
        <div className="now-playing">
          {song ? (
            <>
              <button className="np-art-btn" onClick={onExpand} aria-label="Open now playing view">
                <Artwork seed={song.id} src={song.poster} className="player-art" />
                <span className="np-expand"><Maximize2 /></span>
              </button>
              <div className="np-text">
                <strong>{song.title}</strong>
                <span>{song.artist}</span>
              </div>
              <button
                className={`icon-btn like-btn ${liked ? 'liked' : ''}`}
                onClick={() => toggleLike(song)}
                aria-label={liked ? 'Remove from liked songs' : 'Like song'}
                aria-pressed={liked}
              >
                <Heart />
              </button>
            </>
          ) : (
            <div className="np-idle">
              <Equalizer active={false} />
              <span>Nothing playing — pick a track to start</span>
            </div>
          )}
        </div>

        <div className="player-center">
          {controls()}
          {progressBar}
        </div>

        <div className="player-right">
          <button className="icon-btn" onClick={() => navigate('queue')} aria-label="Open queue">
            <ListMusic />
            {upNext.length > 0 && <em className="dot-count">{upNext.length}</em>}
          </button>
          <button className="icon-btn" onClick={() => setMuted(!muted)} aria-label={muted ? 'Unmute' : 'Mute'}>
            <VolumeIcon volume={volume} muted={muted} />
          </button>
          <Range
            className="volume-range"
            value={muted ? 0 : volume}
            max={1}
            onChange={(v) => { setVolume(v); if (muted) setMuted(false) }}
            label="Volume"
          />
        </div>
        <div className="mini-progress" style={{ width: `${duration ? (progress / duration) * 100 : 0}%` }} />
      </footer>

      {expanded && song && (
        <div className="now-view" role="dialog" aria-label="Now playing">
          <div className="now-bg" style={song.poster ? { backgroundImage: `url("${song.poster}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : { background: getArtwork(song.id).background }} />
          <div className="now-inner">
            <div className="now-top">
              <button className="icon-btn round" onClick={onCollapse} aria-label="Close now playing"><ChevronDown /></button>
              <span className="kicker">Now playing · {song.album}</span>
              <span style={{ width: 40 }} />
            </div>
            <div className="now-stage">
              <div className={`vinyl ${playing ? 'spin' : ''}`}>
                <Artwork seed={song.id} src={song.poster} className="vinyl-label" />
              </div>
              <Visualizer playing={playing} bars={64} className="now-visualizer" color={accent} />
            </div>
            <div className="now-meta">
              <div>
                <h2>{song.title}</h2>
                <p>{song.artist} · <span className="chip chip-sm">{song.genre}</span></p>
              </div>
              <button
                className={`icon-btn round like-btn ${liked ? 'liked' : ''}`}
                onClick={() => toggleLike(song)}
                aria-label={liked ? 'Remove from liked songs' : 'Like song'}
                aria-pressed={liked}
              >
                <Heart />
              </button>
            </div>
            {progressBar}
            {controls(true)}
          </div>
        </div>
      )}
    </>
  )
}
