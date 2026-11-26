import { describe, expect, it } from 'vitest'
import { addSongToPlaylist, movePlaylistSong, togglePlaylistSong } from './playlists'
import type { Playlist } from '../types'

const playlist: Playlist = {
  id: 'playlist-1',
  name: 'Test playlist',
  emoji: '🎧',
  color: '#b7f36b',
  songIds: ['a', 'b', 'c'],
}

describe('playlist operations', () => {
  it('adds a song idempotently and keeps the existing order', () => {
    const added = addSongToPlaylist(playlist, 'd')
    expect(added.songIds).toEqual(['a', 'b', 'c', 'd'])
    expect(addSongToPlaylist(added, 'd')).toBe(added)
  })

  it('adds and removes a song without duplicating membership', () => {
    const added = togglePlaylistSong(playlist, 'd')
    expect(added.songIds).toEqual(['a', 'b', 'c', 'd'])
    expect(togglePlaylistSong(added, 'd').songIds).toEqual(playlist.songIds)
  })

  it('reorders songs and leaves boundary moves unchanged', () => {
    expect(movePlaylistSong(playlist, 'b', -1).songIds).toEqual(['b', 'a', 'c'])
    expect(movePlaylistSong(playlist, 'a', -1)).toBe(playlist)
    expect(movePlaylistSong(playlist, 'missing', 1)).toBe(playlist)
  })
})
