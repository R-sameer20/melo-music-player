import { afterEach, describe, expect, it, vi } from 'vitest'
import { searchYouTube } from './youtubeSearch'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('YouTube search client service', () => {
  it('fetches official search results from the same-origin server endpoint', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      results: [{
        videoId: 'abcdefghijk',
        title: 'Saiyaara',
        channelTitle: 'Artist',
        thumbnail: 'https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg',
      }],
    }), { status: 200 }))
    vi.stubGlobal('fetch', fetch)

    await expect(searchYouTube('Saiyaara')).resolves.toHaveLength(1)
    expect(fetch).toHaveBeenCalledWith('/api/youtube-search?q=Saiyaara', expect.objectContaining({ signal: undefined }))
  })

  it('rejects short queries without sending requests', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)

    await expect(searchYouTube(' ')).rejects.toThrow('Enter at least 2 characters')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('returns a useful empty result set and caches repeated queries', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ results: [] }), { status: 200 }))
    vi.stubGlobal('fetch', fetch)

    await expect(searchYouTube('no matches query 5742')).resolves.toEqual([])
    await expect(searchYouTube('  NO   MATCHES QUERY 5742 ')).resolves.toEqual([])
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('reports server-provided errors and network failures without technical details', async () => {
    const failedResponse = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      error: { code: 'quota_exceeded', message: 'YouTube search has reached its daily API limit.' },
    }), { status: 429 }))
    vi.stubGlobal('fetch', failedResponse)
    await expect(searchYouTube('quota test 235')).rejects.toThrow('quota has been exceeded')

    const networkFailure = vi.fn().mockRejectedValue(new TypeError('fetch failed'))
    vi.stubGlobal('fetch', networkFailure)
    await expect(searchYouTube('network test 235')).rejects.toThrow('MELO search backend could not be reached')
  })

  it('reports an offline browser separately from an unreachable backend', async () => {
    vi.stubGlobal('navigator', { onLine: false })
    const fetch = vi.fn().mockRejectedValue(new TypeError('fetch failed'))
    vi.stubGlobal('fetch', fetch)
    await expect(searchYouTube('offline search test')).rejects.toThrow('You are offline')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('distinguishes missing and invalid server credentials', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      error: { code: 'not_configured', message: 'server detail' },
    }), { status: 503 }))
    vi.stubGlobal('fetch', fetch)
    await expect(searchYouTube('missing key test')).rejects.toThrow('Set YOUTUBE_API_KEY')

    fetch.mockResolvedValue(new Response(JSON.stringify({
      error: { code: 'invalid_api_key', message: 'server detail' },
    }), { status: 503 }))
    await expect(searchYouTube('invalid key test')).rejects.toThrow('API key is invalid or restricted')
  })

  it('identifies an unavailable API route rather than reporting an internet outage', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<!doctype html>', { status: 200 })))
    await expect(searchYouTube('missing route test')).rejects.toThrow('backend returned an unexpected response')
  })

  it('filters malformed result entries', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      results: [{ videoId: 'invalid', title: 'bad result' }],
    }), { status: 200 })))
    await expect(searchYouTube('malformed result 235')).resolves.toEqual([])
  })
})
