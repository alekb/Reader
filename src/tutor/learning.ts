import type { Progress } from '../engine/types'
import { WORD_BY_TEXT } from '../content/words'
import { GPC_BY_ID } from '../content/gpcs'
import { inDeck } from './cards'

export type Attempt = { key: string; skill: string; item: string; at: number; correct: boolean; hints: number; ms: number; error: string }
/** One run of the starting-island check, for the parent report. */
export type Check = { at: number; start: string; answers: { ask: string; want: string; gave: string; right: boolean; again: number }[]; /** Sounds found to be known. Absent when only the first part was given. */ known?: string[] }
export const CHECKS = 5
export type Tutor = { /** The latest starting-island checks, oldest first. */ checks?: Check[]; events: Attempt[]; books: number[]; awards: string[]; goal?: number; placement?: string; changed?: number; /** Reading lessons watched or skipped. */ learned?: string[]; /** When each kind of reading question was last practiced: always later than the others, even if the clock was wrong. Outlives the events, which are capped. */ last?: Record<string, number> }
export const empty: Tutor = { events: [], books: [], awards: [] }
export const labels: Record<string, string> = {
  gpc: 'Letter sounds',
  letterName: 'Letter names',
  word: 'Word recognition',
  transfer: 'Unfamiliar decoding',
  oral: 'Oral blending',
  tricky: 'Heart words',
  build: 'Word building',
  sentence: 'Sentence meaning',
  trace: 'Guided tracing',
  spelling: 'Dictation',
  fluency: 'Adult-confirmed reading',
  writing: 'Handwriting review',
  listening: 'Listening comprehension',
  passage: 'Reading comprehension across subjects',
}
export function hintFor(target: string, pick: string) {
  const a = target.toLowerCase(),
    b = pick.toLowerCase()
  if (!b || a === b) return ''
  if (a.replaceAll('b', 'd') === b.replaceAll('b', 'd')) return 'Compare b and d. The tall line comes first in b and last in d.'
  const sounds = WORD_BY_TEXT[a]?.gpcs
  const other = WORD_BY_TEXT[b]?.gpcs
  if (!sounds || !other)
    return GPC_BY_ID[a] ? 'Listen for the sound in ' + GPC_BY_ID[a].keyword + '.' : 'Say each sound slowly. Slide the sounds together.'
  const i = sounds.findIndex((v, j) => v !== other[j])
  if (i < 0) return 'Check the end. Did an extra sound sneak in?'
  const unit = GPC_BY_ID[sounds[i]]
  if (unit && unit.grapheme.length > 1) return 'Keep ' + unit.grapheme + ' together. It makes one sound.'
  if (unit?.vowel) return 'Listen to the vowel in ' + unit.keyword + '. Try that vowel here.'
  if (i === sounds.length - 1) return 'Listen all the way to the final sound.'
  if (i === 0 && WORD_BY_TEXT[a].blends) return 'Say both starting sounds without a gap.'
  return 'Point to the first sound. Slide it into the next one.'
}
export function evidence(events: Attempt[]) {
  const independent = events.filter((e) => !e.hints)
  const hits = independent.filter((e) => e.correct)
  const rate = independent.length ? hits.length / independent.length : 0
  const days = new Set(hits.map((e) => new Date(e.at).toDateString())).size
  const retained = hits.some((e) => hits.some((h) => h.item === e.item && e.at - h.at >= 7 * 86400000))
  return {
    rate,
    days,
    retained,
    hits: hits.length,
    n: independent.length,
    assisted: events.length - independent.length,
    secure: independent.length >= 5 && rate >= 0.85 && days >= 2,
  }
}
export function priority(p: Progress, skill: string, item: string) {
  const recent = p.tutor?.events.filter((e) => e.skill === skill && e.item === item).slice(-4) ?? []
  return recent.reduce((n, e) => n * 0.5 + (e.hints ? 2 : e.correct ? -1 : 3), 0)
}
const latest = (a: Record<string, number> = {}, b: Record<string, number> = {}) =>
  Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, Math.max(a[k] ?? 0, b[k] ?? 0)]))
export function mergeTutor(a?: Tutor, b?: Tutor): Tutor {
  const x = a ?? empty,
    y = b ?? empty
  return {
    ...((x.changed ?? 0) >= (y.changed ?? 0) ? x : y),
    events: [...new Map([...x.events, ...y.events].map((e) => [e.key, e])).values()].sort((u, v) => u.at - v.at).slice(-900),
    books: [...new Set([...x.books, ...y.books])],
    awards: [...new Set([...x.awards, ...y.awards])],
    ...(x.checks || y.checks ? { checks: [...new Map([...(x.checks ?? []), ...(y.checks ?? [])].map((c) => [c.at, c])).values()].sort((u, v) => u.at - v.at).slice(-CHECKS) } : {}),
    ...(x.learned || y.learned ? { learned: [...new Set([...(x.learned ?? []), ...(y.learned ?? [])])] } : {}),
    ...(x.last || y.last ? { last: latest(x.last, y.last) } : {}),
  }
}
export function track(p: Progress, skill: string, item: string, correct: boolean, hints = 0, ms = 0, error = '', at = Date.now()): Progress {
  const t = p.tutor ?? empty
  const e = { skill, item, correct, hints, ms, error, at, key: at + '-' + Math.random().toString(36).slice(2) }
  const events = [...t.events, e].slice(-900)
  const awards = new Set(t.awards)
  if (Object.values(p.gpcs).filter((g) => g.box >= 2).length >= 5) awards.add('🐣 Sound keeper')
  if (new Set(events.filter((v) => v.skill === 'word' && v.correct && !v.hints).map((v) => v.item)).size >= 25) awards.add('🍎 Word orchard')
  const past = events.filter((v) => v.skill === skill && v.item === item)
  if (correct && !hints && past.some((v) => v.correct && !v.hints && at - v.at >= 604800000)) awards.add('💎 A week remembered')
  if (correct && !hints && past.some((v) => !v.correct)) awards.add('🏅 Perseverance')
  return { ...p, updatedAt: at, tutor: { ...t, events, awards: [...awards], ...(inDeck(skill, item) ? { last: { ...t.last, [skill]: Math.max(at, 1 + Math.max(0, ...Object.values(t.last ?? {}))) } } : {}) } }
}
// Negative statuses mirror ReadingMatch. No recognition result changes mastery.
export function compareReading(expected: string, position: number) {
  if (position === -1) return 'That sounded right! Read it once more with expression.'
  if (position === -2) return 'Let’s point to each word and read together.'
  const word = expected.toLowerCase().match(/[a-z']+/g)?.[position]
  if (!word) return 'I’m not sure what I heard. Try again or read with an adult.'
  return 'Let’s check “' + word + '” together. Point to each sound, then blend.'
}
