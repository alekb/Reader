import { describe, expect, it } from 'vitest'
import { GPCS, GROUPS } from '../content/gpcs'
import { balance, COINS } from '../engine/coins'
import { newItem } from '../engine/scheduler'
import { createProgress } from '../engine/progress'
import { buildLesson } from '../engine/lessonBuilder'
import { nextSound, placeSounds, soundCard, soundsKnown, type Answered } from './soundCheck'

const now = Date.UTC(2027, 0, 5, 17)
const child = () => createProgress('Kid', 'robot', now)
/** Answers as a child would who gets these right. */
function run(knows: (id: string, time: number) => boolean) {
  const out: Answered[] = []
  for (let id = nextSound(child(), [], out); id; id = nextSound(child(), [], out)) out.push({ id, right: knows(id, out.filter((a) => a.id === id).length) })
  return out
}

describe('which sounds a child knows already', () => {
  it('asks a child who knows everything once for each sound', () => {
    const all = run(() => true)
    expect(all.map((a) => a.id)).toEqual(GROUPS.flatMap((g) => g.gpcIds))
    expect(soundsKnown(all)).toHaveLength(GPCS.length)
  })
  it('ends soon after the child stops knowing them', () => {
    const level = GROUPS.slice(0, 3).flatMap((g) => g.gpcIds)
    const all = run((id) => level.includes(id))
    expect(all.length).toBe(level.length + 3)
    expect(soundsKnown(all)).toEqual(level)
  })
  it('does not end for a slip now and then, and teaches only what was missed', () => {
    const slips = ['a', 'm', 'r', 'v']
    const all = run((id) => !slips.includes(id))
    expect(soundsKnown(all)).toHaveLength(GPCS.length - slips.length)
  })
  it('asks twice on an island with a miss, so a lucky guess is not counted', () => {
    const all = run((id, time) => id === 's' && time === 0)
    expect(soundsKnown(all)).toEqual([])
    expect(soundsKnown([{ id: 's', right: true }, { id: 'a', right: false }])).toEqual([])
    expect(soundsKnown([{ id: 's', right: true }, { id: 'a', right: false }, { id: 's', right: true }])).toEqual(['s'])
  })
  it('offers four different spellings with one right answer for every sound', () => {
    for (const g of GPCS) expect(new Set(soundCard(g.id).choices).size, g.id).toBe(4)
  })
  it('opens the islands without coins or stars, spreads the reviews, and lessons teach what comes next', () => {
    const level = GROUPS.slice(0, 4).flatMap((g) => g.gpcIds)
    const p = placeSounds(child(), level, now)
    expect([p.completedGroups, p.currentGroup]).toEqual([[1, 2, 3, 4], 5])
    expect([balance(p), p.xp]).toEqual([0, 0])
    expect(new Set(level.map((id) => p.gpcs[id].due)).size).toBe(2)
    expect(level.every((id) => p.gpcs[id].due > now)).toBe(true)
    expect(buildLesson(p, { now }).newGpcIds).toEqual(['h'])
  })
  it('leaves what was learned in lessons alone, and pays for an island worked on there', () => {
    const p = child()
    const worked = { ...newItem(now), seen: 6, correct: 6 }
    p.gpcs = { s: { ...worked, box: 4 }, a: { ...worked, box: 1 }, t: { ...worked, box: 2 } }
    expect(nextSound(p, [], [])).toBe('a')
    const next = placeSounds(p, ['s', 'a', 't', 'p'], now)
    expect(next.gpcs.s).toBe(p.gpcs.s)
    expect(next.gpcs.a).toMatchObject({ box: 2, seen: 6 })
    expect(balance(next)).toBe(COINS.island)
    expect(placeSounds(next, ['s', 'a', 't', 'p'], now)).toBe(next)
  })
})
