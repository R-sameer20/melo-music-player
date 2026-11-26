import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import HomePage from './HomePage'
import { createInitialData, type MeloData, type Song } from '../types'

function createSong(id: string, title: string, addedAt: number, thumbnail = 'https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg'): Song {
  return {
    id,
    videoId: id.padEnd(11, '0').slice(0, 11),
    title,
    artist: `Artist ${title}`,
    thumbnail,
    addedAt,
  }
}

function renderHome(data: MeloData) {
  return renderToStaticMarkup(
    <HomePage
      data={data}
      onAdd={vi.fn()}
      onPlay={vi.fn()}
      onNavigate={vi.fn()}
      onPlaylist={vi.fn()}
      onCreatePlaylist={vi.fn()}
    />,
  )
}

describe('HomePage', () => {
  it('uses real history, added dates, collection counts, and playlist content', () => {
    const data = createInitialData()
    data.songs = [
      createSong('played', 'Played track', 100),
      createSong('older', 'Older addition', 200),
      createSong('newest', 'Newest addition', 300),
    ]
    data.recentlyPlayed = ['played']
    data.favorites = ['played']
    data.listenLater = ['older']
    data.playlists = [{
      id: 'evening',
      name: 'Evening listening',
      emoji: '🎧',
      color: '#b7f36b',
      songIds: ['played', 'older'],
    }]
    const originalSongOrder = data.songs.map((song) => song.id)

    const markup = renderHome(data)
    const addedSection = markup.slice(markup.indexOf('id="recently-added-heading"'))

    expect(markup).toContain('Your music, in one place.')
    expect(markup).toContain('aria-label="Open Favorites, 1 song"')
    expect(markup).toContain('aria-label="Open Listen Later, 1 song"')
    expect(markup).toContain('aria-label="Open Your Library, 3 songs"')
    expect(markup).toContain('aria-label="Open Playlists, 1 playlist"')
    expect(markup.indexOf('Play Played track by Artist Played track')).toBeLessThan(markup.indexOf('id="recently-added-heading"'))
    expect(addedSection.indexOf('Play Newest addition by Artist Newest addition')).toBeLessThan(addedSection.indexOf('Play Older addition by Artist Older addition'))
    expect(markup).toContain('alt="Artwork for Played track"')
    expect(markup).toContain('loading="lazy"')
    expect(markup).toContain('Evening listening')
    expect(markup).not.toContain('Create a playlist</b>')
    expect(data.songs.map((song) => song.id)).toEqual(originalSongOrder)
  })

  it('offers useful actions when history, library, and playlists are empty', () => {
    const data = createInitialData()
    data.playlists = []

    const markup = renderHome(data)

    expect(markup).toContain('Your listening history starts here')
    expect(markup).toContain('Your library is ready for its first song')
    expect(markup).toContain('Your playlists start here')
    expect(markup).toContain('Explore Search')
    expect(markup).toContain('Create playlist')
  })

  it('renders a local artwork fallback when a thumbnail is missing', () => {
    const data = createInitialData()
    data.songs = [createSong('fallback', 'Missing artwork', 1, '')]
    data.recentlyPlayed = ['fallback']

    expect(renderHome(data)).toContain('home-song-artwork-fallback')
  })
})
