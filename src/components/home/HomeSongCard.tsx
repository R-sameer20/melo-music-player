import { useState } from 'react'
import { Music2, Play } from 'lucide-react'
import type { Song } from '../../types'

export default function HomeSongCard({
  song,
  layout = 'tile',
  onPlay,
}: {
  song: Song
  layout?: 'tile' | 'row'
  onPlay: (song: Song) => void
}) {
  const [artworkUnavailable, setArtworkUnavailable] = useState(false)
  const artist = song.artist.trim()
  const accessibleName = artist ? `Play ${song.title} by ${artist}` : `Play ${song.title}`

  return (
    <button
      type="button"
      className={`home-song-card home-song-card--${layout}`}
      aria-label={accessibleName}
      onClick={() => onPlay(song)}
    >
      <span className="home-song-artwork">
        {song.thumbnail && !artworkUnavailable ? (
          <img
            src={song.thumbnail}
            alt={`Artwork for ${song.title}`}
            width={240}
            height={240}
            loading="lazy"
            decoding="async"
            onError={() => setArtworkUnavailable(true)}
          />
        ) : (
          <span className="home-song-artwork-fallback" aria-hidden="true">
            <Music2 size={24} strokeWidth={1.6} />
          </span>
        )}
        <span className="home-song-play" aria-hidden="true">
          <Play size={16} fill="currentColor" />
        </span>
      </span>
      <span className="home-song-copy">
        <b>{song.title}</b>
        {artist && <span>{artist}</span>}
      </span>
    </button>
  )
}
