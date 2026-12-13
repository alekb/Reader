import { expect, it } from 'vitest'
import { useProgress } from './progressStore'
import { createProgress, migrateProgress } from '../engine/progress'
import { mergeProgress } from '../firebase/sync'

it('opens each completed chest once, without changing lesson, egg or XP', () => {
  const child = { ...createProgress('Leo', 'dragon', 0), completedGroups: [1], currentGroup: 2 }
  useProgress.setState({ progress: child })
  const { collectTreasure } = useProgress.getState()
  expect(collectTreasure(2)).toBe(false)
  expect(collectTreasure(1)).toBe(true)
  expect(collectTreasure(1)).toBe(false)
  expect(useProgress.getState().progress).toEqual({ ...child, treasures: [1], updatedAt: expect.any(Number) })
  useProgress.getState().addChild()
  useProgress.getState().setup('Mia', 'robot')
  expect(useProgress.getState().progress?.treasures).toEqual([])
  useProgress.getState().switchChild(child.id)
  expect(useProgress.getState().progress?.treasures).toEqual([1])
})

it('backfills legacy saves and combines offline collections', () => {
  const child = { ...createProgress('Leo', 'dragon', 0), completedGroups: [1, 2, 3] }
  expect(migrateProgress({ ...child, treasures: undefined })?.treasures).toEqual([])
  expect(mergeProgress({ ...child, treasures: [1, 3] }, { ...child, treasures: [2, 3] })?.treasures).toEqual([1, 2, 3])
})

it('preserves planted trees, pets and the latest home choices across devices', () => {
  const p = createProgress('Mia', 'monkey', 1)
  const a = { ...p, haven: { trees: 3, pet: 0, roof: 1, hatched: [0], changedAt: 3 } }
  const b = { ...p, updatedAt: 10, haven: { trees: 1, pet: 1, roof: 2, hatched: [1], changedAt: 2 } }
  expect(mergeProgress(a, b)?.haven).toEqual({ ...a.haven, hatched: [0, 1] })
})
