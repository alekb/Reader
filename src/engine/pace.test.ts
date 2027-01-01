import { beforeEach, describe, expect, it } from 'vitest'
import { useProgress } from '../store/progressStore'
import { AWAY_MS, paces } from './pace'

const S = useProgress.getState
describe('answer times', () => {
  beforeEach(() => S().clearDevice())
  it('are kept with each lesson and summed up by kind of question', () => {
    S().setup('Kid', 'robot')
    S().startSession(1)
    const give = (ms: number, correct = true, step = 'speedSounds') => S().recordResult({ kind: 'gpc', id: 's', correct, ms }, step)
    for (const ms of [1000, 2000, 4000.4, AWAY_MS + 1]) give(ms)
    give(600, false)
    give(0, true, 'build')
    const log = S().endSession(true)!.log
    expect(log.steps[0]).toMatchObject({ kind: 'speedSounds', attempts: 5, right: [1000, 2000, 4000, AWAY_MS + 1], wrong: [600] })
    expect(log.steps[1]).toMatchObject({ right: [], wrong: [] })
    // The cloud refuses undefined values.
    expect(JSON.parse(JSON.stringify(log))).toEqual(log)
    expect(paces([log], [], 0)).toEqual([{ name: 'Sounds and heart words review', answers: 4, median: 2, slow: 4, quick: 2 / 3, wrong: 0.6 }])
    expect(paces([log], [], log.startedAt + 1)).toEqual([])
  })
  it('accept lessons saved before times were kept', () => {
    S().setup('Kid', 'robot')
    S().startSession(1)
    const log = S().endSession(true)!.log
    expect(paces([{ ...log, steps: [{ kind: 'blend', attempts: 3, correct: 2 }] }], [], 0)).toEqual([])
  })
})
