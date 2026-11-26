import type { IncomingMessage, ServerResponse } from 'node:http'
import { handleYouTubeSearch } from '../server/youtubeSearch.js'

export default async function youtubeSearchHandler(req: IncomingMessage, res: ServerResponse) {
  try {
    const url = new URL(req.url ?? '/', 'http://localhost')
    const headers = new Headers()
    for (const [name, value] of Object.entries(req.headers)) {
      if (typeof value === 'string') headers.set(name, value)
      else if (Array.isArray(value)) headers.set(name, value.join(','))
    }
    const request = new Request(url, { method: req.method ?? 'GET', headers })
    const response = await handleYouTubeSearch(request, process.env.YOUTUBE_API_KEY)

    res.statusCode = response.status
    response.headers.forEach((value, name) => res.setHeader(name, value))
    res.end(await response.text())
  } catch {
    res.statusCode = 500
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    res.end(JSON.stringify({ error: { code: 'upstream_unavailable', message: 'Search could not be completed. Try again.' } }))
  }
}
