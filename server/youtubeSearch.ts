import type { YouTubeSearchResult } from '../src/types.js'

type SearchErrorCode =
  | 'invalid_query'
  | 'not_configured'
  | 'invalid_api_key'
  | 'api_not_enabled'
  | 'rate_limited'
  | 'quota_exceeded'
  | 'upstream_unavailable'
  | 'request_timeout'

type SearchResponse = {
  results?: YouTubeSearchResult[]
  error?: { code: SearchErrorCode; message: string }
}

const VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/
const CACHE_TTL_MS = 5 * 60 * 1000
const RATE_WINDOW_MS = 60 * 1000
const RATE_LIMIT = 20
const MAX_CACHE_ENTRIES = 50
const MAX_RATE_ENTRIES = 500
const resultCache = new Map<string, { expiresAt: number; results: YouTubeSearchResult[] }>()
const rateCounters = new Map<string, { startsAt: number; count: number }>()

function jsonResponse(body: SearchResponse, status: number, headers?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  })
}

function errorResponse(code: SearchErrorCode, message: string, status: number): Response {
  return jsonResponse({ error: { code, message } }, status)
}

function rateLimitResponse(request: Request): Response | null {
  const forwardedFor = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  const clientKey = forwardedFor || 'local'
  const now = Date.now()
  const existing = rateCounters.get(clientKey)
  if (!existing || now - existing.startsAt >= RATE_WINDOW_MS) {
    if (rateCounters.size >= MAX_RATE_ENTRIES) rateCounters.clear()
    rateCounters.set(clientKey, { startsAt: now, count: 1 })
    return null
  }
  if (existing.count >= RATE_LIMIT) {
    return errorResponse('rate_limited', 'Too many searches in a short time. Wait a minute and try again.', 429)
  }
  existing.count += 1
  return null
}

function readResults(payload: unknown): YouTubeSearchResult[] | null {
  if (!payload || typeof payload !== 'object' || !('items' in payload) || !Array.isArray(payload.items)) return null
  const results: YouTubeSearchResult[] = []
  for (const item of payload.items) {
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    const id = record.id
    const snippet = record.snippet
    if (!id || typeof id !== 'object' || !snippet || typeof snippet !== 'object') continue
    const videoId = (id as Record<string, unknown>).videoId
    const details = snippet as Record<string, unknown>
    const title = details.title
    const channelTitle = details.channelTitle
    const thumbnails = details.thumbnails
    if (typeof videoId !== 'string' || !VIDEO_ID_PATTERN.test(videoId) ||
        typeof title !== 'string' || !title.trim() ||
        typeof channelTitle !== 'string' || !channelTitle.trim() ||
        !thumbnails || typeof thumbnails !== 'object') continue

    const images = thumbnails as Record<string, unknown>
    const thumbnailUrl = ['high', 'medium', 'default']
      .map((size) => images[size])
      .find((image) => image && typeof image === 'object' &&
        typeof (image as Record<string, unknown>).url === 'string') as Record<string, unknown> | undefined
    if (!thumbnailUrl || typeof thumbnailUrl.url !== 'string') continue
    try {
      const parsedThumbnail = new URL(thumbnailUrl.url)
      if (parsedThumbnail.protocol !== 'https:') continue
    } catch {
      continue
    }

    results.push({
      videoId,
      title: title.trim(),
      channelTitle: channelTitle.trim(),
      thumbnail: thumbnailUrl.url,
      ...(typeof details.publishedAt === 'string' && Number.isFinite(Date.parse(details.publishedAt))
        ? { publishedAt: details.publishedAt }
        : {}),
    })
  }
  return results
}

function readGoogleErrorReason(payload: unknown): string {
  if (!payload || typeof payload !== 'object' || !('error' in payload)) return ''
  const error = payload.error
  if (!error || typeof error !== 'object' || !('errors' in error) || !Array.isArray(error.errors)) return ''
  const first = error.errors[0]
  return first && typeof first === 'object' && 'reason' in first && typeof first.reason === 'string'
    ? first.reason
    : ''
}

function readGoogleErrorMessage(payload: unknown): string {
  if (!payload || typeof payload !== 'object' || !('error' in payload)) return ''
  const error = payload.error
  return error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
    ? error.message
    : ''
}

export async function handleYouTubeSearch(
  request: Request,
  apiKey: string | undefined,
  fetcher: typeof fetch = fetch,
): Promise<Response> {
  if (request.method !== 'GET') {
    return errorResponse('invalid_query', 'Use a GET request to search YouTube.', 405)
  }
  const query = new URL(request.url).searchParams.get('q')?.trim() ?? ''
  if (query.length < 2 || query.length > 100) {
    return errorResponse('invalid_query', 'Enter a search term between 2 and 100 characters.', 400)
  }
  if (!apiKey?.trim()) {
    return errorResponse('not_configured', 'YouTube search is not configured on this server yet.', 503)
  }

  const limited = rateLimitResponse(request)
  if (limited) return limited

  const cacheKey = query.toLocaleLowerCase()
  const cached = resultCache.get(cacheKey)
  if (cached && cached.expiresAt > Date.now()) {
    return jsonResponse({ results: cached.results }, 200, { 'X-MELO-Cache': 'HIT' })
  }
  resultCache.delete(cacheKey)

  const upstreamUrl = new URL('https://www.googleapis.com/youtube/v3/search')
  upstreamUrl.search = new URLSearchParams({
    part: 'snippet',
    type: 'video',
    q: query,
    maxResults: '10',
    videoEmbeddable: 'true',
    videoSyndicated: 'true',
    safeSearch: 'moderate',
    fields: 'items(id/videoId,snippet(title,channelTitle,publishedAt,thumbnails(default/url,medium/url,high/url)))',
    key: apiKey,
  }).toString()

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetcher(upstreamUrl, { signal: controller.signal })
    const payload: unknown = await response.json().catch(() => null)
    if (!response.ok) {
      const reason = readGoogleErrorReason(payload)
      if (response.status === 403 && /quotaExceeded|dailyLimitExceeded|userRateLimitExceeded/i.test(reason)) {
        return errorResponse('quota_exceeded', 'YouTube search has reached its daily API limit. Try again later.', 429)
      }
      if (response.status === 403 && (/keyInvalid|ipRefererBlocked/i.test(reason) ||
          /API key.*(invalid|not valid|restricted)/i.test(readGoogleErrorMessage(payload)))) {
        return errorResponse('invalid_api_key', 'The server YouTube API key is invalid or restricted. Check its value and Google Cloud key restrictions.', 503)
      }
      if (response.status === 403 && (/accessNotConfigured/i.test(reason) ||
          /YouTube Data API v3.*(disabled|not been used|not enabled)/i.test(readGoogleErrorMessage(payload)))) {
        return errorResponse('api_not_enabled', 'YouTube Data API v3 is not enabled for this Google Cloud project.', 503)
      }
      if (response.status === 429) {
        return errorResponse('rate_limited', 'YouTube is temporarily rate-limiting searches. Try again shortly.', 429)
      }
      return errorResponse('upstream_unavailable', 'YouTube search is temporarily unavailable. Try again later.', 502)
    }

    const results = readResults(payload)
    if (!results) {
      return errorResponse('upstream_unavailable', 'YouTube returned an unexpected search response. Try again later.', 502)
    }
    if (resultCache.size >= MAX_CACHE_ENTRIES) resultCache.clear()
    resultCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, results })
    return jsonResponse({ results }, 200, { 'X-MELO-Cache': 'MISS' })
  } catch {
    if (controller.signal.aborted) {
      return errorResponse('request_timeout', 'YouTube search took too long. Check your connection and try again.', 504)
    }
    return errorResponse('upstream_unavailable', 'Could not reach YouTube search. Check the server connection and try again.', 502)
  } finally {
    clearTimeout(timeout)
  }
}
