import { describe, expect, it } from 'vitest'
import { deleteSongFromLibrary, ensureYouTubeSearchSong, toggleSongCollection } from './library'
import { togglePlaylistSong } from './playlists'
import { createInitialData, type Song, type YouTubeSearchResult } from '../types'

const song: Song = {
  id: 'song-1',
  videoId: 'abcdefghijk',
  title: 'Test song',
  artist: 'Test artist',
  thumbnail: 'https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg',
  addedAt: 1,
}
const searchResult: YouTubeSearchResult = {
  videoId: 'lmnopqrstuv',
  title: 'Search result',
  channelTitle: 'Search artist',
  thumbnail: 'https://i.ytimg.com/vi/lmnopqrstuv/hqdefault.jpg',
}

describe('library operations', () => {
  it('saves search results in the existing library and collection/playlist flows', () => {
    const data = createInitialData()
    const first = ensureYouTubeSearchSong(data, searchResult, 'search-song', 123)
    const duplicate = ensureYouTubeSearchSong(first.data, searchResult, 'different-id', 456)
    const favorite = toggleSongCollection(first.data, 'favorites', first.song.id)
    const later = toggleSongCollection(favorite, 'listenLater', first.song.id)
    const playlist = togglePlaylistSong(later.playlists[0], first.song.id)

    expect(first.added).toBe(true)
    expect(first.song).toEqual({
      id: 'search-song',
      videoId: searchResult.videoId,
      title: searchResult.title,
      artist: searchResult.channelTitle,
      thumbnail: searchResult.thumbnail,
      addedAt: 123,
    })
    expect(duplicate.added).toBe(false)
    expect(duplicate.song.id).toBe('search-song')
    expect(duplicate.data.songs).toHaveLength(1)
    expect(later.favorites).toContain(first.song.id)
    expect(later.listenLater).toContain(first.song.id)
    expect(playlist.songIds).toContain(first.song.id)
  })

  it('toggles collections without adding duplicate entries', () => {
    const data = { ...createInitialData(), songs: [song] }
    const added = toggleSongCollection(data, 'favorites', song.id)
    expect(added.favorites).toEqual([song.id])
    expect(toggleSongCollection(added, 'favorites', song.id).favorites).toEqual([])
  })

  it('removes a deleted song from all references', () => {
    const data = {
      ...createInitialData(),
      songs: [song],
      playlists: createInitialData().playlists.map((playlist, index) =>
        index === 0 ? { ...playlist, songIds: [song.id] } : playlist),
      favorites: [song.id],
      listenLater: [song.id],
      recentlyPlayed: [song.id],
      queue: [song.id],
      currentSongId: song.id,
    }

    const result = deleteSongFromLibrary(data, song.id)
    expect(result.songs).toEqual([])
    expect(result.playlists[0].songIds).toEqual([])
    expect(result.favorites).toEqual([])
    expect(result.listenLater).toEqual([])
    expect(result.recentlyPlayed).toEqual([])
    expect(result.queue).toEqual([])
    expect(result.currentSongId).toBeNull()
  })
})
