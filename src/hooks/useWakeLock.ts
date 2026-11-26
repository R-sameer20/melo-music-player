import { useCallback, useEffect, useState } from 'react'

export function useWakeLock(onError: (message: string) => void) {
  const [wakeLock, setWakeLock] = useState<WakeLockSentinel | null>(null)

  useEffect(() => {
    const releaseOnHide = () => {
      if (document.visibilityState === 'hidden') {
        void wakeLock?.release().then(() => setWakeLock(null)).catch((reason: unknown) => {
          onError(reason instanceof Error ? reason.message : 'Could not release the screen wake lock.')
        })
      }
    }
    document.addEventListener('visibilitychange', releaseOnHide)
    return () => document.removeEventListener('visibilitychange', releaseOnHide)
  }, [wakeLock, onError])

  const request = useCallback(async () => {
    if (!('wakeLock' in navigator)) throw new Error('Screen Wake Lock is not supported in this browser.')
    const lock = await navigator.wakeLock.request('screen')
    setWakeLock(lock)
  }, [])

  const release = useCallback(async () => {
    await wakeLock?.release()
    setWakeLock(null)
  }, [wakeLock])

  return { active: Boolean(wakeLock), request, release }
}
