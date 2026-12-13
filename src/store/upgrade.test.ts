import { afterEach, expect, it, vi } from 'vitest'
import { useProgress } from './progressStore'
import { createProgress } from '../engine/progress'
import { previousReading, progressKey } from './upgrade'
import { initial } from '../math/engine'

afterEach(() => vi.unstubAllGlobals())
it('upgrades Reader 1.0.66 households in place and recovers only a matching profile', async () => {
  const saved = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => saved.get(k) ?? null,
    setItem: (k: string, v: string) => saved.set(k, v),
    removeItem: (k: string) => saved.delete(k),
  })
  const p = { ...createProgress('Leo', 'dragon', 10, 'main'), xp: 200, wordsRead: 34, treasures: [1], unlockedParts: ['hat-cap'] }
  const other = createProgress('Mia', 'robot', 20, 'kid2')
  const sessions = [{ id: 's', startedAt: 1, endedAt: 2 }]
  saved.set(
    progressKey,
    JSON.stringify({ version: 4, state: { progress: p, sessions, others: { kid2: { progress: other, sessions: [] } } } }),
  )
  await useProgress.persist.rehydrate()
  const get = useProgress.getState
  expect(get().progress).toMatchObject({ xp: 200, wordsRead: 34, treasures: [1] })
  expect(get().progress?.unlockedParts).toContain('hat-cap')
  expect(get().sessions).toEqual(sessions)
  expect(get().others.kid2.progress).toMatchObject(other)
  expect(previousReading(other)?.progress.id).toBe('kid2')
  expect(previousReading({ ...p, createdAt: 30 })).toBeNull()
  expect(JSON.parse(saved.get(progressKey)!).version).toBe(5)
  useProgress.setState({ progress: { ...p, wordsRead: 0, math: initial, xp: 220 }, sessions: [] })
  await useProgress.persist.rehydrate()
  get().recoverReading()
  expect(get().progress).toMatchObject({ xp: 220, wordsRead: 34, math: initial })
  expect(get().sessions).toEqual(sessions)
  get().resetChild(p.id)
  expect(previousReading(p)).toBeNull()
  expect(previousReading(other)).toBeTruthy()
  get().clearDevice()
  expect(previousReading(other)).toBeNull()
})
