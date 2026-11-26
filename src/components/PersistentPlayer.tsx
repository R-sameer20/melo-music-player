import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type KeyboardEvent } from 'react'
import {
  ArrowLeft, ArrowRight, Eye, EyeOff, Grip, Heart, LocateFixed, Maximize2, Minimize2, Pause, Play,
  SkipBack, SkipForward, SlidersHorizontal, Volume2,
} from 'lucide-react'
import type { Song } from '../types'
import {
  constrainFloatingPosition,
  getDefaultFloatingPosition,
  readFloatingPosition,
  saveFloatingPosition,
  type FloatingPlayerPosition,
} from '../services/floatingPosition'
import YouTubeFrame, { type YouTubePlayer } from './YouTubeFrame'

export type PlayerDisplayState = 'expanded' | 'floating-video' | 'floating-audio' | 'edge-hidden'

type DragState = {
  pointerId: number
  pointerX: number
  pointerY: number
  positionX: number
  positionY: number
}

const PLAYER_WIDTH = 340
const DESKTOP_PLAYER_HEIGHT = 280
const MOBILE_PLAYER_HEIGHT = 380
const POSITION_GAP = 12

function viewport() {
  if (typeof window === 'undefined') return { width: 1024, height: 768 }
  return { width: window.innerWidth, height: window.innerHeight }
}

function bottomInset(width: number) {
  return width <= 600 ? 88 : POSITION_GAP
}

function estimatedHeight(width: number) {
  return width <= 600 ? MOBILE_PLAYER_HEIGHT : DESKTOP_PLAYER_HEIGHT
}

function initialPosition(): FloatingPlayerPosition {
  const { width, height } = viewport()
  const widthAvailable = Math.min(PLAYER_WIDTH, Math.max(200, width - POSITION_GAP * 2))
  const widgetHeight = estimatedHeight(width)
  const saved = readFloatingPosition()
  return constrainFloatingPosition(
    saved ?? getDefaultFloatingPosition(width, height, widthAvailable, widgetHeight, bottomInset(width)),
    width,
    height,
    widthAvailable,
    widgetHeight,
    bottomInset(width),
  )
}

function samePosition(left: FloatingPlayerPosition, right: FloatingPlayerPosition) {
  return left.x === right.x && left.y === right.y
}

export default function PersistentPlayer({
  song,
  displayState,
  playing,
  favorite,
  shuffle,
  repeat,
  volume,
  status,
  onDisplayStateChange,
  onTogglePlayback,
  onToggleFavorite,
  onToggleShuffle,
  onToggleRepeat,
  onPrevious,
  onNext,
  onVolumeChange,
  onEnded,
  onStatus,
  onPlayer,
  onPositionError,
}: {
  song: Song
  displayState: PlayerDisplayState
  playing: boolean
  favorite: boolean
  shuffle: boolean
  repeat: 'off' | 'all' | 'one'
  volume: number
  status: string
  onDisplayStateChange: (state: PlayerDisplayState) => void
  onTogglePlayback: () => void
  onToggleFavorite: () => void
  onToggleShuffle: () => void
  onToggleRepeat: () => void
  onPrevious: () => void
  onNext: () => void
  onVolumeChange: (volume: number) => void
  onEnded: () => void
  onStatus: (status: string) => void
  onPlayer: (player: YouTubePlayer) => void
  onPositionError: (message: string) => void
}) {
  const expanded = displayState === 'expanded'
  const videoVisible = expanded || displayState === 'floating-video'
  const edgeHidden = displayState === 'edge-hidden'
  const isError = /could not|couldn't|did not load|trouble playing|unavailable|invalid|declined to embed/i.test(status)
  const widgetRef = useRef<HTMLElement>(null)
  const dragHandleRef = useRef<HTMLButtonElement>(null)
  const expandedControlRef = useRef<HTMLButtonElement>(null)
  const retrievalRef = useRef<HTMLButtonElement>(null)
  const dragRef = useRef<DragState | null>(null)
  const [position, setPosition] = useState(initialPosition)
  const positionRef = useRef(position)
  const positionErrorRef = useRef(onPositionError)
  const { width: viewportWidth, height: viewportHeight } = viewport()
  const tuckedSide = position.x + PLAYER_WIDTH / 2 >= viewportWidth / 2 ? 'right' : 'left'
  const retrievalTop = Math.max(72, Math.min(viewportHeight - 142, position.y + 82))
  const floatingStyle: CSSProperties = { left: `${position.x}px`, top: `${position.y}px` }
  const retrievalStyle: CSSProperties = {
    top: `${retrievalTop}px`,
    ...(tuckedSide === 'right' ? { right: 0 } : { left: 0 }),
  }

  function boundedPosition(candidate: FloatingPlayerPosition) {
    const { width, height } = viewport()
    const rect = widgetRef.current?.getBoundingClientRect()
    const widgetWidth = rect?.width || Math.min(PLAYER_WIDTH, Math.max(200, width - POSITION_GAP * 2))
    const widgetHeight = rect?.height || estimatedHeight(width)
    return constrainFloatingPosition(candidate, width, height, widgetWidth, widgetHeight, bottomInset(width))
  }

  function updatePosition(candidate: FloatingPlayerPosition) {
    const bounded = boundedPosition(candidate)
    positionRef.current = bounded
    setPosition((previous) => samePosition(previous, bounded) ? previous : bounded)
    return bounded
  }

  function persistPosition(candidate: FloatingPlayerPosition) {
    try {
      saveFloatingPosition(candidate)
    } catch (error) {
      onPositionError(error instanceof Error ? error.message : 'Could not save the floating player position.')
    }
  }

  function resetPosition() {
    const { width, height } = viewport()
    const widgetWidth = Math.min(PLAYER_WIDTH, Math.max(200, width - POSITION_GAP * 2))
    const next = getDefaultFloatingPosition(width, height, widgetWidth, estimatedHeight(width), bottomInset(width))
    updatePosition(next)
    persistPosition(next)
  }

  function restoreFromEdge() {
    onDisplayStateChange('floating-video')
    window.requestAnimationFrame(() => dragHandleRef.current?.focus())
  }

  function minimizePlayer() {
    onDisplayStateChange('floating-video')
    window.requestAnimationFrame(() => dragHandleRef.current?.focus())
  }

  function expandPlayer() {
    onDisplayStateChange('expanded')
    window.requestAnimationFrame(() => expandedControlRef.current?.focus())
  }

  function beginDrag(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    event.preventDefault()
    dragRef.current = {
      pointerId: event.pointerId,
      pointerX: event.clientX,
      pointerY: event.clientY,
      positionX: positionRef.current.x,
      positionY: positionRef.current.y,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    updatePosition({
      x: drag.positionX + event.clientX - drag.pointerX,
      y: drag.positionY + event.clientY - drag.pointerY,
    })
  }

  function finishDrag(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    dragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    persistPosition(positionRef.current)
  }

  function moveWithKeyboard(event: KeyboardEvent<HTMLButtonElement>) {
    const directions: Record<string, FloatingPlayerPosition> = {
      ArrowLeft: { x: -24, y: 0 },
      ArrowRight: { x: 24, y: 0 },
      ArrowUp: { x: 0, y: -24 },
      ArrowDown: { x: 0, y: 24 },
    }
    const direction = directions[event.key]
    if (!direction) return
    event.preventDefault()
    const next = updatePosition({ x: positionRef.current.x + direction.x, y: positionRef.current.y + direction.y })
    persistPosition(next)
  }

  useEffect(() => {
    positionErrorRef.current = onPositionError
  }, [onPositionError])

  useEffect(() => {
    if (edgeHidden) retrievalRef.current?.focus()
  }, [edgeHidden])

  useEffect(() => {
    const handleResize = () => {
      const { width, height } = viewport()
      const rect = widgetRef.current?.getBoundingClientRect()
      const widgetWidth = rect?.width || Math.min(PLAYER_WIDTH, Math.max(200, width - POSITION_GAP * 2))
      const widgetHeight = rect?.height || estimatedHeight(width)
      const next = constrainFloatingPosition(positionRef.current, width, height, widgetWidth, widgetHeight, bottomInset(width))
      positionRef.current = next
      setPosition((previous) => samePosition(previous, next) ? previous : next)
      try {
        saveFloatingPosition(next)
      } catch (error) {
        positionErrorRef.current(error instanceof Error ? error.message : 'Could not save the floating player position.')
      }
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  return <>
    <aside
      ref={widgetRef}
      className={`player-dock player-${displayState}`}
      aria-label="Now playing"
      style={expanded ? undefined : floatingStyle}
      aria-hidden={edgeHidden || undefined}
    >
      <button
        ref={dragHandleRef}
        className="player-drag-handle"
        aria-label="Move player. Use arrow keys to reposition or Reset position."
        title="Drag to move. Use arrow keys to reposition."
        onPointerDown={beginDrag}
        onPointerMove={moveDrag}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onKeyDown={moveWithKeyboard}
      >
        <Grip size={16} /><span>Now playing</span>
      </button>
      <div className={`player-video-area ${videoVisible ? '' : 'player-video-hidden'}`} aria-hidden={!videoVisible}>
        <YouTubeFrame song={song} playing={playing} onEnded={onEnded} onStatus={onStatus} onPlayer={onPlayer} />
      </div>
      <div className="player-meta player-expanded-meta">
        <img src={song.thumbnail} alt="" />
        <div className="player-title"><b>{song.title}</b><span>{song.artist}</span></div>
        <button className={`icon-button ${favorite ? 'liked' : ''}`} aria-label={favorite ? 'Remove favorite' : 'Add favorite'} onClick={onToggleFavorite}>
          <Heart size={17} fill={favorite ? 'currentColor' : 'none'} />
        </button>
        <button
          ref={expandedControlRef}
          className="icon-button player-size-toggle"
          aria-label="Minimize player"
          aria-expanded={expanded}
          onClick={minimizePlayer}
        >
          <Minimize2 size={17} />
        </button>
      </div>
      <div className="player-controls">
        <div className="control-row">
          <button className={`icon-button subtle ${shuffle ? 'selected' : ''}`} onClick={onToggleShuffle} aria-label={`Shuffle ${shuffle ? 'on' : 'off'}`}><SlidersHorizontal size={16} /></button>
          <button className="icon-button" onClick={onPrevious} aria-label="Previous song"><SkipBack size={18} fill="currentColor" /></button>
          <button className="play-button" onClick={onTogglePlayback} aria-label={playing ? 'Pause' : 'Play'}>{playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}</button>
          <button className="icon-button" onClick={onNext} aria-label="Next song"><SkipForward size={18} fill="currentColor" /></button>
          <button className={`icon-button subtle repeat-button ${repeat !== 'off' ? 'selected' : ''}`} onClick={onToggleRepeat} aria-label={`Repeat ${repeat}`}>{repeat === 'one' ? '1↻' : '↻'}</button>
        </div>
        <div className="player-status"><span className={isError ? 'status-error' : ''}>{status}</span><span>YouTube player · playback may include ads</span></div>
      </div>
      <div className="volume-control"><Volume2 size={17} /><input aria-label="Volume" type="range" min="0" max="100" value={volume} onChange={(event) => onVolumeChange(Number(event.target.value))} /></div>

      <div className="player-floating-side">
        <div className="player-floating-info">
          <img src={song.thumbnail} alt="" />
          <div className="player-title"><b>{song.title}</b><span>{song.artist}</span></div>
        </div>
        <div className="player-floating-actions">
          <button className="play-button" onClick={videoVisible ? onTogglePlayback : () => onDisplayStateChange('floating-video')} aria-label={!videoVisible ? 'Show video to resume playback' : playing ? 'Pause' : 'Play'}>
            {videoVisible && playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
          </button>
          <button className="icon-button" onClick={expandPlayer} aria-label="Expand player" aria-expanded={false}><Maximize2 size={18} /></button>
          <button className="icon-button" onClick={() => onDisplayStateChange(videoVisible ? 'floating-audio' : 'floating-video')} aria-label={videoVisible ? 'Hide video area and pause playback' : 'Restore video area'} aria-pressed={!videoVisible}>
            {videoVisible ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
          <button className="icon-button player-tuck" onClick={() => onDisplayStateChange('edge-hidden')} aria-label="Hide player and pause playback"><Minimize2 size={17} /></button>
        </div>
        <p className={`player-floating-status ${isError ? 'status-error' : ''}`}>
          {videoVisible ? status : 'Video hidden. Playback is paused; restore video to resume.'}
        </p>
        <button className="player-reset-position" onClick={resetPosition}><LocateFixed size={14} /> Reset position</button>
      </div>
    </aside>
    {edgeHidden && <button
      ref={retrievalRef}
      className={`player-retrieval player-retrieval-${tuckedSide}`}
      style={retrievalStyle}
      aria-label="Restore floating player"
      title="Restore player"
      onClick={restoreFromEdge}
    >
      {tuckedSide === 'right' ? <ArrowLeft size={20} /> : <ArrowRight size={20} />}
    </button>}
  </>
}
