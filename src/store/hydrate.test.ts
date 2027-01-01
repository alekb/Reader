import { describe, it, expect, vi } from 'vitest'
import { createProgress } from '../engine/progress'

describe('loading a save from the previous version', () => {
  it('back-fills new fields for every child, even when the save is already at the current storage version', async () => {
    const strip = (p: ReturnType<typeof createProgress>) => {
      const { writtenGpcs: _w, coins: _c, ...old } = p
      return { ...old, xp: 1000 }
    }
    const a = strip(createProgress('Ann', 'robot', Date.now(), 'a'))
    const b = strip(createProgress('Ben', 'dragon', Date.now(), 'b'))
    const saved = JSON.stringify({ state: { progress: a, sessions: [], others: { b: { progress: b, sessions: [] } }, lastSummary: null }, version: 4 })
    const store = new Map([['reader-quest-progress', saved]])
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) })
    vi.resetModules()
    const { useProgress } = await import('./progressStore')
    const s = useProgress.getState()
    expect(s.progress?.writtenGpcs).toEqual([])
    expect(s.others.b.progress.writtenGpcs).toEqual([])
    // Stars from before gold coins are traded in, for every child.
    expect(s.progress?.coins?.earned.stars.n).toBe(20)
    expect(s.others.b.progress.coins?.earned.stars.n).toBe(20)
    // Marking a sound as written works straight away.
    s.markWritten('s')
    expect(useProgress.getState().progress?.writtenGpcs).toEqual(['s'])
    vi.unstubAllGlobals()
  })
})
