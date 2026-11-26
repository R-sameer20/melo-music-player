import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchYouTubeMetadata } from './youtubeMetadata'

describe('fetchYouTubeMetadata', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('returns validated metadata and a canonical YouTube thumbnail', async () => {
    vi.stubGlobal('window', globalThis)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      title: '  Test song ',
      author_name: ' Test artist ',
    }), { status: 200 })))

    await expect(fetchYouTubeMetadata('abcdefghijk')).resolves.toEqual({
      title: 'Test song',
      artist: 'Test artist',
      thumbnail: 'https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg',
    })
  })

  it('rejects malformed video IDs and incomplete metadata', async () => {
    await expect(fetchYouTubeMetadata('invalid')).rejects.toThrow('unexpected video details')
    vi.stubGlobal('window', globalThis)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      title: ' ',
      author_name: 'Test artist',
    }), { status: 200 })))
    await expect(fetchYouTubeMetadata('abcdefghijk')).rejects.toThrow('incomplete or invalid')
  })

  it('reports an unavailable oEmbed response', async () => {
    vi.stubGlobal('window', globalThis)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 404 })))
    await expect(fetchYouTubeMetadata('abcdefghijk')).rejects.toThrow('could not provide details')
  })

  it('aborts metadata requests that exceed the timeout', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('window', globalThis)
    vi.stubGlobal('fetch', vi.fn((_url: string, options: { signal: AbortSignal }) =>
      new Promise((_resolve, reject) => {
        options.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
      })))

    const request = fetchYouTubeMetadata('abcdefghijk')
    const rejection = expect(request).rejects.toThrow('Aborted')
    await vi.advanceTimersByTimeAsync(8000)
    await rejection
  })
})
