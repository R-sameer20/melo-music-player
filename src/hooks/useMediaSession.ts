import { useEffect, useRef } from 'react'
import type { Song } from '../types'

type MediaActions = {
  play: () => void
  pause: () => void
  next: () => void
  previous: () => void
}

export function useMediaSession(song: Song | null, actions: MediaActions) {
  const actionsRef = useRef(actions)
  useEffect(() => { actionsRef.current = actions }, [actions])

  useEffect(() => {
    if (!song || !('mediaSession' in navigator)) return
    const session = navigator.mediaSession
    session.metadata = new MediaMetadata({
      title: song.title,
      artist: song.artist,
      album: 'MELO library',
      artwork: [{ src: song.thumbnail, sizes: '480x360', type: 'image/jpeg' }],
    })
    session.setActionHandler('play', () => actionsRef.current.play())
    session.setActionHandler('pause', () => actionsRef.current.pause())
    session.setActionHandler('nexttrack', () => actionsRef.current.next())
    session.setActionHandler('previoustrack', () => actionsRef.current.previous())
    return () => {
      for (const action of ['play', 'pause', 'nexttrack', 'previoustrack'] as MediaSessionAction[]) {
        session.setActionHandler(action, null)
      }
      session.metadata = null
    }
  }, [song])
}
