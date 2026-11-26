import { useEffect, useRef } from 'react'
import type { Song } from '../types'

declare global {
  interface Window {
    YT?: {
      Player: new (element: HTMLElement, options: Record<string, unknown>) => YouTubePlayer
      PlayerState: { ENDED: number; PLAYING: number; PAUSED: number; BUFFERING: number }
    }
    onYouTubeIframeAPIReady?: () => void
  }
}

export type YouTubePlayer = {
  loadVideoById: (videoId: string) => void
  cueVideoById: (videoId: string) => void
  playVideo: () => void
  pauseVideo: () => void
  setVolume: (volume: number) => void
  destroy: () => void
}

function getPlayerErrorMessage(code: number): string {
  if (code === 2) return 'This YouTube link is invalid. Check the URL and try again.'
  if (code === 5) return 'YouTube had trouble playing this video. Try again.'
  if (code === 100) return 'This video is unavailable, private, or has been removed.'
  if (code === 101 || code === 150) return 'YouTube declined to embed this video. It may be unavailable or restricted by its owner.'
  if (code === 153) return 'YouTube could not verify this playback request. Try opening MELO in a supported browser.'
  return 'YouTube could not play this video. Try another video.'
}

let apiLoad: Promise<void> | null = null

function loadYouTubeApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve()
  if (apiLoad) return apiLoad
  apiLoad = new Promise((resolve, reject) => {
    let settled = false
    const finish = (error?: Error) => {
      if (settled) return
      settled = true
      window.clearTimeout(timeout)
      if (error) {
        apiLoad = null
        reject(error)
      } else resolve()
    }
    const timeout = window.setTimeout(() => finish(new Error('YouTube player API did not load. Check your connection and try again.')), 12000)
    const previousCallback = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      try {
        previousCallback?.()
      } finally {
        finish()
      }
    }
    let script = document.querySelector<HTMLScriptElement>('script[data-youtube-api]')
    if (!script) {
      script = document.createElement('script')
      script.src = 'https://www.youtube.com/iframe_api'
      script.async = true
      script.dataset.youtubeApi = 'true'
      document.head.appendChild(script)
    }
    script.addEventListener('error', () => finish(new Error('Could not load the YouTube player API. Check your connection and try again.')), { once: true })
  })
  return apiLoad
}

export default function YouTubeFrame({ song, playing, onEnded, onStatus, onPlayer }: {
  song: Song
  playing: boolean
  onEnded: () => void
  onStatus: (status: string) => void
  onPlayer: (player: YouTubePlayer) => void
}) {
  const mountRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<YouTubePlayer | null>(null)
  const songRef = useRef(song)
  const endedRef = useRef(onEnded)
  const statusRef = useRef(onStatus)
  const playerCallbackRef = useRef(onPlayer)
  const playingRef = useRef(playing)
  const renderedVideoIdRef = useRef<string | null>(null)

  useEffect(() => {
    songRef.current = song
    playingRef.current = playing
    endedRef.current = onEnded
    statusRef.current = onStatus
    playerCallbackRef.current = onPlayer
  }, [song, playing, onEnded, onStatus, onPlayer])

  useEffect(() => {
    let disposed = false
    const createPlayer = () => {
      if (disposed || !window.YT || !mountRef.current || playerRef.current) return
      playerRef.current = new window.YT.Player(mountRef.current, {
        width: '400',
        height: '225',
        videoId: songRef.current.videoId,
        playerVars: { autoplay: 0, playsinline: 1, origin: window.location.origin },
        events: {
          onReady: (event: { target: YouTubePlayer }) => {
            playerRef.current = event.target
            renderedVideoIdRef.current = songRef.current.videoId
            playerCallbackRef.current(event.target)
            if (playingRef.current) event.target.playVideo()
            statusRef.current('Ready')
          },
          onStateChange: (event: { data: number }) => {
            const states = window.YT?.PlayerState
            if (!states) return
            if (event.data === states.PLAYING) statusRef.current('Playing')
            else if (event.data === states.BUFFERING) statusRef.current('Buffering')
            else if (event.data === states.PAUSED) statusRef.current('Paused')
            else if (event.data === states.ENDED) {
              statusRef.current('Ended')
              endedRef.current()
            }
          },
          onError: (event: { data: number }) => statusRef.current(getPlayerErrorMessage(event.data)),
        },
      })
    }
    void loadYouTubeApi().then(createPlayer).catch((error: unknown) => {
      if (!disposed) statusRef.current(error instanceof Error ? error.message : 'YouTube player could not load. Check your connection and try again.')
    })
    return () => {
      disposed = true
      playerRef.current?.destroy()
      playerRef.current = null
      renderedVideoIdRef.current = null
    }
  }, [])

  useEffect(() => {
    const player = playerRef.current
    if (!player) return
    if (renderedVideoIdRef.current !== song.videoId) {
      renderedVideoIdRef.current = song.videoId
      if (playing) player.loadVideoById(song.videoId)
      else player.cueVideoById(song.videoId)
    } else if (playing) player.playVideo()
    else player.pauseVideo()
  }, [song.videoId, playing])

  return <div className="video-frame"><div ref={mountRef} /></div>
}
