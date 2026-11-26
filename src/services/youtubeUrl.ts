const VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/

export function parseYouTubeUrl(input: string): string {
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    throw new Error('Enter a valid YouTube link.')
  }
  if (!['https:', 'http:'].includes(url.protocol) || url.port) {
    throw new Error('Use a standard HTTP or HTTPS YouTube link.')
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, '')
  let videoId = ''
  if (host === 'youtu.be') videoId = url.pathname.split('/').filter(Boolean)[0] ?? ''
  else if (['youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(host)) {
    if (url.pathname === '/watch') videoId = url.searchParams.get('v') ?? ''
    else if (/^\/(shorts|embed|live)\//.test(url.pathname)) videoId = url.pathname.split('/')[2] ?? ''
  } else {
    throw new Error('Use a youtube.com or youtu.be link.')
  }

  if (!VIDEO_ID_PATTERN.test(videoId)) throw new Error('That link does not contain a valid YouTube video ID.')
  return videoId
}
