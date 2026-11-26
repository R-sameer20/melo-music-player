import { describe, expect, it, vi } from 'vitest'
import { handleYouTubeSearch } from './youtubeSearch'

function request(query: string, ip = crypto.randomUUID()) {
  return new Request(`https://melo.example/api/youtube-search?q=${encodeURIComponent(query)}`, {
    headers: { 'x-forwarded-for': ip },
  })
}

function youtubePayload(videoId = 'abcdefghijk') {
  return {
    items: [{
      id: { videoId },
      snippet: {
        title: 'Test song',
        channelTitle: 'Test artist',
        publishedAt: '2025-01-01T00:00:00Z',
        thumbnails: { high: { url: 'https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg' } },
      },
    }],
  }
}

describe('YouTube search server handler', () => {
  it('sends a quota-conscious official search request and returns sanitized metadata', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(youtubePayload()), { status: 200 }))
    const response = await handleYouTubeSearch(request('Saiyaara'), 'server-only-key', fetcher)
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.results).toEqual([{
      videoId: 'abcdefghijk',
      title: 'Test song',
      channelTitle: 'Test artist',
      thumbnail: 'https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg',
      publishedAt: '2025-01-01T00:00:00Z',
    }])
    const [url] = fetcher.mock.calls[0]
    const upstreamUrl = new URL(String(url))
    expect(upstreamUrl.pathname).toBe('/youtube/v3/search')
    expect(upstreamUrl.searchParams.get('q')).toBe('Saiyaara')
    expect(upstreamUrl.searchParams.get('part')).toBe('snippet')
    expect(upstreamUrl.searchParams.get('type')).toBe('video')
    expect(upstreamUrl.searchParams.get('maxResults')).toBe('10')
    expect(upstreamUrl.searchParams.get('videoEmbeddable')).toBe('true')
    expect(upstreamUrl.searchParams.get('videoSyndicated')).toBe('true')
    expect(upstreamUrl.searchParams.get('key')).toBe('server-only-key')
    expect(JSON.stringify(body)).not.toContain('server-only-key')
  })

  it('rejects invalid queries before making an upstream request', async () => {
    const fetcher = vi.fn<typeof fetch>()
    const response = await handleYouTubeSearch(request('a'), 'configured', fetcher)
    expect(response.status).toBe(400)
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('rejects unsupported request methods', async () => {
    const response = await handleYouTubeSearch(new Request('https://melo.example/api/youtube-search?q=test', { method: 'POST' }), 'configured')
    expect(response.status).toBe(405)
  })

  it('reports missing server credentials without exposing configuration details', async () => {
    const response = await handleYouTubeSearch(request('Saiyaara'), undefined, vi.fn<typeof fetch>())
    expect(response.status).toBe(503)
    expect(await response.json()).toMatchObject({ error: { code: 'not_configured' } })
  })

  it('maps YouTube quota failures to a useful message without forwarding upstream data', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({
      error: { errors: [{ reason: 'quotaExceeded' }], message: 'Sensitive upstream details' },
    }), { status: 403 }))
    const response = await handleYouTubeSearch(request('quota case'), 'configured', fetcher)
    const body = await response.json()

    expect(response.status).toBe(429)
    expect(body.error.message).toMatch(/daily API limit/i)
    expect(JSON.stringify(body)).not.toContain('Sensitive upstream details')
  })

  it('distinguishes invalid keys from a disabled YouTube Data API', async () => {
    const invalidKeyFetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({
      error: { errors: [{ reason: 'keyInvalid' }], message: 'API key not valid. Sensitive key details.' },
    }), { status: 403 }))
    const invalidKey = await handleYouTubeSearch(request('invalid key case'), 'configured', invalidKeyFetcher)
    expect(await invalidKey.json()).toMatchObject({ error: { code: 'invalid_api_key' } })

    const disabledApiFetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({
      error: { errors: [{ reason: 'accessNotConfigured' }], message: 'API not enabled.' },
    }), { status: 403 }))
    const disabledApi = await handleYouTubeSearch(request('disabled api case'), 'configured', disabledApiFetcher)
    expect(await disabledApi.json()).toMatchObject({ error: { code: 'api_not_enabled' } })
  })

  it('returns a clear timeout response when YouTube does not respond in time', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation((_input, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true })
    }))
    const response = await handleYouTubeSearch(request('slow request'), 'configured', fetcher)
    expect(response.status).toBe(504)
    expect((await response.json()).error.code).toBe('request_timeout')
  }, 10_000)
})
