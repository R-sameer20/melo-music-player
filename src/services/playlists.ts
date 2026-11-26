import type { Playlist } from '../types'
import { createId } from '../utils/id'

const PLAYLIST_COLORS = ['#b7f36b', '#ff9c6e', '#7d9cff', '#c994ff', '#58d5c9']

export function createPlaylistRecord(name: string, existingCount: number, description = ''): Playlist {
  const trimmedDescription = description.trim()
  return {
    id: createId(),
    name,
    emoji: '🎧',
    color: PLAYLIST_COLORS[existingCount % PLAYLIST_COLORS.length],
    songIds: [],
    ...(trimmedDescription ? { description: trimmedDescription } : {}),
  }
}

export function addSongToPlaylist(playlist: Playlist, songId: string): Playlist {
  if (playlist.songIds.includes(songId)) return playlist
  return { ...playlist, songIds: [...playlist.songIds, songId] }
}

export function togglePlaylistSong(playlist: Playlist, songId: string): Playlist {
  return {
    ...playlist,
    songIds: playlist.songIds.includes(songId)
      ? playlist.songIds.filter((id) => id !== songId)
      : [...playlist.songIds, songId],
  }
}

export function movePlaylistSong(playlist: Playlist, songId: string, direction: -1 | 1): Playlist {
  const index = playlist.songIds.indexOf(songId)
  const target = index + direction
  if (index < 0 || target < 0 || target >= playlist.songIds.length) return playlist
  const songIds = [...playlist.songIds]
  ;[songIds[index], songIds[target]] = [songIds[target], songIds[index]]
  return { ...playlist, songIds }
}
