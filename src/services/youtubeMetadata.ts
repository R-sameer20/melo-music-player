export type VideoMetadata = { title: string; artist: string; thumbnail: string }

export async function fetchYouTubeMetadata(videoId: string): Promise<VideoMetadata> {
  if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) throw new Error('YouTube returned unexpected video details.')
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`,
      { signal: controller.signal },
    )
    if (!response.ok) throw new Error('YouTube could not provide details for this video.')
    const data: unknown = await response.json()
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('YouTube returned unexpected video details.')
    const record = data as Record<string, unknown>
    if (typeof record.title !== 'string' || !record.title.trim() || record.title.length > 500 ||
        typeof record.author_name !== 'string' || !record.author_name.trim() || record.author_name.length > 500) {
      throw new Error('YouTube returned incomplete or invalid video details.')
    }
    return {
      title: record.title.trim(),
      artist: record.author_name.trim(),
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    }
  } finally {
    window.clearTimeout(timeout)
  }
}
