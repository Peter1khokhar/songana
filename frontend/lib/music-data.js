// Shared helpers for normalising API data and generating visuals.

// Generated covers (used when a track or album has no poster) stay inside the teal / mint palette.
const PALETTES = [
  ['#68B2A0', '#2C6975', '#163A41'],
  ['#CDE0C9', '#68B2A0', '#2C6975'],
  ['#E0ECDE', '#2C6975', '#1d4850'],
  ['#68B2A0', '#CDE0C9', '#2C6975'],
  ['#9CCBBE', '#2C6975', '#163A41'],
  ['#CDE0C9', '#3D8A8A', '#1d4850'],
]

export const GENRES = ['All', 'Electronic', 'Synthwave', 'Hip-Hop', 'Ambient', 'Indie', 'Lo-fi']

export function hashString(value = '') {
  let hash = 0
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash)
}

export function getArtwork(seed = 'sonora') {
  const h = hashString(String(seed))
  const [a, b, base] = PALETTES[h % PALETTES.length]
  const angle = h % 360
  const x = 20 + (h % 60)
  const y = 20 + ((h >> 3) % 60)
  return {
    accent: a,
    background: `radial-gradient(circle at ${x}% ${y}%, ${a}cc 0%, transparent 55%),
      radial-gradient(circle at ${100 - x}% ${100 - y}%, ${b}cc 0%, transparent 60%),
      linear-gradient(${angle}deg, ${base}, #2C6975)`,
    pattern: h % 3,
  }
}

export function genreFor(seed = '') {
  const list = GENRES.slice(1)
  return list[hashString(String(seed)) % list.length]
}

function artistName(artist) {
  if (artist && typeof artist === 'object') return artist.username || 'Unknown artist'
  return 'Unknown artist'
}

export function normalizeSong(song, albumTitle, albumPoster) {
  const id = song._id || song.id
  return {
    ...song,
    id,
    artistId: typeof song.artist === 'object' ? song.artist?._id : song.artist,
    artist: artistName(song.artist),
    album: albumTitle || song.album || 'Single',
    poster: song.poster || albumPoster || '',
    genre: song.genre || genreFor(id),
  }
}

export function normalizeAlbum(album) {
  const id = album._id || album.id
  return {
    ...album,
    id,
    artist: artistName(album.artist),
    musics: (album.musics || []).filter(Boolean).map((s) => normalizeSong(s, album.title, album.poster)),
  }
}

export function formatTime(value) {
  if (!Number.isFinite(value) || value < 0) return '0:00'
  const minutes = Math.floor(value / 60)
  const seconds = Math.floor(value % 60).toString().padStart(2, '0')
  return `${minutes}:${seconds}`
}

export function greeting(date = new Date()) {
  const h = date.getHours()
  if (h < 5) return 'Late night'
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}
