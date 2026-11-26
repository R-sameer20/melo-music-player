import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import type { Playlist, Section } from '../types'
import AppNavigation from './AppNavigation'

const playlists: Playlist[] = [
  { id: 'gym', name: 'Gym', emoji: '🏋️', color: '#b7f36b', songIds: [] },
]

function renderNavigation(section: Section, activePlaylistId: string | null = null) {
  return renderToStaticMarkup(
    <AppNavigation
      section={section}
      activePlaylistId={activePlaylistId}
      playlists={playlists}
      favoritesCount={2}
      listenLaterCount={1}
      sidebarOpen={false}
      onNavigate={vi.fn()}
      onOpenPlaylist={vi.fn()}
      onCreatePlaylist={vi.fn()}
    />,
  )
}

describe('AppNavigation', () => {
  it('exposes the four primary mobile destinations and marks the active route', () => {
    const markup = renderNavigation('Search')
    const mobileNavigation = markup.split('class="mobile-bottom-nav"')[1]

    expect(mobileNavigation.match(/class="nav-item/g)).toHaveLength(4)
    expect(mobileNavigation).toContain('aria-label="Your Library"')
    expect(mobileNavigation).toContain('aria-label="Playlists"')
    expect(mobileNavigation).toContain('aria-current="page"')
  })

  it('retains collections, playlist details, and Settings in the sidebar navigation', () => {
    const markup = renderNavigation('My Playlists', 'gym')

    expect(markup).toContain('aria-label="Collections"')
    expect(markup).toContain('aria-label="Favorites"')
    expect(markup).toContain('aria-label="Listen Later"')
    expect(markup).toContain('title="Gym"')
    expect(markup).toContain('aria-label="Settings"')
    expect(markup).toContain('aria-current="page"')
  })

  it('keeps Library active while viewing one of its collections on mobile', () => {
    const markup = renderNavigation('Favorites')
    const mobileNavigation = markup.split('class="mobile-bottom-nav"')[1]
    const libraryButton = mobileNavigation.match(/<button[^>]*aria-label="Your Library"[^>]*>/)?.[0]

    expect(libraryButton).toContain('aria-current="page"')
    expect(markup).toContain('aria-label="Favorites" aria-current="page"')
  })
})
