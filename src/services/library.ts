import type { MeloData, Song, YouTubeSearchResult } from '../types'

export type SongCollection = 'favorites' | 'listenLater'

export function ensureYouTubeSearchSong(data: MeloData, result: YouTubeSearchResult, id: string, addedAt: number): {
  data: MeloData
  song: Song
  added: boolean
} {
  const existing = data.songs.find((song) => song.videoId === result.videoId)
  if (existing) return { data, song: existing, added: false }
  const song: Song = {
    id,
    videoId: result.videoId,
    title: result.title,
    artist: result.channelTitle,
    thumbnail: result.thumbnail,
    addedAt,
  }
  return { data: addSongToLibrary(data, song), song, added: true }
}

export function addSongToLibrary(data: MeloData, song: Song): MeloData {
  if (data.songs.some((item) => item.id === song.id || item.videoId === song.videoId)) {
    throw new Error('This video is already in your library.')
  }
  return { ...data, songs: [song, ...data.songs] }
}

export function updateSongInLibrary(data: MeloData, songId: string, updates: Pick<Song, 'title' | 'artist' | 'thumbnail'>): MeloData {
  if (!data.songs.some((song) => song.id === songId)) throw new Error('This song is no longer in your library.')
  return {
    ...data,
    songs: data.songs.map((song) => song.id === songId ? { ...song, ...updates } : song),
  }
}

export function deleteSongFromLibrary(data: MeloData, songId: string): MeloData {
  if (!data.songs.some((song) => song.id === songId)) return data
  return {
    ...data,
    songs: data.songs.filter((song) => song.id !== songId),
    playlists: data.playlists.map((playlist) => ({
      ...playlist,
      songIds: playlist.songIds.filter((id) => id !== songId),
    })),
    favorites: data.favorites.filter((id) => id !== songId),
    listenLater: data.listenLater.filter((id) => id !== songId),
    recentlyPlayed: data.recentlyPlayed.filter((id) => id !== songId),
    queue: data.queue.filter((id) => id !== songId),
    currentSongId: data.currentSongId === songId ? null : data.currentSongId,
  }
}

export function toggleSongCollection(data: MeloData, collection: SongCollection, songId: string): MeloData {
  if (!data.songs.some((song) => song.id === songId)) return data
  const entries = data[collection]
  return {
    ...data,
    [collection]: entries.includes(songId)
      ? entries.filter((id) => id !== songId)
      : [songId, ...entries],
  }
}
