export function getNextSongId(options: {
  queue: string[]
  songIds: string[]
  currentSongId: string | null
  direction: 1 | -1
  shuffle: boolean
  repeat: 'off' | 'all' | 'one'
}): string | null {
  const availableIds = new Set(options.songIds)
  const restoredQueue = [...new Set(options.queue.filter((id) => availableIds.has(id)))]
  const songs = restoredQueue.length ? restoredQueue : options.songIds
  if (!songs.length) return null

  const currentIndex = songs.indexOf(options.currentSongId ?? '')
  let nextIndex = currentIndex + options.direction
  if (options.shuffle && options.direction === 1 && songs.length > 1) {
    nextIndex = Math.floor(Math.random() * songs.length)
    if (nextIndex === currentIndex) nextIndex = (nextIndex + 1) % songs.length
  }
  if (nextIndex < 0 || nextIndex >= songs.length) {
    if (options.repeat !== 'all') return null
    nextIndex = (nextIndex + songs.length) % songs.length
  }
  return songs[nextIndex] ?? null
}
