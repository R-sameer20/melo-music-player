import {
  Disc3, Heart, Home, Library, ListMusic, Music2, Plus, Search, Settings, Sparkles,
  type LucideIcon,
} from 'lucide-react'
import type { Playlist, Section } from '../types'

type Destination = {
  label: string
  section: Section
  icon: LucideIcon
}

const primaryDestinations: Destination[] = [
  { label: 'Home', section: 'Home', icon: Home },
  { label: 'Search', section: 'Search', icon: Search },
  { label: 'Your Library', section: 'Your Library', icon: Library },
  { label: 'Playlists', section: 'My Playlists', icon: ListMusic },
]

const collectionDestinations: Destination[] = [
  { label: 'Favorites', section: 'Favorites', icon: Heart },
  { label: 'Listen Later', section: 'Listen Later', icon: Disc3 },
]

type AppNavigationProps = {
  section: Section
  activePlaylistId: string | null
  playlists: Playlist[]
  favoritesCount: number
  listenLaterCount: number
  sidebarOpen: boolean
  onNavigate: (section: Section) => void
  onOpenPlaylist: (playlistId: string) => void
  onCreatePlaylist: () => void
}

function NavigationButton({
  destination,
  active,
  count,
  onClick,
}: {
  destination: Destination
  active: boolean
  count?: number
  onClick: () => void
}) {
  const Icon = destination.icon
  return (
    <button
      type="button"
      className={`nav-item${active ? ' active' : ''}`}
      aria-label={destination.label}
      aria-current={active ? 'page' : undefined}
      title={destination.label}
      onClick={onClick}
    >
      <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
      <span>{destination.label}</span>
      {count !== undefined && count > 0 && <span className="nav-count">{count}</span>}
    </button>
  )
}

function isLibraryDestination(section: Section) {
  return section === 'Your Library' || section === 'Favorites' || section === 'Listen Later'
}

export default function AppNavigation({
  section,
  activePlaylistId,
  playlists,
  favoritesCount,
  listenLaterCount,
  sidebarOpen,
  onNavigate,
  onOpenPlaylist,
  onCreatePlaylist,
}: AppNavigationProps) {
  return (
    <>
      <aside id="main-navigation" className={`sidebar${sidebarOpen ? ' sidebar-open' : ''}`}>
        <button className="brand" type="button" onClick={() => onNavigate('Home')} aria-label="MELO home">
          <span className="brand-mark"><Music2 size={20} fill="currentColor" /></span>
          <span className="brand-copy">
            <span className="brand-name">melo<span className="brand-dot">.</span></span>
            <span className="brand-caption">YOUR MUSIC SPACE</span>
          </span>
        </button>
        <div className="sidebar-scroll">
          <div className="sidebar-group">
            <div className="nav-label">YOUR SPACE</div>
            <nav className="primary-nav" aria-label="Primary navigation">
              {primaryDestinations.map((destination) => (
                <NavigationButton
                  key={destination.section}
                  destination={destination}
                  active={section === destination.section && (destination.section !== 'My Playlists' || !activePlaylistId)}
                  onClick={() => onNavigate(destination.section)}
                />
              ))}
            </nav>
          </div>
          <div className="sidebar-group">
            <div className="nav-label">COLLECTIONS</div>
            <nav className="collection-nav" aria-label="Collections">
              {collectionDestinations.map((destination) => (
                <NavigationButton
                  key={destination.section}
                  destination={destination}
                  active={section === destination.section}
                  count={destination.section === 'Favorites' ? favoritesCount : listenLaterCount}
                  onClick={() => onNavigate(destination.section)}
                />
              ))}
            </nav>
          </div>
          <div className="sidebar-group">
            <div className="playlist-heading">
              <span className="nav-label">YOUR PLAYLISTS</span>
              <button type="button" aria-label="Create playlist" title="Create playlist" onClick={onCreatePlaylist}>
                <Plus size={17} aria-hidden="true" />
              </button>
            </div>
            <nav className="playlist-nav" aria-label="Your playlists">
              {playlists.map((playlist) => {
                const active = activePlaylistId === playlist.id
                return (
                  <button
                    key={playlist.id}
                    type="button"
                    className={`nav-item playlist-link${active ? ' active' : ''}`}
                    aria-current={active ? 'page' : undefined}
                    title={playlist.name}
                    onClick={() => onOpenPlaylist(playlist.id)}
                  >
                    <ListMusic size={17} strokeWidth={1.8} aria-hidden="true" />
                    <span>{playlist.name}</span>
                  </button>
                )
              })}
            </nav>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <Sparkles size={16} aria-hidden="true" />
            <span>Your library stays yours.<br /><b>Saved privately on this device.</b></span>
          </div>
          <nav aria-label="Settings">
            <NavigationButton
              destination={{ label: 'Settings', section: 'Settings', icon: Settings }}
              active={section === 'Settings'}
              onClick={() => onNavigate('Settings')}
            />
          </nav>
        </div>
      </aside>
      <nav className="mobile-bottom-nav" aria-label="Primary navigation">
        {primaryDestinations.map((destination) => (
          <NavigationButton
            key={destination.section}
            destination={destination}
            active={destination.section === 'Your Library'
              ? isLibraryDestination(section)
              : destination.section === 'My Playlists'
                ? section === 'My Playlists'
                : section === destination.section}
            onClick={() => onNavigate(destination.section)}
          />
        ))}
      </nav>
    </>
  )
}
