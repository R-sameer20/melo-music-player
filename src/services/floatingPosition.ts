export type FloatingPlayerPosition = { x: number; y: number }

const STORAGE_KEY = 'melo.player-position.v1'
const POSITION_GAP = 12

export function getDefaultFloatingPosition(
  viewportWidth: number,
  viewportHeight: number,
  widgetWidth = 340,
  widgetHeight = 270,
  bottomInset = 0,
): FloatingPlayerPosition {
  return {
    x: Math.max(POSITION_GAP, viewportWidth - widgetWidth - POSITION_GAP),
    y: Math.max(POSITION_GAP, viewportHeight - widgetHeight - bottomInset - POSITION_GAP),
  }
}

export function constrainFloatingPosition(
  position: FloatingPlayerPosition,
  viewportWidth: number,
  viewportHeight: number,
  widgetWidth: number,
  widgetHeight: number,
  bottomInset = 0,
): FloatingPlayerPosition {
  const defaultPosition = getDefaultFloatingPosition(viewportWidth, viewportHeight, widgetWidth, widgetHeight, bottomInset)
  if (!Number.isFinite(position.x) || !Number.isFinite(position.y) || position.x < 0 || position.y < 0) {
    return defaultPosition
  }
  const maxX = Math.max(POSITION_GAP, viewportWidth - widgetWidth - POSITION_GAP)
  const maxY = Math.max(POSITION_GAP, viewportHeight - widgetHeight - bottomInset - POSITION_GAP)
  return {
    x: Math.min(Math.max(POSITION_GAP, position.x), maxX),
    y: Math.min(Math.max(POSITION_GAP, position.y), maxY),
  }
}

export function readFloatingPosition(): FloatingPlayerPosition | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return null
    const value: unknown = JSON.parse(stored)
    if (!value || typeof value !== 'object') return null
    const position = value as Record<string, unknown>
    if (typeof position.x !== 'number' || typeof position.y !== 'number' ||
        !Number.isFinite(position.x) || !Number.isFinite(position.y) ||
        position.x < 0 || position.y < 0) return null
    return { x: position.x, y: position.y }
  } catch {
    return null
  }
}

export function saveFloatingPosition(position: FloatingPlayerPosition) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(position))
  } catch {
    throw new Error('Your browser could not save the floating player position.')
  }
}
