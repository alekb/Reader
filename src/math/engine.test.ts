import { describe, it, expect } from 'vitest'
import { initial, begin, respond, next, status, tracks, mergeMath, recommend, answers, type MathData } from './engine'
import { worlds, skills, generate, transfer } from './curriculum'
import { useProgress } from '../store/progressStore'
import { mergeProgress } from '../firebase/sync'
const day = 86400000
const solve = (m: MathData, right = true, help = false, at = 100) => {
  const task = next(m)
  return respond(m, task.key, right ? task.question.answer : '', help, 860, at)
}
function simulate(strong: boolean) {
  let m = begin(initial, 'full', '', 100)
  for (let i = 0; i < 35; i++) m = solve(m, strong, false, 101 + i)
  return m
}
describe('Math Kingdom', () => {
  it('covers every skill exactly once in placement', () => {
    expect(worlds).toHaveLength(20)
    expect(new Set(skills).size).toBe(skills.length)
    expect(tracks.flatMap((t) => t.list).sort()).toEqual([...skills].sort())
  })
  it.each(skills)('generates valid choices or a model for %s', (id) => {
    for (let i = 0; i < 65; i++) {
      const q = generate(id, 8753 * i, i % 2 === 1)
      const other = transfer(id, 8753 * i)
      expect(other.choices).toContain(other.answer)
      expect(other.text).not.toMatch(/undefined|NaN/)
      expect(q.text + q.explain + q.answer).not.toMatch(/NaN|undefined|Infinity/)
      expect(q.answer.length).toBeGreaterThan(0)
      expect(q.choices.filter((v) => v === q.answer)).toHaveLength(1)
      if (!q.action) expect(q.choices.length).toBeGreaterThan(1)
      if (q.trap) expect(q.trap).not.toBe(q.answer)
    }
  })
  it('places strong and emerging pupils independently without awarding mastery', () => {
    const low = simulate(false),
      high = simulate(true)
    for (const track of tracks) {
      expect(low.placement[track.name].id).toBe(track.list[0])
      expect(track.list.indexOf(high.placement[track.name].id)).toBeGreaterThan(track.list.length / 2)
      expect(status(high, high.placement[track.name].id).proficient).toBe(false)
    }
    expect(high.run?.closed).toBe(true)
    expect(high.events.every((e) => !e.xp)).toBe(true)
    expect(recommend(low, 200)).not.toBe(recommend(high, 200))
  })
  it('resumes identically and ignores stale or double submissions', () => {
    let m = begin(initial, 'quick', '', 1)
    const key = next(m).key
    m = solve(m)
    expect(next(JSON.parse(JSON.stringify(m)))).toEqual(next(m))
    expect(respond(m, key, '7', false, 0)).toBe(m)
    for (let i = 0; i < 11; i++) m = solve(m)
    expect(answers(m)).toHaveLength(12)
    expect(Object.keys(m.placement)).toHaveLength(3)
    expect(respond(m, 'x', '7', false, 0)).toBe(m)
  })
  it('preserves help through a reload and awards crystals only once', () => {
    let m = begin(initial, 'challenge', 'sum', 100)
    const key = next(m).key
    m = { ...m, run: { ...m.run!, assisted: key } }
    m = solve(JSON.parse(JSON.stringify(m)))
    expect(m.events[0].help).toBe(true)
    expect(m.crystals).toEqual([])
    m = solve(solve(m))
    expect(m.crystals).toEqual(['add'])
    expect(mergeMath(m, m).crystals).toEqual(['add'])
  })
  it('assisted successes cannot skip a skill', () => {
    let m = begin(initial, 'full', '', 1)
    for (let i = 0; i < 35; i++) m = solve(m, true, true, 10 + i)
    expect(m.placement.Arithmetic.id).toBe('sum')
    expect(status(m, 'sum').hits).toBe(0)
  })
  it('requires varied practice and delayed retention, then schedules review', () => {
    let m = begin(initial, 'lesson', 'sum', 10)
    for (let i = 0; i < 6; i++) m = solve(m, true, false, 11 + i)
    expect(status(m, 'sum').proficient).toBe(false)
    m = begin(m, 'lesson', 'sum', day * 8)
    for (let i = 0; i < 4; i++) m = solve(m, true, false, day * 8 + i + 1)
    expect(status(m, 'sum').mastered).toBe(true)
    m = solve(m, false, false, day * 8 + 10)
    expect(status(m, 'sum').label).toBe('Review')
    expect(recommend(m, day * 9)).toBe('sum')
  })
  it('deduplicates concurrent histories and preserves reading records', () => {
    const get = useProgress.getState
    get().clearDevice()
    get().setup('Sam', 'robot')
    get().study('word', 'cat', true)
    const before = get().progress!
    get().updateMath((m) => begin(m, 'lesson', 'sum'))
    get().updateMath((m) => solve(m))
    const after = get().progress!
    expect(after.xp).toBe(before.xp + 4)
    expect(after.tutor).toEqual(before.tutor)
    expect(after.gpcs).toEqual(before.gpcs)
    expect(after.sessionsCompleted).toBe(0)
    expect(mergeProgress(after, before)?.math?.events).toHaveLength(1)
    const other = solve(begin(initial, 'lesson', 'gap'))
    const both = mergeMath(after.math, other)
    expect(mergeMath(both, other).events).toHaveLength(2)
    get().addChild()
    get().setup('Sam', 'monster')
    expect(get().progress?.math).toBeUndefined()
    get().switchChild(before.id)
    expect(get().progress?.math?.events).toHaveLength(1)
    get().resetChild(before.id)
    expect(get().progress?.math).toBeUndefined()
  })
})

import { course, grades, gradeOf } from './course'
import { texts } from './passages'
describe('combined course', () => {
  it('routes all objectives and reading links to playable activities', () => {
    expect(skills.length).toBeGreaterThanOrEqual(600)
    expect(skills.filter((id) => course[id])).toHaveLength(Object.keys(course).length)
    for (const id of skills) expect(grades[gradeOf(id)]).toBeTruthy()
    expect(texts).toHaveLength(grades.length)
    texts.forEach((row, g) => expect(gradeOf(row[6])).toBe(g))
    for (const t of tracks) expect(t.list.map(gradeOf)).toEqual(t.list.map(gradeOf).sort())
  })
  it('preserves mastery evidence beyond the feed and across repeated syncs', () => {
    let m = begin(initial, 'lesson', 'sum', 10)
    for (let i = 0; i < 6; i++) m = solve(m, true, false, 11 + i)
    m = begin(m, 'lesson', 'sum', day * 8)
    for (let i = 0; i < 6; i++) m = solve(m, true, false, day * 8 + i + 1)
    const full = {
      ...initial,
      events: Array.from({ length: 1100 }, (_, i) => ({ ...m.events[0], key: 'other-' + i, id: 'shape', at: day * 10 + i })),
    }
    const merged = mergeMath(m, full)
    expect(merged.events).toHaveLength(1100)
    expect(recommend({...merged,events:[],placement:{'Number sense':{id:'match',at:1}}},day*30)).toBe('sum')
    expect(status(merged, 'sum')).toEqual(status(m, 'sum'))
    expect(status(mergeMath(merged, m), 'sum')).toEqual(status(m, 'sum'))
  })
})

import male from '../../public/audio/male/manifest.json'
import female from '../../public/audio/manifest.json'
import { READS_ALONE } from './course'
import { spokenWords } from '../speech/spoken'
describe('clear questions', () => {
  const each = (id: string, check: (q: ReturnType<typeof generate>) => void) => {
    for (let i = 0; i < 30; i++) for (const q of [generate(id, 8753 * i), generate(id, 8753 * i, true), transfer(id, 8753 * i)]) check(q)
  }
  it('asks in whole sentences, or in one equation', () => {
    for (const id of skills)
      each(id, (q) => {
        expect(q.text).not.toMatch(/ · |[●★▲■✿]/)
        // “1 apples”
        expect(q.text + ' ' + q.hint).not.toMatch(/(?<![\d.,/−-]|\d )\b1 (?!is\b)[a-z]+s\b/)
        if (!q.action && !/^(Count the|Round|Write) /.test(q.text)) expect(q.text).toContain('?')
      })
  })
  it('shows whatever a question points at', () => {
    for (const id of skills)
      each(id, (q) => {
        if (/^Which group|How many (dots|flowers)|^Count the|^What comes next|^How many cents in all/.test(q.text)) expect(q.show ?? q.groups).toBeTruthy()
        if (/this (rectangle|shape)|the (strip|blocks|spinner|circle is)|votes did|^What time is it\?/.test(q.text)) expect(q.model).toBeTruthy()
        for (const [name, things] of Object.entries(q.groups ?? {})) expect(name + things.length).toMatch(/^[AB][1-9]/)
      })
    // The picture is part of these questions, so no turn of a mission may hide it.
    for (const id of ['area', 'corner', 'length', 'graph', 'tens', 'geometry-sides', 'data-graphmore']) {
      let m = begin(initial, 'lesson', id, 1)
      for (let i = 0; i < 6; i++) {
        const now = next(m)
        if (now.id === id && now.question.model) expect(now.diagram).toBe(true)
        m = solve(m)
      }
    }
  })
  it('offers the group with more as the answer', () => {
    for (const id of ['garden-big20', 'garden-little20', 'compare'])
      for (let i = 0; i < 40; i++) {
        const { groups, answer } = generate(id, 977 * i)
        const [a, b] = [groups!.A.length, groups!.B.length]
        expect(answer).toBe(a > b === (id !== 'garden-little20') ? 'A' : 'B')
      }
  })
  it('keeps young children to numbers of their grade', () => {
    for (const id of skills.filter((v) => gradeOf(v) < READS_ALONE)) each(id, (q) => expect(q.text.replaceAll('$10.', '')).not.toMatch(/\d\.\d/))
    for (const id of ['place-digit1', 'place-value1']) each(id, (q) => expect(Number(q.text.match(/\d+/)![0])).toBeLessThan(100))
    expect(gradeOf('add-start5')).toBe(2)
  })
  it('has a recording of every word a young child hears', () => {
    const missing = new Set<string>()
    for (const id of skills.filter((v) => gradeOf(v) < READS_ALONE))
      each(id, (q) => {
        for (const w of spokenWords(q.text + ' ' + q.hint)) if (!(w in female.words) || !(w in male.words)) missing.add(w)
      })
    expect([...missing]).toEqual([])
  })
  it('opens a first check gently and climbs at most two grades at a time', () => {
    let m = begin(initial, 'full', '', 1)
    const best: Record<number, number> = {}
    for (let i = 0; i < 35; i++) {
      const grade = gradeOf(next(m).id)
      if (i < 3) expect(grade).toBeLessThanOrEqual(2)
      if (i >= 7) expect(grade).toBeLessThanOrEqual(best[i % 7] + 2)
      best[i % 7] = Math.max(best[i % 7] ?? 0, grade)
      m = solve(m)
    }
  })
})
