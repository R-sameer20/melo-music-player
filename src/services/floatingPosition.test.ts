import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  constrainFloatingPosition,
  getDefaultFloatingPosition,
  readFloatingPosition,
  saveFloatingPosition,
} from './floatingPosition'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('floating player position', () => {
  it('defaults to the lower right while respecting the mobile navigation inset', () => {
    expect(getDefaultFloatingPosition(390, 844, 340, 270, 82)).toEqual({ x: 38, y: 480 })
  })

  it('clamps a saved desktop position into a smaller viewport', () => {
    expect(constrainFloatingPosition({ x: 900, y: 700 }, 390, 844, 340, 270, 82)).toEqual({ x: 38, y: 480 })
  })

  it('uses a sensible default for invalid coordinates', () => {
    expect(constrainFloatingPosition({ x: Number.NaN, y: 10 }, 390, 844, 340, 270, 82)).toEqual({ x: 38, y: 480 })
  })

  it('reads and writes positions without leaking storage errors', () => {
    const values = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    })

    expect(readFloatingPosition()).toBeNull()
    saveFloatingPosition({ x: 24, y: 80 })
    expect(readFloatingPosition()).toEqual({ x: 24, y: 80 })
  })

  it('reports a position persistence failure', () => {
    vi.stubGlobal('localStorage', { setItem: () => { throw new Error('blocked') } })
    expect(() => saveFloatingPosition({ x: 12, y: 12 })).toThrow('could not save the floating player position')
  })
})
