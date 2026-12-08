'use client'

import { useEffect, useRef, useState } from 'react'
import { UploadCloud, Disc3, Music2, FileAudio, Check, Mic2, Layers, ImagePlus, X, Loader2 } from 'lucide-react'
import { musicApi } from '../../lib/api'
import { Artwork, SectionHeader, EmptyState, Modal } from './ui'

const MAX_POSTER_MB = 5

function checkPoster(file, toast) {
  if (!file) return false
  if (!file.type.startsWith('image/')) {
    toast('Choose an image file (JPG, PNG or WebP) for the poster.', 'error')
    return false
  }
  if (file.size > MAX_POSTER_MB * 1024 * 1024) {
    toast(`Posters can be up to ${MAX_POSTER_MB} MB.`, 'error')
    return false
  }
  return true
}

// Local preview URL for a chosen file, revoked when it changes.
function usePreview(file) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!file) { setUrl(''); return }
    const next = URL.createObjectURL(file)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [file])
  return url
}

function PosterPicker({ file, onChange, toast, label = 'Poster' }) {
  const inputRef = useRef(null)
  const preview = usePreview(file)
  return (
    <div className="poster-picker">
      <span className="field-label">{label} <i>optional</i></span>
      <button type="button" className={`poster-drop ${preview ? 'has-image' : ''}`} onClick={() => inputRef.current?.click()}>
        {preview ? <img src={preview} alt="Selected poster preview" /> : (
          <>
            <ImagePlus />
            <span>Add poster</span>
            <small>Square image, up to {MAX_POSTER_MB} MB</small>
          </>
        )}
      </button>
      {preview && (
        <button type="button" className="poster-remove" onClick={() => { onChange(null); if (inputRef.current) inputRef.current.value = '' }}>
          <X /> Remove
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (checkPoster(f, toast)) onChange(f)
          e.target.value = ''
        }}
      />
    </div>
  )
}

// A cover tile with a "Change poster" action for a track or album the artist owns.
function PosterTile({ item, sub, onUpload }) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  return (
    <article className="poster-tile">
      <div className="poster-tile-art">
        <Artwork seed={item.id} src={item.poster} className="media-art" />
        <button type="button" className="poster-change" onClick={() => inputRef.current?.click()} disabled={busy}>
          {busy ? <Loader2 className="spin-icon" /> : <ImagePlus />}
          {busy ? 'Uploading' : item.poster ? 'Change poster' : 'Add poster'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            setBusy(true)
            await onUpload(item, f)
            setBusy(false)
          }}
        />
      </div>
      <strong>{item.title}</strong>
      <span>{sub}</span>
    </article>
  )
}

export function ArtistStudio({ user, songs, albums, onChanged, toast }) {
  const myTracks = songs.filter((s) => String(s.artistId) === String(user.id))
  const myAlbums = albums.filter((a) => String(a.artist) === String(user.username))

  const [title, setTitle] = useState('')
  const [file, setFile] = useState(null)
  const [poster, setPoster] = useState(null)
  const [drag, setDrag] = useState(false)
  const [progress, setProgress] = useState(0)
  const [uploading, setUploading] = useState(false)
  const inputRef = useRef(null)

  const [albumOpen, setAlbumOpen] = useState(false)
  const [albumTitle, setAlbumTitle] = useState('')
  const [albumPoster, setAlbumPoster] = useState(null)
  const [selected, setSelected] = useState([])
  const [creating, setCreating] = useState(false)

  const pickFile = (f) => {
    if (!f) return
    if (!f.type.startsWith('audio/')) {
      toast('Choose an audio file (MP3, WAV or M4A).', 'error')
      return
    }
    setFile(f)
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, ''))
  }

  const upload = async (e) => {
    e.preventDefault()
    if (!file || !title.trim()) {
      toast('Add a title and choose an audio file.', 'error')
      return
    }
    const form = new FormData()
    form.append('title', title.trim())
    form.append('music', file)
    if (poster) form.append('poster', poster)
    try {
      setUploading(true)
      setProgress(0)
      await musicApi.upload(form, (evt) => evt.total && setProgress(Math.round((evt.loaded / evt.total) * 100)))
      toast(`“${title.trim()}” published`, 'success')
      setTitle('')
      setFile(null)
      setPoster(null)
      if (inputRef.current) inputRef.current.value = ''
      onChanged()
    } catch (err) {
      toast(err.response?.data?.message || 'Upload failed. Check your connection and try again.', 'error')
    } finally {
      setUploading(false)
    }
  }

  const createAlbum = async () => {
    if (!albumTitle.trim() || !selected.length) {
      toast('Give the album a title and pick at least one track.', 'error')
      return
    }
    const form = new FormData()
    form.append('title', albumTitle.trim())
    form.append('musicIds', JSON.stringify(selected))
    if (albumPoster) form.append('poster', albumPoster)
    try {
      setCreating(true)
      await musicApi.createAlbum(form)
      toast(`Album “${albumTitle.trim()}” created`, 'success')
      setAlbumOpen(false)
      setAlbumTitle('')
      setAlbumPoster(null)
      setSelected([])
      onChanged()
    } catch (err) {
      toast(err.response?.data?.message || 'Could not create the album. Try again.', 'error')
    } finally {
      setCreating(false)
    }
  }

  const replacePoster = (kind) => async (item, f) => {
    if (!checkPoster(f, toast)) return
    const form = new FormData()
    form.append('poster', f)
    try {
      if (kind === 'track') await musicApi.setTrackPoster(item.id, form)
      else await musicApi.setAlbumPoster(item.id, form)
      toast(`Poster updated for “${item.title}”`, 'success')
      onChanged()
    } catch (err) {
      toast(err.response?.data?.message || 'Could not update the poster. Try again.', 'error')
    }
  }

  const toggle = (id) => setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))

  return (
    <div className="page-content">
      <div className="page-heading">
        <span className="kicker"><Mic2 /> Creator tools</span>
        <h1>Artist studio</h1>
        <p>Upload tracks with their posters, build albums and keep your covers up to date.</p>
      </div>

      <div className="stat-grid">
        <div className="stat"><Music2 /><strong>{myTracks.length}</strong><span>Your tracks</span></div>
        <div className="stat"><Disc3 /><strong>{myAlbums.length}</strong><span>Your albums</span></div>
        <div className="stat"><Layers /><strong>{songs.length}</strong><span>Tracks on Songana</span></div>
      </div>

      <div className="studio-grid">
        <form className="studio-card" onSubmit={upload}>
          <h2><UploadCloud /> Upload a track</h2>
          <div className="upload-row">
            <div
              className={`dropzone ${drag ? 'drag' : ''} ${file ? 'has-file' : ''}`}
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); pickFile(e.dataTransfer.files?.[0]) }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
            >
              <input ref={inputRef} type="file" accept="audio/*" hidden onChange={(e) => pickFile(e.target.files?.[0])} />
              {file ? (
                <>
                  <FileAudio />
                  <strong>{file.name}</strong>
                  <span>{(file.size / 1024 / 1024).toFixed(1)} MB. Click to replace.</span>
                </>
              ) : (
                <>
                  <UploadCloud />
                  <strong>Drop your audio here</strong>
                  <span>Or click to browse. MP3, WAV or M4A.</span>
                </>
              )}
            </div>
            <PosterPicker file={poster} onChange={setPoster} toast={toast} label="Track poster" />
          </div>
          <label className="field">
            <span>Track title</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Midnight Signal" />
          </label>
          {uploading && (
            <div className="upload-progress"><div style={{ width: `${progress}%` }} /><span>{progress}%</span></div>
          )}
          <button className="btn btn-primary btn-lg full" disabled={uploading}>
            {uploading ? 'Publishing…' : 'Publish track'}
          </button>
        </form>

        <div className="studio-card album-promo">
          <h2><Disc3 /> Create an album</h2>
          <p>Bundle your tracks into one release with its own poster.</p>
          <div className="promo-stack" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <Artwork key={i} seed={myTracks[i]?.id || `promo-${user.id}-${i}`} src={myTracks[i]?.poster} className="promo-art" />
            ))}
          </div>
          <button className="btn btn-ghost btn-lg full" onClick={() => setAlbumOpen(true)} disabled={!myTracks.length}>
            {myTracks.length ? 'Create album' : 'Upload a track first'}
          </button>
        </div>
      </div>

      <section>
        <SectionHeader title="Your track posters" kicker={`${myTracks.filter((t) => t.poster).length} of ${myTracks.length} have a poster`} />
        {myTracks.length ? (
          <div className="card-grid">
            {myTracks.map((t) => <PosterTile key={t.id} item={t} sub={t.album} onUpload={replacePoster('track')} />)}
          </div>
        ) : (
          <EmptyState icon={Music2} title="Publish your first track" text="Tracks you upload show up here, where you can add or change their posters." />
        )}
      </section>

      {myAlbums.length > 0 && (
        <section>
          <SectionHeader title="Your album posters" kicker={`${myAlbums.length} albums`} />
          <div className="card-grid">
            {myAlbums.map((a) => <PosterTile key={a.id} item={a} sub={`${a.musics.length} tracks`} onUpload={replacePoster('album')} />)}
          </div>
        </section>
      )}

      <Modal
        open={albumOpen}
        title="New album"
        onClose={() => setAlbumOpen(false)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setAlbumOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={createAlbum} disabled={creating}>
              {creating ? 'Creating…' : `Create with ${selected.length} track${selected.length === 1 ? '' : 's'}`}
            </button>
          </>
        }
      >
        <div className="album-form-top">
          <PosterPicker file={albumPoster} onChange={setAlbumPoster} toast={toast} label="Album poster" />
          <label className="field">
            <span>Album title</span>
            <input autoFocus value={albumTitle} onChange={(e) => setAlbumTitle(e.target.value)} placeholder="Neon Horizons" />
          </label>
        </div>
        <span className="field-label">Tracks</span>
        <div className="pick-list">
          {myTracks.map((s) => (
            <button key={s.id} type="button" className={`pick ${selected.includes(s.id) ? 'on' : ''}`} onClick={() => toggle(s.id)} aria-pressed={selected.includes(s.id)}>
              <Artwork seed={s.id} src={s.poster} className="row-art" />
              <span>{s.title}</span>
              <span className="pick-check"><Check /></span>
            </button>
          ))}
        </div>
      </Modal>
    </div>
  )
}
