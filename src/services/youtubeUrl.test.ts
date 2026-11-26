import { describe, expect, it } from 'vitest'
import { parseYouTubeUrl } from './youtubeUrl'

describe('parseYouTubeUrl', () => {
  it.each([
    'https://www.youtube.com/watch?v=abcdefghijk',
    'https://youtu.be/abcdefghijk?t=42',
    'https://music.youtube.com/watch?v=abcdefghijk',
    'https://youtube.com/shorts/abcdefghijk',
    'https://youtube.com/embed/abcdefghijk',
  ])('accepts supported YouTube URL %s', (url) => {
    expect(parseYouTubeUrl(url)).toBe('abcdefghijk')
  })

  it.each([
    'https://youtube.com.example.org/watch?v=abcdefghijk',
    'https://youtu.be/invalid',
    'file://youtube.com/watch?v=abcdefghijk',
  ])('rejects invalid URL %s', (url) => {
    expect(() => parseYouTubeUrl(url)).toThrow()
  })
})
