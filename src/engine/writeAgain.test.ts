import { describe, it, expect } from 'vitest'
import { createProgress, introduce, markWritten, migrateProgress } from './progress'
import { buildLesson, soundsToWriteAgain } from './lessonBuilder'
import { mergeProgress } from '../firebase/sync'
import type { Progress } from './types'

const DAY = 86400000
/** A child who met these sounds (oldest first) before the stroke guide existed. */
function oldChild(ids: string[]): Progress {
  let p = createProgress('Kid', 'robot', Date.now() - 30 * DAY)
  ids.forEach((id, i) => (p = introduce(p, 'gpc', id, Date.now() - (20 - i) * DAY)))
  // Saved by the version before the guide: no writtenGpcs at all.
  const { writtenGpcs: _w, ...saved } = p
  return migrateProgress(JSON.parse(JSON.stringify(saved)))!
}

describe('writing again with the stroke guide', () => {
  it('a child saved before the guide has written nothing with it yet', () => {
    const p = oldChild(['s', 'a', 't'])
    expect(p.writtenGpcs).toEqual([])
    expect(soundsToWriteAgain(p, [], 5)).toEqual(['s', 'a', 't'])
  })
  it('lessons bring back the oldest sounds first, a few at a time, and never the one being introduced', () => {
    const p = oldChild(['s', 'a', 't', 'p'])
    expect(soundsToWriteAgain(p, ['s'], 2)).toEqual(['a', 't'])
    const lesson = buildLesson(p, { now: Date.now(), rnd: () => 0.5 })
    const again = lesson.steps.filter((s) => s.kind === 'writeAgain')
    expect(again.length).toBeGreaterThanOrEqual(1)
    expect(again.length).toBeLessThanOrEqual(2)
    expect(again[0]).toEqual({ kind: 'writeAgain', gpcId: 's' })
    // After the new sounds, before reading words.
    const kinds = lesson.steps.map((s) => s.kind)
    expect(kinds.indexOf('writeAgain')).toBeGreaterThan(kinds.lastIndexOf('newSound'))
  })
  it('once written, a sound does not come back; sounds spelled the same count together', () => {
    let p = oldChild(['s', 'oo_long', 'oo_short'])
    p = markWritten(p, 's', Date.now())
    p = markWritten(p, 'oo_long', Date.now())
    expect(p.writtenGpcs).toEqual(expect.arrayContaining(['s', 'oo_long', 'oo_short']))
    expect(soundsToWriteAgain(p, [], 5)).toEqual([])
    expect(buildLesson(p, { now: Date.now(), rnd: () => 0.5 }).steps.some((s) => s.kind === 'writeAgain')).toBe(false)
  })
  it('a sound spelled like one introduced today waits: that spelling is written in its own lesson', () => {
    const p = oldChild(['s', 'oo_long'])
    expect(soundsToWriteAgain(p, ['oo_short'], 5)).toEqual(['s'])
  })
  it('a new child has nothing to write again', () => {
    const p = createProgress('Kid', 'robot', Date.now())
    expect(buildLesson(p, { now: Date.now(), rnd: () => 0.5 }).steps.some((s) => s.kind === 'writeAgain')).toBe(false)
  })
  it('sync keeps a sound written on either device', () => {
    const a = markWritten(oldChild(['s', 'a']), 's', Date.now())
    const b = { ...markWritten(oldChild(['s', 'a']), 'a', Date.now()), updatedAt: a.updatedAt + 1000 }
    expect(mergeProgress(a, b)!.writtenGpcs.sort()).toEqual(['a', 's'])
    // ...and with a device still on the old version.
    const { writtenGpcs: _w, ...old } = b
    expect(mergeProgress(a, old as Progress)!.writtenGpcs).toEqual(['s'])
  })
})
