import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { env } from 'node:process'
import { handleYouTubeSearch } from './server/youtubeSearch.js'

function localYouTubeSearchApi(apiKey: string | undefined): Plugin {
  return {
    name: 'melo-local-youtube-search-api',
    configureServer(server) {
      server.middlewares.use('/api/youtube-search', async (req, res) => {
        try {
          const url = new URL(req.url ?? '/', 'http://localhost')
          const headers = new Headers()
          for (const [name, value] of Object.entries(req.headers)) {
            if (typeof value === 'string') headers.set(name, value)
            else if (Array.isArray(value)) headers.set(name, value.join(','))
          }
          const request = new Request(url, { method: req.method ?? 'GET', headers })
          const response = await handleYouTubeSearch(request, apiKey)
          res.statusCode = response.status
          response.headers.forEach((value, name) => res.setHeader(name, value))
          res.end(await response.text())
        } catch {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(JSON.stringify({ error: { code: 'upstream_unavailable', message: 'Search could not be completed. Try again.' } }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const serverEnv = loadEnv(mode, process.cwd(), '')
  const youtubeApiKey = env.YOUTUBE_API_KEY?.trim() || serverEnv.YOUTUBE_API_KEY
  return {
    base: env.VITE_BASE_PATH || '/',
    plugins: [react(), tailwindcss(), localYouTubeSearchApi(youtubeApiKey)],
  }
})
