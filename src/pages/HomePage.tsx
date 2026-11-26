import { ChevronRight, Plus } from 'lucide-react'
import type { MeloData, Section, Song } from '../types'
import EmptyState from '../components/EmptyState'
import HomeQuickAccess from '../components/home/HomeQuickAccess'
import HomeSongCard from '../components/home/HomeSongCard'
import PlaylistGrid from '../components/PlaylistGrid'

function HomeSectionHeading({
  id,
  eyebrow,
  title,
  actionLabel,
  onAction,
  createAction = false,
}: {
  id: string
  eyebrow: string
  title: string
  actionLabel?: string
  onAction?: () => void
  createAction?: boolean
}) {
  return (
    <div className="home-section-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={id}>{title}</h2>
      </div>
      {actionLabel && onAction && (
        <button className="home-section-link" type="button" onClick={onAction}>
          {createAction && <Plus size={15} aria-hidden="true" />}
          {actionLabel}
          {!createAction && <ChevronRight size={15} aria-hidden="true" />}
        </button>
      )}
    </div>
  )
}

export default function HomePage({
  data,
  onAdd,
  onPlay,
  onNavigate,
  onPlaylist,
  onCreatePlaylist,
}: {
  data: MeloData
  onAdd: () => void
  onPlay: (song: Song, queue?: Song[]) => void
  onNavigate: (section: Section) => void
  onPlaylist: (id: string) => void
  onCreatePlaylist: () => void
}) {
  const songsById = new Map(data.songs.map((song) => [song.id, song]))
  const recentlyPlayed = [...new Set(data.recentlyPlayed)]
    .map((id) => songsById.get(id))
    .filter((song): song is Song => Boolean(song))
  const recentlyAdded = [...data.songs]
    .sort((first, second) => second.addedAt - first.addedAt)
    .slice(0, 5)

  return (
    <div className="home-page">
      <header className="home-intro">
        <div>
          <p className="eyebrow">YOUR PERSONAL MUSIC SPACE</p>
          <h1>Your music, in one place.</h1>
          <p className="home-intro-subtitle">A quieter home for everything you love listening to.</p>
        </div>
        <button className="button button-primary home-add-button" type="button" onClick={onAdd}>
          <Plus size={17} aria-hidden="true" />
          Add a song
        </button>
      </header>

      <HomeQuickAccess
        songsCount={data.songs.length}
        playlistsCount={data.playlists.length}
        favoritesCount={data.favorites.length}
        listenLaterCount={data.listenLater.length}
        onNavigate={onNavigate}
      />

      <section className="home-section" aria-labelledby="recently-played-heading">
        <HomeSectionHeading
          id="recently-played-heading"
          eyebrow="PICK UP WHERE YOU LEFT OFF"
          title="Recently played"
          actionLabel={recentlyPlayed.length ? 'Your library' : undefined}
          onAction={() => onNavigate('Your Library')}
        />
        {recentlyPlayed.length ? (
          <div className="home-artwork-grid">
            {recentlyPlayed.slice(0, 5).map((song) => (
              <HomeSongCard key={song.id} song={song} onPlay={(selected) => onPlay(selected, recentlyPlayed)} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="Your listening history starts here"
            description="Songs you play will appear here. Explore music or browse your library to get started."
            action={() => onNavigate('Search')}
            actionLabel="Explore Search"
          />
        )}
      </section>

      <section className="home-section" aria-labelledby="recently-added-heading">
        <HomeSectionHeading
          id="recently-added-heading"
          eyebrow="FRESH IN YOUR LIBRARY"
          title="Recently added"
          actionLabel="See all"
          onAction={() => onNavigate('Your Library')}
        />
        {recentlyAdded.length ? (
          <div className="home-recent-added-grid">
            {recentlyAdded.map((song) => (
              <HomeSongCard key={song.id} song={song} layout="row" onPlay={(selected) => onPlay(selected, recentlyAdded)} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="Your library is ready for its first song"
            description="Find a song and save it to start building your collection."
            action={() => onNavigate('Search')}
            actionLabel="Explore Search"
          />
        )}
      </section>

      <section className="home-section" aria-labelledby="home-playlists-heading">
        <HomeSectionHeading
          id="home-playlists-heading"
          eyebrow="MADE FOR YOUR MOMENTS"
          title="Your playlists"
          actionLabel={data.playlists.length ? 'Create playlist' : undefined}
          onAction={data.playlists.length ? onCreatePlaylist : undefined}
          createAction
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
          <EmptyState
            title="Your playlists start here"
            description="Create a playlist to bring songs together around a mood or moment."
            action={onCreatePlaylist}
            actionLabel="Create playlist"
          />
        )}
      </section>
    </div>
  )
}
