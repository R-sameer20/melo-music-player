import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createInitialData, type Song } from '../types'
import { getLibraryStorageKey, loadLibrary, parseLibraryBackup, saveLibrary, validateData } from './storage'

const song: Song = {
  id: 'song-1',
  videoId: 'abcdefghijk',
  title: 'Test song',
  artist: 'Test artist',
  thumbnail: 'https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg',
  addedAt: 1,
}

const values = new Map<string, string>()
const memoryStorage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, value) },
}

describe('library storage', () => {
  beforeEach(() => {
    values.clear()
    vi.stubGlobal('localStorage', memoryStorage)
  })

  it('migrates valid version-one data and adds system playlist markers', () => {
    const legacy = { ...createInitialData(), version: 1 }
    delete (legacy as Partial<typeof legacy>).currentSongId
    values.set('melo.library.v1', JSON.stringify(legacy))

    const result = loadLibrary()
    expect(result.canSave).toBe(true)
    expect(result.data.version).toBe(2)
    expect(result.data.playlists.find((playlist) => playlist.id === 'gym')?.system).toBe(true)
  })

  it('preserves invalid stored content and blocks persistence until recovery', () => {
    const corrupt = '{"version":99,"songs":['
    values.set(getLibraryStorageKey(), corrupt)

    const result = loadLibrary()
    expect(result.canSave).toBe(false)
    expect(result.warning).toContain('preserved')
    expect(values.get(getLibraryStorageKey())).toBe(corrupt)
  })

  it('validates backup imports and rejects inconsistent references', () => {
    const valid = { ...createInitialData(), songs: [song] }
    expect(validateData(valid)).toBe(true)
    expect(parseLibraryBackup(JSON.stringify(valid)).songs).toEqual([song])
    expect(validateData({ ...valid, favorites: ['missing-song'] })).toBe(false)
    expect(validateData({ ...valid, songs: [{ ...song, thumbnail: 'http://example.com/image.jpg' }] })).toBe(false)
    expect(() => parseLibraryBackup('{bad json')).toThrow('valid JSON')
  })

  it('accepts an optional playlist description without changing the existing schema', () => {
    const data = createInitialData()
    const described = {
      ...data,
      playlists: data.playlists.map((playlist, index) => index === 0
        ? { ...playlist, description: 'A short playlist note.' }
        : playlist),
    }

    expect(validateData(described)).toBe(true)
    expect(validateData({
      ...data,
      playlists: data.playlists.map((playlist, index) => index === 0
        ? { ...playlist, description: 'x'.repeat(501) }
        : playlist),
    })).toBe(false)
  })

  it('refuses invalid data on save without overwriting existing storage', () => {
    const corrupt = 'keep this record'
    values.set(getLibraryStorageKey(), corrupt)
    expect(() => saveLibrary({ ...createInitialData(), favorites: ['missing-song'] })).toThrow('invalid library data')
    expect(values.get(getLibraryStorageKey())).toBe(corrupt)
  })

  it('surfaces browser storage quota failures', () => {
    vi.stubGlobal('localStorage', {
      ...memoryStorage,
      setItem: () => { throw new Error('quota exceeded') },
    })
    expect(() => saveLibrary(createInitialData())).toThrow('could not save the library')
  })
})
