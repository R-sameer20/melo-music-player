import type { YouTubeSearchResult } from '../types'

export class YouTubeSearchError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'YouTubeSearchError'
  }
}

type SearchResponse = { results: YouTubeSearchResult[] }
type SearchErrorCode =
  | 'invalid_query'
  | 'not_configured'
  | 'invalid_api_key'
  | 'api_not_enabled'
  | 'rate_limited'
  | 'quota_exceeded'
  | 'upstream_unavailable'
  | 'request_timeout'

type SearchErrorResponse = { error?: { code?: SearchErrorCode; message?: string } }

const cacheDurationMs = 5 * 60 * 1000
const maxCachedQueries = 20
const cache = new Map<string, { expiresAt: number; results: YouTubeSearchResult[] }>()
const pending = new Map<string, Promise<YouTubeSearchResult[]>>()

function isResult(value: unknown): value is YouTubeSearchResult {
  if (!value || typeof value !== 'object') return false
  const result = value as Record<string, unknown>
  return typeof result.videoId === 'string'
    && /^[A-Za-z0-9_-]{11}$/.test(result.videoId)
    && typeof result.title === 'string'
    && typeof result.channelTitle === 'string'
    && typeof result.thumbnail === 'string'
}

function messageFromPayload(payload: unknown): string | undefined {
  if (!payload || typeof payload !== 'object') return undefined
  const error = (payload as Record<string, unknown>).error
  if (!error || typeof error !== 'object') return undefined
  const message = (error as Record<string, unknown>).message
  return typeof message === 'string' ? message : undefined
}

function userMessageForCode(code: SearchErrorCode | undefined, serverMessage?: string): string {
  if (code === 'not_configured') return 'YouTube search is not configured. Set YOUTUBE_API_KEY in the server environment and restart the server.'
  if (code === 'invalid_api_key') return 'The server YouTube API key is invalid or restricted. Verify its value and Google Cloud key restrictions.'
  if (code === 'api_not_enabled') return 'YouTube Data API v3 is not enabled for this Google Cloud project.'
  if (code === 'quota_exceeded') return 'YouTube search quota has been exceeded. Check Google Cloud quota and try again later.'
  if (code === 'rate_limited') return serverMessage ?? 'Too many searches in a short time. Wait a minute and try again.'
  if (code === 'upstream_unavailable') return 'MELO could not reach YouTube search from the server. Check the server connection and try again.'
  if (code === 'request_timeout') return 'The YouTube search request timed out. Check the server connection and try again.'
  if (serverMessage) return serverMessage
  return 'YouTube search could not be completed. Try again later.'
}

async function requestSearch(query: string, signal?: AbortSignal): Promise<YouTubeSearchResult[]> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new YouTubeSearchError('You are offline. Connect to the internet to search YouTube.')
  }

  let response: Response
  try {
    response = await fetch(`/api/youtube-search?q=${encodeURIComponent(query)}`, { signal })
  } catch (error) {
    if (signal?.aborted) throw error
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new YouTubeSearchError('You are offline. Connect to the internet to search YouTube.')
    }
    throw new YouTubeSearchError('MELO search backend could not be reached. Start the Vite dev server or verify the deployed /api/youtube-search endpoint.')
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new YouTubeSearchError('MELO search backend returned an unexpected response. Verify that /api/youtube-search is available.')
  }

  if (!response.ok) {
    const body = payload as SearchErrorResponse
    throw new YouTubeSearchError(userMessageForCode(body.error?.code, messageFromPayload(payload)))
  }
  if (!payload || typeof payload !== 'object' || !Array.isArray((payload as SearchResponse).results)) {
    throw new YouTubeSearchError('MELO received an invalid response from search. Try again later.')
  }

  return (payload as SearchResponse).results.filter(isResult).slice(0, 10)
}

export function searchYouTube(query: string, signal?: AbortSignal): Promise<YouTubeSearchResult[]> {
  const normalized = query.trim().replace(/\s+/g, ' ')
  if (normalized.length < 2) return Promise.reject(new YouTubeSearchError('Enter at least 2 characters to search YouTube.'))
  if (normalized.length > 100) return Promise.reject(new YouTubeSearchError('Search terms must be 100 characters or fewer.'))

  const key = normalized.toLocaleLowerCase()
  const cached = cache.get(key)
  if (cached && cached.expiresAt > Date.now()) return Promise.resolve([...cached.results])
  if (cached) cache.delete(key)
  const existing = pending.get(key)
  if (existing) return existing.then((results) => [...results])

  const request = requestSearch(normalized, signal).then((results) => {
    cache.set(key, { expiresAt: Date.now() + cacheDurationMs, results })
    if (cache.size > maxCachedQueries) {
      const oldestQuery = cache.keys().next().value
      if (oldestQuery !== undefined) cache.delete(oldestQuery)
    }
    return results
  }).finally(() => pending.delete(key))
  pending.set(key, request)
  return request.then((results) => [...results])
}
