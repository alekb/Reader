import { describe, expect, it } from 'vitest'
import male from '../../public/audio/male/manifest.json'
import { GPC_BY_ID } from '../content/gpcs'
import { createProgress } from '../engine/progress'
import { advanced, ears, placement, sitting } from './cards'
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
      // Next time: the skills not met yet, except for one that was missed.
      let p = child()
      for (const c of first) p = track(p, c.skill, c.skill === 'Irregular spelling' ? c.choices[0] : c.prompt, c !== first[0])
      const then = [...new Set(sitting(p, deck).map((c) => c.skill))]
      expect(then[0]).toBe(first[0].skill)
      expect(then.slice(1).filter((s) => skills.includes(s)).length).toBeLessThanOrEqual(1)
      expect(sitting(p, deck)[0]).toEqual(first[0])
    }
  })
  it('has a recording of everything it says', () => {
    const missing = new Set<string>()
    for (const line of [...all.flatMap(([, l]) => l.lines), ...[...ears, ...advanced, ...placement].flatMap((c) => (c.skill === 'oral' ? [c.why] : [c.prompt, c.why]))])
      for (const { text } of pieces(line)) if (text && !(text in male.phrases)) missing.add(text)
    for (const c of ears) for (const w of c.choices) if (!(w in male.words)) missing.add(w)
    expect([...missing]).toEqual([])
  })
})
