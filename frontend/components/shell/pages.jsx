'use client'

import { useMemo, useState } from 'react'
import {
  Play, Shuffle, Search, Heart, Clock3, Disc3, Music2, ChevronLeft, ListMusic, Trash2,
  LogIn, AudioWaveform, ArrowRight,
} from 'lucide-react'
import {
  Artwork, SectionHeader, SongList, SongCard, AlbumCard, EmptyState, SkeletonGrid, Equalizer, Marquee,
} from './ui'
import { Visualizer } from './player'
import { GENRES, greeting } from '../../lib/music-data'

function PageHeading({ kicker, title, text, children }) {
  return (
    <div className="page-heading">
      <span className="kicker">{kicker}</span>
      <h1>{title}</h1>
      {text && <p>{text}</p>}
      {children}
    </div>
  )
}

function GuestGate({ navigate }) {
  return (
    <EmptyState
      icon={LogIn}
      title="Sign in to unlock the catalog"
      text="Tracks and albums are streamed from your Songana account. Sign in or create a free account to start listening."
      action="Sign in"
      onAction={() => navigate('login')}
    />
  )
}

export function Home({ songs, albums, player, user, loading, navigate, openAlbum, recent }) {
  const featured = songs[0]
  const stats = [
    { label: 'Tracks', value: songs.length, icon: Music2 },
    { label: 'Albums', value: albums.length, icon: Disc3 },
    { label: 'Liked', value: player.likedCount, icon: Heart },
  ]
  const recentSongs = recent.map((id) => songs.find((s) => s.id === id)).filter(Boolean).slice(0, 6)

  return (
    <div className="page-content">
      <section className="hero grain">
        <div className="hero-light" aria-hidden="true"><i /><i /></div>
        <span className="hero-monogram" aria-hidden="true">S</span>
        <div className="hero-copy">
          <p className="kicker reveal">{greeting()}{user ? ` · ${user.username}` : ''}</p>
          <h1 className="reveal" style={{ '--d': '100ms' }}>
            The art of <br />listening <em>deeply.</em>
          </h1>
          <p className="hero-lede reveal" style={{ '--d': '200ms' }}>
            Independent artists, curated releases and a player built for long nights — stream, collect and keep the music that moves you.
          </p>
          <div className="hero-actions reveal" style={{ '--d': '300ms' }}>
            {user ? (
              <>
                <button className="btn btn-primary btn-lg" onClick={() => featured && player.playSong(featured, songs, true)} disabled={!featured}>
                  <Play /> Start listening
                </button>
                <button className="btn btn-ghost btn-lg" onClick={() => player.shufflePlay(songs)} disabled={!songs.length}>
                  <Shuffle /> Shuffle all
                </button>
              </>
            ) : (
              <>
                <button className="btn btn-primary btn-lg" onClick={() => navigate('register')}>Create free account</button>
                <button className="btn btn-ghost btn-lg" onClick={() => navigate('login')}>Sign in</button>
              </>
            )}
          </div>
          <dl className="hero-stats reveal" style={{ '--d': '400ms' }}>
            {stats.map(({ label, value }) => (
              <div key={label}>
                <dd>{loading ? '–' : String(value).padStart(2, '0')}</dd>
                <dt>{label}</dt>
              </div>
            ))}
          </dl>
        </div>
        <div className="hero-visual reveal" style={{ '--d': '250ms' }}>
          <div className="frame">
            <span className="frame-line" aria-hidden="true" />
            <span className="frame-corner tr" aria-hidden="true" />
            <span className="frame-corner bl" aria-hidden="true" />
            <div className="frame-media">
              <Artwork seed={player.activeSong?.id || featured?.id || 'sonora-hero'} src={(player.activeSong || featured)?.poster} className="frame-art" />
              <Visualizer playing={player.playing} bars={36} className="hero-visualizer" />
              <div className="frame-caption">
                <span className="kicker">{player.activeSong ? 'Now playing' : 'Featured release'}</span>
                <strong>{player.activeSong?.title || featured?.title || 'Your next obsession'}</strong>
                <span>{player.activeSong?.artist || featured?.artist || 'New music every day'}</span>
              </div>
            </div>
            <span className="frame-side" aria-hidden="true">Songana · Independent sound</span>
          </div>
        </div>
      </section>

      <Marquee />

      {!user && !loading ? (
        <GuestGate navigate={navigate} />
      ) : (
        <>
          {recentSongs.length > 0 && (
            <section>
              <SectionHeader kicker="Pick up where you left off" title={<>Jump back <em>in</em></>} action="History" onAction={() => navigate('recent')} />
              <div className="quick-grid">
                {recentSongs.map((song) => {
                  const current = player.activeSong?.id === song.id
                  return (
                    <button
                      key={song.id}
                      className={`quick-tile ${current ? 'current' : ''}`}
                      onClick={() => player.playSong(song, recentSongs)}
                    >
                      <Artwork seed={song.id} src={song.poster} className="quick-art" />
                      <span className="quick-text"><strong>{song.title}</strong><em>{song.artist}</em></span>
                      {current && player.playing ? <Equalizer /> : <Play className="quick-play" />}
                    </button>
                  )
                })}
              </div>
            </section>
          )}

          <section>
            <SectionHeader kicker="Trending on Songana" title={<>Fresh <em>drops</em></>} action="Explore" onAction={() => navigate('explore')} />
            {loading ? <SkeletonGrid /> : songs.length ? (
              <div className="card-grid">
                {songs.slice(0, 10).map((song, i) => (
                  <SongCard key={song.id} song={song} index={i} player={player} context={songs} />
                ))}
              </div>
            ) : (
              <EmptyState icon={Music2} title="No tracks yet" text="When artists upload music it will appear here." />
            )}
          </section>

          {albums.length > 0 && (
            <section>
              <SectionHeader kicker="Full releases" title={<>Albums to <em>sink into</em></>} action="Library" onAction={() => navigate('library')} />
              <div className="card-grid">
                {albums.slice(0, 10).map((album, i) => (
                  <AlbumCard key={album.id} album={album} index={i} player={player} onOpen={openAlbum} />
                ))}
              </div>
            </section>
          )}

          {songs.length > 0 && (
            <section>
              <SectionHeader kicker="Every track, one place" title={<>Every <em>track</em></>} />
              <SongList songs={songs} player={player} />
            </section>
          )}
        </>
      )}
    </div>
  )
}

export function Explore({ songs, albums, player, user, navigate, openAlbum }) {
  const [genre, setGenre] = useState('All')
  const filtered = genre === 'All' ? songs : songs.filter((s) => s.genre === genre)

  return (
    <div className="page-content">
      <PageHeading kicker="Browse the catalog" title={<>Explore <em>by mood</em></>} text="Dial into a vibe. Filter the catalog by genre and discover something new." />
      {!user ? <GuestGate navigate={navigate} /> : (
        <>
          <div className="genre-grid">
            {GENRES.slice(1).map((g, i) => (
              <button
                key={g}
                className={`genre-tile g-${i} ${genre === g ? 'selected' : ''}`}
                onClick={() => setGenre(genre === g ? 'All' : g)}
                aria-pressed={genre === g}
              >
                <span className="tile-num">{String(i + 1).padStart(2, '0')}</span>
                <span className="tile-name">{g}</span>
                <span className="tile-cta">{genre === g ? 'Selected' : 'Explore'} <ArrowRight /></span>
              </button>
            ))}
          </div>

          <div className="filter-row">
            {GENRES.map((g) => (
              <button key={g} className={`chip ${genre === g ? 'selected' : ''}`} onClick={() => setGenre(g)}>{g}</button>
            ))}
          </div>

          <section>
            <SectionHeader kicker={`${filtered.length} tracks`} title={genre === 'All' ? 'Everything' : genre} />
            {filtered.length ? (
              <div className="card-grid">
                {filtered.map((song, i) => <SongCard key={song.id} song={song} index={i} player={player} context={filtered} />)}
              </div>
            ) : (
              <EmptyState icon={AudioWaveform} title={`No ${genre} tracks yet`} text="Try another genre." action="Show all" onAction={() => setGenre('All')} />
            )}
          </section>

          {albums.length > 0 && (
            <section>
              <SectionHeader title="All albums" />
              <div className="card-grid">
                {albums.map((album) => <AlbumCard key={album.id} album={album} player={player} onOpen={openAlbum} />)}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}

export function SearchPage({ songs, albums, player, query, setQuery, user, navigate, openAlbum }) {
  const q = query.trim().toLowerCase()
  const songResults = useMemo(
    () => (q ? songs.filter((s) => `${s.title} ${s.artist} ${s.album} ${s.genre}`.toLowerCase().includes(q)) : []),
    [songs, q],
  )
  const albumResults = useMemo(
    () => (q ? albums.filter((a) => `${a.title} ${a.artist}`.toLowerCase().includes(q)) : []),
    [albums, q],
  )
  const top = songResults[0]

  return (
    <div className="page-content">
      <PageHeading kicker="Search" title={<>Find your <em>sound.</em></>}>
        <label className="large-search">
          <Search />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Songs, artists, albums, genres…"
            aria-label="Search"
          />
        </label>
      </PageHeading>

      {!user ? <GuestGate navigate={navigate} /> : !q ? (
        <>
          <SectionHeader title={<>Browse by <em>genre</em></>} />
          <div className="genre-grid">
            {GENRES.slice(1).map((g, i) => (
              <button key={g} className={`genre-tile g-${i}`} onClick={() => setQuery(g)}>
                <span className="tile-num">{String(i + 1).padStart(2, '0')}</span>
                <span className="tile-name">{g}</span>
                <span className="tile-cta">Search <ArrowRight /></span>
              </button>
            ))}
          </div>
        </>
      ) : songResults.length || albumResults.length ? (
        <>
          {top && (
            <section className="search-top">
              <div>
                <SectionHeader title="Top result" />
                <button className="top-result glass" onClick={() => player.playSong(top, songResults)}>
                  <Artwork seed={top.id} src={top.poster} className="top-art" />
                  <strong>{top.title}</strong>
                  <span>{top.artist} · <em className="chip chip-sm">Song</em></span>
                  <span className="fab fab-inline"><Play /></span>
                </button>
              </div>
              <div>
                <SectionHeader title="Songs" />
                <SongList songs={songResults.slice(0, 5)} player={player} context={songResults} />
              </div>
            </section>
          )}
          {albumResults.length > 0 && (
            <section>
              <SectionHeader title="Albums" />
              <div className="card-grid">
                {albumResults.map((a) => <AlbumCard key={a.id} album={a} player={player} onOpen={openAlbum} />)}
              </div>
            </section>
          )}
        </>
      ) : (
        <EmptyState icon={Search} title={`No results for “${query}”`} text="Check the spelling or try a different keyword." />
      )}
    </div>
  )
}

export function Library({ songs, albums, player, user, navigate, openAlbum }) {
  const [tab, setTab] = useState('all')
  const liked = songs.filter((s) => player.isLiked(s.id))
  const tabs = [['all', 'All'], ['songs', 'Liked songs'], ['albums', 'Albums']]

  return (
    <div className="page-content">
      <PageHeading kicker="Your collection" title={<>Your <em>library</em></>} text="Everything you have saved, in one place." />
      {!user ? <GuestGate navigate={navigate} /> : (
        <>
          <div className="segmented" role="tablist">
            {tabs.map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'selected' : ''} onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
          </div>

          {tab !== 'albums' && (
            <section>
              <SectionHeader title="Liked songs" kicker={`${liked.length} saved`} />
              {liked.length ? <SongList songs={liked} player={player} /> : (
                <EmptyState icon={Heart} title="No liked songs yet" text="Tap the heart on any track to save it here." />
              )}
            </section>
          )}
          {tab !== 'songs' && (
            <section>
              <SectionHeader title="Albums" kicker={`${albums.length} releases`} />
              {albums.length ? (
                <div className="card-grid">
                  {albums.map((a) => <AlbumCard key={a.id} album={a} player={player} onOpen={openAlbum} />)}
                </div>
              ) : <EmptyState icon={Disc3} title="No albums yet" />}
            </section>
          )}
        </>
      )}
    </div>
  )
}

function CollectionHero({ seed, poster, kicker, title, subtitle, songs, player, icon: Icon }) {
  return (
    <section className="collection-hero">
      <div className="collection-bg" aria-hidden="true">
        <Artwork seed={seed} src={poster} className="collection-bg-art" />
      </div>
      {Icon ? (
        <div className="collection-icon"><Icon /></div>
      ) : (
        <Artwork seed={seed} src={poster} className="collection-art" />
      )}
      <div className="collection-text">
        <span className="kicker">{kicker}</span>
        <h1>{title}</h1>
        <p>{subtitle}</p>
        <div className="hero-actions">
          <button className="btn btn-primary btn-lg" disabled={!songs.length} onClick={() => player.playSong(songs[0], songs, true)}>
            <Play /> Play
          </button>
          <button className="btn btn-ghost btn-lg" disabled={!songs.length} onClick={() => player.shufflePlay(songs)}>
            <Shuffle /> Shuffle
          </button>
        </div>
      </div>
    </section>
  )
}

export function LikedSongs({ songs, player, user, navigate }) {
  const liked = songs.filter((s) => player.isLiked(s.id))
  return (
    <div className="page-content">
      <CollectionHero icon={Heart} seed="liked" kicker="Playlist" title="Liked songs" subtitle={`${liked.length} tracks you love`} songs={liked} player={player} />
      {!user ? <GuestGate navigate={navigate} /> : liked.length ? <SongList songs={liked} player={player} /> : (
        <EmptyState icon={Heart} title="Songs you like will appear here" text="Save tracks by tapping the heart icon." action="Find music" onAction={() => navigate('explore')} />
      )}
    </div>
  )
}

export function Recent({ songs, player, recent, clearRecent, user, navigate }) {
  const list = recent.map((id) => songs.find((s) => s.id === id)).filter(Boolean)
  return (
    <div className="page-content">
      <CollectionHero icon={Clock3} seed="recent" kicker="History" title="Recently played" subtitle={`${list.length} tracks`} songs={list} player={player} />
      {!user ? <GuestGate navigate={navigate} /> : list.length ? (
        <>
          <div className="row-end"><button className="btn btn-ghost btn-sm" onClick={clearRecent}><Trash2 /> Clear history</button></div>
          <SongList songs={list} player={player} />
        </>
      ) : (
        <EmptyState icon={Clock3} title="No listening history yet" text="Tracks you play will show up here." />
      )}
    </div>
  )
}

export function Queue({ player }) {
  const { activeSong, upNext, playlist, clearQueue, removeFromQueue } = player
  const idx = playlist.findIndex((s) => s.id === activeSong?.id)
  const later = idx >= 0 ? playlist.slice(idx + 1) : []
  return (
    <div className="page-content">
      <PageHeading kicker="Playback" title={<>Up <em>next</em></>} text="What is playing now and what comes next." />
      {!activeSong ? (
        <EmptyState icon={ListMusic} title="Your queue is empty" text="Play a track or add songs to your queue." />
      ) : (
        <>
          <section>
            <SectionHeader title="Now playing" />
            <SongList songs={[activeSong]} player={player} context={playlist} />
          </section>
          <section>
            <SectionHeader title="Next in queue" kicker={`${upNext.length} added by you`} action={upNext.length ? 'Clear' : undefined} onAction={clearQueue} />
            {upNext.length ? (
              <div className="queue-list">
                {upNext.map((song, i) => (
                  <div key={`${song.id}-${i}`} className="queue-item">
                    <Artwork seed={song.id} src={song.poster} className="row-art" />
                    <div className="song-info"><strong>{song.title}</strong><span>{song.artist}</span></div>
                    <button className="icon-btn" onClick={() => removeFromQueue(i)} aria-label={`Remove ${song.title} from queue`}><Trash2 /></button>
                  </div>
                ))}
              </div>
            ) : <p className="muted">Use the <ListMusic className="inline-icon" /> button on any track to add it here.</p>}
          </section>
          {later.length > 0 && (
            <section>
              <SectionHeader title="Next up" kicker={player.shuffle ? 'Shuffle on' : 'From current list'} />
              <SongList songs={later} player={player} context={playlist} />
            </section>
          )}
        </>
      )}
    </div>
  )
}

export function AlbumDetail({ album, player, onBack }) {
  const songs = album.musics || []
  return (
    <div className="page-content">
      <button className="back-link" onClick={onBack}><ChevronLeft /> Back</button>
      <CollectionHero seed={album.id} poster={album.poster || songs[0]?.poster} kicker="Album" title={album.title} subtitle={`${album.artist} · ${songs.length} tracks`} songs={songs} player={player} />
      {songs.length ? <SongList songs={songs} player={player} /> : (
        <EmptyState icon={Disc3} title="This album has no tracks yet" />
      )}
    </div>
  )
}
