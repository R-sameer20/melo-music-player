import { ChevronRight, Disc3, Heart, Library, ListMusic, type LucideIcon } from 'lucide-react'
import type { Section } from '../../types'

type QuickAccessItem = {
  label: string
  section: Section
  count: number
  countNoun: 'song' | 'playlist'
  icon: LucideIcon
  accent: 'pink' | 'blue' | 'lavender' | 'orange'
}

export default function HomeQuickAccess({
  songsCount,
  playlistsCount,
  favoritesCount,
  listenLaterCount,
  onNavigate,
}: {
  songsCount: number
  playlistsCount: number
  favoritesCount: number
  listenLaterCount: number
  onNavigate: (section: Section) => void
}) {
  const items: QuickAccessItem[] = [
    { label: 'Favorites', section: 'Favorites', count: favoritesCount, countNoun: 'song', icon: Heart, accent: 'pink' },
    { label: 'Listen Later', section: 'Listen Later', count: listenLaterCount, countNoun: 'song', icon: Disc3, accent: 'blue' },
    { label: 'Your Library', section: 'Your Library', count: songsCount, countNoun: 'song', icon: Library, accent: 'lavender' },
    { label: 'Playlists', section: 'My Playlists', count: playlistsCount, countNoun: 'playlist', icon: ListMusic, accent: 'orange' },
  ]

  return (
    <nav className="home-quick-access" aria-label="Quick access">
      {items.map(({ label, section, count, countNoun, icon: Icon, accent }) => {
        const countLabel = `${count} ${countNoun}${count === 1 ? '' : 's'}`
        return (
          <button
            key={section}
            type="button"
            className="home-shortcut"
            aria-label={`Open ${label}, ${countLabel}`}
            onClick={() => onNavigate(section)}
          >
            <span className={`home-shortcut-icon home-shortcut-icon--${accent}`}>
              <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <span className="home-shortcut-copy">
              <span>{label}</span>
              <small>{countLabel}</small>
            </span>
            <ChevronRight className="home-shortcut-arrow" size={16} aria-hidden="true" />
          </button>
        )
      })}
    </nav>
  )
}
