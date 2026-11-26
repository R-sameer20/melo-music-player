import { ChevronRight, Plus } from 'lucide-react'
import type { MeloData, Section, Song } from '../types'
import HomeSongCard from '../components/home/HomeSongCard'
import PlaylistGrid from '../components/PlaylistGrid'

function HomeSectionHeading({
  id,
  title,
  actionLabel,
  onAction,
}: {
  id: string
  title: string
  actionLabel?: string
  onAction?: () => void
}) {
  return (
    <div className="home-section-heading">
      <h2 id={id}>{title}</h2>
      {actionLabel && onAction && (
        <button className="home-section-link" type="button" onClick={onAction}>
          {actionLabel}
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

export default function HomePage({
  data,
  onPlay,
  onNavigate,
  onPlaylist,
  onCreatePlaylist,
}: {
  data: MeloData
  onPlay: (song: Song, queue?: Song[]) => void
  onNavigate: (section: Section) => void
  onPlaylist: (id: string) => void
  onCreatePlaylist: () => void
}) {
  const songsById = new Map(data.songs.map((song) => [song.id, song]))
  const recentlyPlayed = [...new Set(data.recentlyPlayed)]
    .map((id) => songsById.get(id))
    .filter((song): song is Song => Boolean(song))

  return (
    <div className="home-page">
      <header className="home-intro">
        <h1>Your music</h1>
      </header>

      <section className="home-section" aria-labelledby="recently-played-heading">
        <HomeSectionHeading
          id="recently-played-heading"
          title="Recently played"
        />
        {recentlyPlayed.length ? (
          <div className="home-artwork-grid">
            {recentlyPlayed.slice(0, 4).map((song) => (
              <HomeSongCard key={song.id} song={song} onPlay={(selected) => onPlay(selected, recentlyPlayed)} />
            ))}
          </div>
        ) : (
          <p className="home-empty-message">Songs you play will appear here.</p>
        )}
      </section>

      <section className="home-section" aria-labelledby="home-playlists-heading">
        <HomeSectionHeading
          id="home-playlists-heading"
          title="Your playlists"
          actionLabel={data.playlists.length ? 'See all' : undefined}
          onAction={() => onNavigate('My Playlists')}
        />
        {data.playlists.length ? (
          <div className="home-playlists-grid">
            <PlaylistGrid
              playlists={data.playlists.slice(0, 4)}
              songs={data.songs}
              onSelect={onPlaylist}
              onCreate={onCreatePlaylist}
              showCreate={false}
              indicator="open"
            />
          </div>
        ) : (
          <div className="home-empty-playlists">
            <p>No playlists yet.</p>
            <button type="button" onClick={onCreatePlaylist}>
              <Plus size={15} aria-hidden="true" />
              Create a playlist
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
