import { expect, it } from 'vitest'
import { books, support, littleBooks } from './books'
import { ride, train } from './train'
import { GPCS } from '../content/gpcs'
import { TRICKY_WORDS } from '../content/trickyWords'
import { createProgress } from '../engine/progress'
import { newItem } from '../engine/scheduler'
import { mergeProgress } from '../firebase/sync'
import { compareReading, evidence, hintFor, priority, track } from './learning'
import { buildLesson } from '../engine/lessonBuilder'
const learner = () => createProgress('Test', 'robot', 1)
it('checks every book and identifies all scaffolded words', () => {
  expect(books).toHaveLength(100)
  expect(new Set(books.map((b) => b.title)).size).toBe(100)
  const p = learner()
  for (const b of books) {
    expect(b.pages.length, b.title).toBeGreaterThanOrEqual(3)
    expect(b.answer).not.toBe(b.other)
    expect(b.pages[0]).not.toBe(b.pages.at(-1))
    expect(b.question).toMatch(/\?$/)
    expect(support(b, p)).toEqual(b.words)
  }
  for (const b of littleBooks) {
    expect(b.answer.toLowerCase(), b.title).not.toBe(b.other.toLowerCase())
    expect(b.pages[0], b.title).not.toBe(b.pages.at(-1))
  }
  const known = { ...newItem(1), correct: 1 }
  for (const g of GPCS) p.gpcs[g.id] = known
  for (const t of TRICKY_WORDS) p.tricky[t.word] = known
  p.currentGroup = 16
  const total = books.filter((b) => !support(b, p).length).length
  expect([...new Set(littleBooks.flatMap((b) => support(b, p)))]).toEqual([])
  expect(total).toBeGreaterThan(0)
})
it('counts phonemes, including multi-letter graphemes', () => {
  expect(new Set(train.map(([w]) => w)).size).toBe(train.length)
  expect(train.length).toBeGreaterThanOrEqual(60)
  for (const [word, sounds] of train) {
    expect(sounds.length, word).toBeLessThanOrEqual(6)
    expect(sounds.some((id) => id === 'x' || id === 'qu'), word).toBe(false)
  }
  expect(train.find(([w]) => w === 'ship')?.[1]).toHaveLength(3)
  expect(train.find(([w]) => w === 'cake')?.[1]).toHaveLength(3)
})
it('starts a ride with words that were missed, then new ones, and keeps short words first', () => {
  let p = learner()
  for (const [word] of train.slice(0, 40)) p = track(p, 'Segmentation', word, true)
  p = track(p, 'Segmentation', 'cat', false)
  const words = ride(p, 10)
  expect(words.map(([w]) => w)).toContain('cat')
  expect(words.filter(([w]) => train.findIndex(([v]) => v === w) >= 40)).toHaveLength(9)
  const sizes = words.map(([, s]) => s.length)
  expect(sizes).toEqual([...sizes].sort())
})
it('never treats uncertain voice matches as evidence', () => {
  expect(compareReading('Pat sat.', -3)).toContain('not sure')
  expect(compareReading('Pat sat.', -1)).toContain('sounded right')
  expect(compareReading('the mat', 1)).toContain('mat')
  expect(hintFor('bat', 'dat')).toContain('b and d')
  expect(hintFor('ship', 'sip')).toContain('together')
})
it('separates help, multiple days, recall and practice priority', () => {
  let p = learner()
  for (let i = 0; i < 5; i++) p = track(p, 'word', 'mat', true, 0, 0, '', i + 1)
  expect(evidence(p.tutor!.events).secure).toBe(false)
  p = track(p, 'word', 'mat', true, 1)
  expect(evidence(p.tutor!.events).assisted).toBe(1)
  p = track(p, 'word', 'mat', true, 0, 0, '', 864000000)
  expect(evidence(p.tutor!.events)).toMatchObject({ secure: true, retained: true })
  p = track(p, 'word', 'map', false)
  expect(priority(p, 'word', 'map')).toBeGreaterThan(priority(p, 'word', 'mat'))
})
it('merges repeated sync without duplicating evidence', () => {
  const a = track(learner(), 'oral', 'cat', true)
  const b = track(a, 'word', 'dog', false)
  const c = track(a, 'word', 'ship', true)
  expect(mergeProgress(mergeProgress(b, c), c)?.tutor?.events).toHaveLength(3)
})
it('prioritizes missed sounds in scheduled review', () => {
  const p = track(learner(), 'gpc', 't', false)
  for (const id of ['s', 'a', 't', 'p']) p.gpcs[id] = newItem(1)
  const step = buildLesson(p, { now: 5000 }).steps[0]
  expect(step.kind === 'speedSounds' && step.items[0].id).toBe('t')
})
