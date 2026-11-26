import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import type { Song } from '../types'
import PersistentPlayer, { type PlayerDisplayState } from './PersistentPlayer'

const song: Song = {
  id: 'song-1',
  videoId: 'abcdefghijk',
  title: 'Test song',
  artist: 'Test artist',
  thumbnail: 'https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg',
  addedAt: 1,
}

function renderPlayer(displayState: PlayerDisplayState, playing = false) {
  const noop = vi.fn()
  return renderToStaticMarkup(
    <PersistentPlayer
      song={song}
      displayState={displayState}
      playing={playing}
      favorite={false}
      shuffle={false}
      repeat="off"
      volume={70}
      status={playing ? 'Playing' : 'Paused'}
      onDisplayStateChange={noop}
      onTogglePlayback={noop}
      onToggleFavorite={noop}
      onToggleShuffle={noop}
      onToggleRepeat={noop}
      onPrevious={noop}
      onNext={noop}
      onVolumeChange={noop}
      onEnded={noop}
      onStatus={noop}
      onPlayer={noop}
      onPositionError={noop}
    />,
  )
}

describe('PersistentPlayer', () => {
  it('renders expanded controls and one mounted YouTube frame', () => {
    const markup = renderPlayer('expanded', true)
    expect(markup).toContain('player-expanded')
    expect(markup).toContain('aria-label="Minimize player"')
    expect(markup).toContain('aria-label="Pause"')
    expect(markup.match(/class="video-frame"/g)).toHaveLength(1)
  })

  it('keeps the compliant visible video in the floating-video mode', () => {
    const markup = renderPlayer('floating-video', true)
    expect(markup).toContain('player-floating-video')
    expect(markup).toContain('aria-label="Hide video area and pause playback"')
    expect(markup).toContain('aria-label="Move player. Use arrow keys to reposition or Reset position."')
    expect(markup.match(/class="video-frame"/g)).toHaveLength(1)
  })

  it('keeps the same frame mounted but hides it in paused audio-control mode', () => {
    const markup = renderPlayer('floating-audio')
    expect(markup).toContain('player-floating-audio')
    expect(markup).toContain('aria-hidden="true"')
    expect(markup).toContain('Video hidden. Playback is paused; restore video to resume.')
    expect(markup).toContain('aria-label="Restore video area"')
    expect(markup.match(/class="video-frame"/g)).toHaveLength(1)
  })

  it('offers an edge retrieval control without unmounting the player', () => {
    const markup = renderPlayer('edge-hidden')
    expect(markup).toContain('player-edge-hidden')
    expect(markup).toContain('aria-label="Restore floating player"')
    expect(markup.match(/class="video-frame"/g)).toHaveLength(1)
  })
})
