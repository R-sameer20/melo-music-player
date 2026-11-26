import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import HomePage from './HomePage'
import { createInitialData, type MeloData, type Song } from '../types'

function createSong(id: string, title: string, thumbnail = 'https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg'): Song {
  return {
    id,
    videoId: id.padEnd(11, '0').slice(0, 11),
    title,
    artist: `Artist ${title}`,
    thumbnail,
    addedAt: Number(id.replace(/\D/g, '')) || 1,
  }
}

function renderHome(data: MeloData) {
  return renderToStaticMarkup(
    <HomePage
      data={data}
      onPlay={vi.fn()}
      onNavigate={vi.fn()}
      onPlaylist={vi.fn()}
      onCreatePlaylist={vi.fn()}
    />,
  )
}

describe('HomePage', () => {
  it('shows a compact recent-played preview and existing playlists without dashboard sections', () => {
    const data = createInitialData()
    data.songs = Array.from({ length: 6 }, (_, index) => createSong(`song-${index + 1}`, `Track ${index + 1}`))
    data.recentlyPlayed = ['song-4', 'song-2', 'song-3', 'song-5', 'song-1']
    data.playlists = Array.from({ length: 5 }, (_, index) => ({
      id: `playlist-${index + 1}`,
      name: `Playlist ${index + 1}`,
      emoji: '🎧',
      color: '#b7f36b',
      songIds: [`song-${index + 1}`],
    }))
    const originalSongOrder = data.songs.map((song) => song.id)

    const markup = renderHome(data)
    const recentSection = markup.slice(markup.indexOf('id="recently-played-heading"'), markup.indexOf('id="home-playlists-heading"'))

    expect(markup).toContain('<h1>Your music</h1>')
    expect(markup).not.toContain('Recently added')
    expect(markup).not.toContain('home-quick-access')
    expect(markup).not.toContain('Open Favorites')
    expect(markup).not.toContain('Open Listen Later')
    expect(recentSection.indexOf('Play Track 4 by Artist Track 4')).toBeLessThan(recentSection.indexOf('Play Track 2 by Artist Track 2'))
    expect(recentSection).toContain('Play Track 5 by Artist Track 5')
    expect(recentSection).not.toContain('Play Track 1 by Artist Track 1')
    expect(recentSection.match(/class="home-song-card/g)).toHaveLength(4)
    expect(markup.match(/class="playlist-card"/g)).toHaveLength(4)
    expect(markup).toContain('Playlist 1')
    expect(markup).toContain('See all')
    expect(markup).toContain('alt="Artwork for Track 4"')
    expect(markup).toContain('loading="lazy"')
    expect(data.songs.map((song) => song.id)).toEqual(originalSongOrder)
  })

  it('keeps empty states small and offers playlist creation only when needed', () => {
    const data = createInitialData()
    data.playlists = []

    const markup = renderHome(data)

    expect(markup).toContain('Songs you play will appear here.')
    expect(markup).toContain('No playlists yet.')
    expect(markup).toContain('Create a playlist')
    expect(markup).not.toContain('Recently added')
    expect(markup).not.toContain('home-section-link')
  })

  it('renders a local artwork fallback when a thumbnail is missing', () => {
    const data = createInitialData()
    data.songs = [createSong('fallback', 'Missing artwork', '')]
    data.recentlyPlayed = ['fallback']

    expect(renderHome(data)).toContain('home-song-artwork-fallback')
  })
})
