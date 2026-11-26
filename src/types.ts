export type Song = {
  id: string
  videoId: string
  title: string
  artist: string
  thumbnail: string
  addedAt: number
  lastPlayedAt?: number
}

export type YouTubeSearchResult = {
  videoId: string
  title: string
  channelTitle: string
  thumbnail: string
  publishedAt?: string
}

export type Playlist = {
  id: string
  name: string
  emoji: string
  color: string
  songIds: string[]
  description?: string
  system?: boolean
}

export type MeloData = {
  version: 2
  songs: Song[]
  playlists: Playlist[]
  favorites: string[]
  listenLater: string[]
  recentlyPlayed: string[]
  queue: string[]
  currentSongId: string | null
  playbackPreferences: { shuffle: boolean; repeat: 'off' | 'all' | 'one'; volume: number }
  settings: { wakeLock: boolean }
}

export type Section = 'Home' | 'Search' | 'Your Library' | 'My Playlists' | 'Favorites' | 'Listen Later' | 'Settings'

export const DEFAULT_PLAYLISTS: Playlist[] = [
  { id: 'gym', name: 'Gym', emoji: '🏋️', color: '#b7f36b', songIds: [], system: true },
  { id: 'running', name: 'Running', emoji: '🏃', color: '#ff9c6e', songIds: [], system: true },
  { id: 'travel', name: 'Travel', emoji: '✈️', color: '#7d9cff', songIds: [], system: true },
  { id: 'study', name: 'Study', emoji: '📚', color: '#c994ff', songIds: [], system: true },
]

export function createInitialData(): MeloData {
  return {
    version: 2,
    songs: [],
    playlists: DEFAULT_PLAYLISTS.map((playlist) => ({ ...playlist, songIds: [] })),
    favorites: [],
    listenLater: [],
    recentlyPlayed: [],
    queue: [],
    currentSongId: null,
    playbackPreferences: { shuffle: false, repeat: 'off', volume: 70 },
    settings: { wakeLock: false },
  }
}
