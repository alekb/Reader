import { describe, expect, it } from 'vitest'
import male from '../../public/audio/male/manifest.json'
import { GPC_BY_ID } from '../content/gpcs'
import { createProgress } from '../engine/progress'
import { advanced, ears, pictureOf, placement, sitting } from './cards'
import { empty, mergeTutor, track } from './learning'
import { firstTime, lessonForSkill, lessonForSound, lessons, pieces, type ReadingLesson } from './lessons'

const all = Object.entries(lessons) as [keyof typeof lessons, ReadingLesson][]
const child = () => createProgress('Sam', 'dragon', 1)
const decks = [ears, advanced]

describe('reading lessons', () => {
  it('stays short, with sounds the app knows', () => {
    for (const [topic, { lines }] of all) {
      expect(lines.length, topic).toBeGreaterThan(2)
      expect(lines.length, topic).toBeLessThanOrEqual(4)
      for (const line of lines) {
        expect(line.length, line).toBeLessThanOrEqual(80)
        for (const { sound } of pieces(line)) if (sound) expect(GPC_BY_ID[sound], line).toBeTruthy()
      }
    }
  })
  it('belongs to a kind of question or a new sound', () => {
    const used = new Set([...decks.flat().map((c) => lessonForSkill(c.skill)), lessonForSkill('Segmentation'), ...Object.keys(GPC_BY_ID).map(lessonForSound)])
    used.delete(undefined)
    expect([...used].sort()).toEqual(all.map(([topic]) => topic).sort())
    for (const c of decks.flat()) expect(lessonForSkill(c.skill), c.skill).toBeTruthy()
  })
  it('does not give away the answer to a question that follows it', () => {
    for (const c of advanced) {
      const said = lessons[lessonForSkill(c.skill)!].lines.join(' ').toLowerCase()
      if (/^[a-z]+$/.test(c.choices[0])) expect(said.split(/\W+/), c.prompt).not.toContain(c.choices[0])
    }
  })
  it('opens once, and not for a child who already knows', () => {
    const p = child()
    expect(firstTime(p, 'rhyme')).toBe(true)
    expect(firstTime(p, 'order')).toBe(false)
    expect(firstTime({ ...p, tutor: { ...empty, learned: ['rhyme'] } }, 'rhyme')).toBe(false)
    expect(firstTime(track(p, 'Rhyme', 'x', true), 'rhyme')).toBe(false)
    expect(firstTime(track(p, 'Rhyme', 'x', true, 1), 'rhyme')).toBe(true)
    expect(firstTime(track(p, 'Rhyme', 'x', false), 'rhyme')).toBe(true)
    expect(firstTime({ ...p, gpcs: { a_e: {} as never } }, 'magic')).toBe(false)
  })
  it('is remembered from both devices', () => {
    expect(mergeTutor({ ...empty, learned: ['rhyme'] }, { ...empty, learned: ['first', 'rhyme'] }).learned).toEqual(['rhyme', 'first'])
    expect('learned' in mergeTutor(empty, empty)).toBe(false)
  })
  it('says the sounds between the words', () => {
    expect(pieces('Sock starts with [s] too.')).toEqual([{ text: 'Sock starts with' }, { sound: 's' }, { text: 'too.' }])
    expect(pieces('The last sound is [s].')).toEqual([{ text: 'The last sound is' }, { sound: 's' }])
  })
})
describe('reading questions', () => {
  it('has at least four for each skill, all different', () => {
    for (const deck of decks) {
      for (const skill of new Set(deck.map((c) => c.skill))) expect(deck.filter((c) => c.skill === skill).length, skill).toBeGreaterThanOrEqual(4)
      expect(new Set(deck.map((c) => c.skill + c.prompt)).size).toBe(deck.length)
      for (const c of deck) expect(new Set(c.choices).size, c.prompt).toBe(3)
    }
  })
  it('keeps to a few skills at a time, starting with what was hard', () => {
    for (const deck of decks) {
      const first = sitting(child(), deck)
      const skills = [...new Set(first.map((c) => c.skill))]
      expect(first).toHaveLength(12)
      expect(skills).toEqual([...new Set(deck.map((c) => c.skill))].slice(0, 4))
      // Next time: the one that was missed, then the skills not met yet.
      let p = child()
      for (const c of first) p = track(p, c.skill, c.skill === 'Irregular spelling' ? c.choices[0] : c.prompt, c !== first[0])
      const then = [...new Set(sitting(p, deck).map((c) => c.skill))]
      expect(then[0]).toBe(first[0].skill)
      expect(then.slice(1).filter((s) => skills.includes(s)).length).toBeLessThanOrEqual(1)
      expect(sitting(p, deck)[0]).toEqual(first[0])
    }
  })
  it('comes round to every skill, whatever the child does', () => {
    for (const deck of decks)
      for (const [right, hints] of [[true, 0], [true, 1], [false, 0], [false, 1]] as const) {
        const all = new Set(deck.map((c) => c.skill))
        const seen = Object.fromEntries([...all].map((s) => [s, 0]))
        let p = child()
        // Books are saved under Sequencing too.
        for (let i = 0; i < 25; i++) p = track(p, 'Sequencing', 'Book ' + i, true, 0, 0, '', i)
        for (let n = 0; n < 24; n++) {
          const cards = sitting(p, deck)
          for (const s of new Set(cards.map((c) => c.skill))) seen[s]++
          cards.forEach((c, i) => (p = track(p, c.skill, c.skill === 'Irregular spelling' ? c.choices[0] : c.prompt, right, hints, 0, '', 1000 * (n + 1) + i)))
        }
        const fair = (24 * 4) / all.size
        for (const [skill, times] of Object.entries(seen)) {
          expect(times, skill).toBeGreaterThanOrEqual(fair * 0.5)
          expect(times, skill).toBeLessThanOrEqual(fair * 2)
        }
      }
  })
  it('still comes round when phonics practice fills the history in between', () => {
    for (const deck of decks)
      for (const between of [300, 900]) {
        const names = new Set(deck.map((c) => c.skill))
        const seen = new Set<string>()
        let p = child()
        for (let n = 1; n <= Math.ceil(names.size / 4); n++) {
          sitting(p, deck).forEach((c, i) => {
            seen.add(c.skill)
            p = track(p, c.skill, c.skill === 'Irregular spelling' ? c.choices[0] : c.prompt, true, 0, 0, '', 10000 * n + i)
          })
          const filler = Array.from({ length: between }, (_, i) => ({ key: n + '-' + i, skill: 'gpc', item: 's', at: 10000 * n + 100 + i, correct: true, hints: 0, ms: 0, error: '' }))
          p = { ...p, tutor: mergeTutor(p.tutor, { ...empty, events: filler }) }
        }
        expect([...seen].sort()).toEqual([...names].sort())
      }
  })
  it('still takes turns on a tablet with the wrong date', () => {
    const year = 365 * 86400000
    for (const deck of decks)
      for (const when of [(n: number) => (n < 10 ? year * 50 : year * 48), (n: number) => (n === 3 ? year * 60 : year * 50)]) {
        const names = new Set(deck.map((c) => c.skill))
        const seen = Object.fromEntries([...names].map((s) => [s, 0]))
        let p = child()
        for (let n = 0; n < 40; n++)
          sitting(p, deck).forEach((c, i) => {
            if (n >= 10) seen[c.skill]++
            p = track(p, c.skill, c.skill === 'Irregular spelling' ? c.choices[0] : c.prompt, true, 0, 0, '', when(n) + n * 60000 + i)
          })
        const fair = (30 * 12) / names.size
        for (const [skill, times] of Object.entries(seen)) expect(Math.abs(times - fair), skill).toBeLessThanOrEqual(fair * 0.35)
      }
  })
  it('keeps the latest practice from both devices', () => {
    expect(mergeTutor({ ...empty, last: { Rhyme: 5, Deletion: 1 } }, { ...empty, last: { Rhyme: 3, Inference: 2 } }).last).toEqual({ Rhyme: 5, Deletion: 1, Inference: 2 })
    expect('last' in mergeTutor(empty, empty)).toBe(false)
    expect(track(child(), 'Sequencing', 'A book', true).tutor!.last).toBeUndefined()
  })
  const spoken = [...ears, ...placement].filter((c) => c.audio)
  it('shows a different picture for every spoken answer', () => {
    for (const c of spoken) {
      const shown = c.choices.map(pictureOf)
      expect(shown.every(Boolean), c.prompt).toBe(true)
      expect(new Set(shown).size, c.prompt).toBe(3)
    }
  })
  it('has a recording of everything it says', () => {
    const missing = new Set<string>()
    for (const line of [...all.flatMap(([, l]) => l.lines), ...[...ears, ...advanced, ...placement].flatMap((c) => [c.prompt, c.why])])
      for (const { text, sound } of pieces(line)) {
        if (text && !(text in male.phrases)) missing.add(text)
        if (sound && !(sound in male.sounds)) missing.add(sound)
      }
    for (const c of spoken) for (const w of c.choices) if (!(w in male.words)) missing.add(w)
    expect([...missing]).toEqual([])
  })
})
