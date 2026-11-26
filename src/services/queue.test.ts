import { describe, expect, it } from 'vitest'
import { getNextSongId } from './queue'

const base = {
  queue: ['a', 'b', 'c'],
  songIds: ['a', 'b', 'c'],
  shuffle: false,
  repeat: 'off' as const,
}

describe('queue transitions', () => {
  it('advances and stops at either boundary when repeat is off', () => {
    expect(getNextSongId({ ...base, currentSongId: 'a', direction: 1 })).toBe('b')
    expect(getNextSongId({ ...base, currentSongId: 'a', direction: -1 })).toBeNull()
    expect(getNextSongId({ ...base, currentSongId: 'c', direction: 1 })).toBeNull()
  })

  it('wraps at boundaries when repeat-all is enabled', () => {
    expect(getNextSongId({ ...base, currentSongId: 'c', direction: 1, repeat: 'all' })).toBe('a')
    expect(getNextSongId({ ...base, currentSongId: 'a', direction: -1, repeat: 'all' })).toBe('c')
  })

  it('ignores deleted and duplicate queue IDs and falls back to the library', () => {
    expect(getNextSongId({
      ...base,
      queue: ['gone', 'b', 'b'],
      currentSongId: 'gone',
      direction: 1,
    })).toBe('b')
    expect(getNextSongId({ ...base, queue: [], currentSongId: 'c', direction: 1 })).toBeNull()
  })
})
