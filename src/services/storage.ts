import { createInitialData, type MeloData, type Playlist, type Song } from '../types'

const STORAGE_KEY = 'melo.library.v2'
const LEGACY_STORAGE_KEY = 'melo.library.v1'
const VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/

export type LibraryLoadResult = {
  data: MeloData
  canSave: boolean
  warning?: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isUniqueStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string') &&
    new Set(value).size === value.length
}

export function isValidArtworkUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2048) return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password
  } catch {
    return false
  }
}

function validSong(value: unknown): value is Song {
  if (!isRecord(value)) return false
  return typeof value.id === 'string' && value.id.length > 0 && value.id.length <= 200 &&
    typeof value.videoId === 'string' && VIDEO_ID_PATTERN.test(value.videoId) &&
    typeof value.title === 'string' && value.title.trim().length > 0 && value.title.length <= 500 &&
    typeof value.artist === 'string' && value.artist.trim().length > 0 && value.artist.length <= 500 &&
    isValidArtworkUrl(value.thumbnail) &&
    typeof value.addedAt === 'number' && Number.isFinite(value.addedAt) &&
    (value.lastPlayedAt === undefined || (typeof value.lastPlayedAt === 'number' && Number.isFinite(value.lastPlayedAt)))
}

function validPlaylist(value: unknown): value is Playlist {
  if (!isRecord(value)) return false
  return typeof value.id === 'string' && value.id.length > 0 && value.id.length <= 200 &&
    typeof value.name === 'string' && value.name.trim().length > 0 && value.name.length <= 100 &&
    typeof value.emoji === 'string' && value.emoji.length <= 16 &&
    typeof value.color === 'string' && /^#[a-fA-F0-9]{6}$/.test(value.color) &&
    (value.description === undefined || (typeof value.description === 'string' && value.description.length <= 500)) &&
    (value.system === undefined || typeof value.system === 'boolean') &&
    isUniqueStringArray(value.songIds)
}

export function validateData(value: unknown): value is MeloData {
  if (!isRecord(value) || value.version !== 2) return false
  if (!Array.isArray(value.songs) || !value.songs.every(validSong)) return false
  if (!Array.isArray(value.playlists) || !value.playlists.every(validPlaylist)) return false
  if (!isUniqueStringArray(value.favorites) || !isUniqueStringArray(value.listenLater) ||
      !isUniqueStringArray(value.recentlyPlayed) || !isUniqueStringArray(value.queue)) return false
  if (value.currentSongId !== null && typeof value.currentSongId !== 'string') return false
  if (!isRecord(value.playbackPreferences) ||
      typeof value.playbackPreferences.shuffle !== 'boolean' ||
      !['off', 'all', 'one'].includes(String(value.playbackPreferences.repeat)) ||
      typeof value.playbackPreferences.volume !== 'number' ||
      !Number.isFinite(value.playbackPreferences.volume) ||
      value.playbackPreferences.volume < 0 || value.playbackPreferences.volume > 100) return false
  if (!isRecord(value.settings) || typeof value.settings.wakeLock !== 'boolean') return false

  const songs = value.songs as Song[]
  const playlists = value.playlists as Playlist[]
  const songIds = new Set(songs.map((song) => song.id))
  const videoIds = new Set(songs.map((song) => song.videoId))
  const playlistIds = new Set(playlists.map((playlist) => playlist.id))
  if (songIds.size !== songs.length || videoIds.size !== songs.length || playlistIds.size !== playlists.length) return false

  const references = [...value.favorites, ...value.listenLater, ...value.recentlyPlayed, ...value.queue] as string[]
  if (references.some((id) => !songIds.has(id))) return false
  if (playlists.some((playlist) => playlist.songIds.some((id) => !songIds.has(id)))) return false
  if (value.currentSongId !== null && (!songIds.has(value.currentSongId) || !value.queue.includes(value.currentSongId))) return false
  return true
}

function migrateRecord(value: unknown): MeloData | null {
  if (!isRecord(value)) return null
  if (value.version === 2) return validateData(value) ? value : null
  if (value.version !== 1) return null

  const oldData = value
  const legacyDefaults = new Set(['gym', 'running', 'travel', 'study'])
  const migrated: unknown = {
    ...oldData,
    version: 2,
    currentSongId: null,
    playlists: Array.isArray(oldData.playlists)
      ? oldData.playlists.map((playlist) => isRecord(playlist) && legacyDefaults.has(String(playlist.id))
        ? { ...playlist, system: true }
        : playlist)
      : oldData.playlists,
  }
  return validateData(migrated) ? migrated : null
}

function parseStoredData(raw: string): MeloData | null {
  try {
    return migrateRecord(JSON.parse(raw) as unknown)
  } catch {
    return null
  }
}

export function loadLibrary(): LibraryLoadResult {
  let current: string | null
  let legacy: string | null
  try {
    current = localStorage.getItem(STORAGE_KEY)
    legacy = current === null ? localStorage.getItem(LEGACY_STORAGE_KEY) : null
  } catch {
    return {
      data: createInitialData(),
      canSave: false,
      warning: 'MELO cannot read browser storage. Your saved library was left untouched.',
    }
  }

  if (current !== null) {
    const data = parseStoredData(current)
    if (data) return { data, canSave: true }
    return {
      data: createInitialData(),
      canSave: false,
      warning: 'Saved library data is invalid or from an unsupported version. It has been preserved; import a valid backup or confirm a library reset in Settings.',
    }
  }

  if (legacy !== null) {
    const data = parseStoredData(legacy)
    if (data) return { data, canSave: true }
    return {
      data: createInitialData(),
      canSave: false,
      warning: 'A previous MELO library could not be migrated and has been preserved. Import a valid backup or confirm a library reset in Settings.',
    }
  }

  return { data: createInitialData(), canSave: true }
}

export function parseLibraryBackup(raw: string): MeloData {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw) as unknown
  } catch {
    throw new Error('The selected backup is not valid JSON.')
  }
  const migrated = migrateRecord(parsed)
  if (migrated) return migrated
  if (isRecord(parsed) && parsed.version !== 1 && parsed.version !== 2) {
    throw new Error('This backup uses an unsupported MELO schema version.')
  }
  throw new Error('This backup contains invalid or inconsistent library records.')
}

export function saveLibrary(data: MeloData) {
  if (!validateData(data)) throw new Error('MELO refused to save invalid library data.')
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    throw new Error('Your browser could not save the library. Check available storage space.')
  }
}

export function getLibraryStorageKey() {
  return STORAGE_KEY
}
