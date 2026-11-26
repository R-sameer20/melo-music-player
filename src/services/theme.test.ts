import { afterEach, describe, expect, it, vi } from 'vitest'
import { applyTheme, getThemePreference, resolveTheme, saveThemePreference } from './theme'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('theme preference', () => {
  it('resolves system appearance without changing explicit choices', () => {
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
  })

  it('defaults to system and accepts only supported stored preferences', () => {
    const values = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    })

    expect(getThemePreference()).toBe('system')
    values.set('melo.theme.v1', 'dark')
    expect(getThemePreference()).toBe('dark')
    values.set('melo.theme.v1', 'unknown')
    expect(getThemePreference()).toBe('system')
  })

  it('persists and applies a selected theme', () => {
    const values = new Map<string, string>()
    const meta = { setAttribute: vi.fn() }
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    })
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) })
    vi.stubGlobal('document', {
      documentElement: { dataset: {}, style: {} },
      querySelector: () => meta,
    })

    saveThemePreference('dark')

    expect(values.get('melo.theme.v1')).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(meta.setAttribute).toHaveBeenCalledWith('content', '#101116')
  })

  it('surfaces storage failures instead of pretending the preference was saved', () => {
    vi.stubGlobal('localStorage', { setItem: () => { throw new Error('blocked') } })
    expect(() => saveThemePreference('light')).toThrow('could not save the theme preference')
  })

  it('applies the system theme to the document', () => {
    const meta = { setAttribute: vi.fn() }
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) })
    vi.stubGlobal('document', {
      documentElement: { dataset: {}, style: {} },
      querySelector: () => meta,
    })

    applyTheme('system')

    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(meta.setAttribute).toHaveBeenCalledWith('content', '#101116')
  })
})
