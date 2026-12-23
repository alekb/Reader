/**
 * What math and the reading tutor say aloud, for `npm run audio`. Not part of the app.
 *
 * Math questions carry random numbers, so there are far too many to record whole.
 * The youngest grades' fixed questions get a studio clip each; the rest up to
 * READS_ALONE is covered word by word, which the app uses when the device has no
 * voice. Children on harder math can read, so it relies on the device voice alone.
 */
import { gradeOf, READS_ALONE } from '../math/course'
import { generate, skills, transfer } from '../math/curriculum'
import { correction } from '../math/engine'
import { lessonFor, lessons, type Topic } from '../math/lessons'
import { STICKERS } from '../content/stickers'
import { books, littleBooks } from '../tutor/books'
import { advanced, ears, placement } from '../tutor/cards'
import { lessons as readingLessons, pieces } from '../tutor/lessons'
import { NUMBER_WORDS, readable, spokenWords } from './spoken'

const SEEDS = 200
/** Kindergarten and below: children who cannot read the question for themselves yet. */
const YOUNGEST = 1
const MOST_VERSIONS = 24
const EMOJI = /\p{Extended_Pictographic}/u

export function clipList(): { phrases: string[]; words: string[] } {
  const phrases = new Set<string>()
  const words = new Set([...NUMBER_WORDS, 'o'])
  const learn = (text: string) => spokenWords(text).forEach((w) => words.add(w))
  learn('The answer is. The answer is the. Bongo is not right.')
  for (const id of skills) {
    if (gradeOf(id) >= READS_ALONE) continue
    learn(correction(id) ?? '')
    const versions = new Set<string>()
    const hints = new Set<string>()
    for (let i = 0; i < SEEDS; i++) {
      const seed = i * 7919
      for (const q of [generate(id, seed), generate(id, seed, true)]) {
        versions.add(q.text)
        hints.add(q.hint)
        learn(q.text + ' ' + q.hint + ' ' + q.explain)
      }
      learn(transfer(id, seed).text)
    }
    if (gradeOf(id) > YOUNGEST) continue
    const spoken = new Set([...versions].filter((t) => !EMOJI.test(t)).map(readable))
    for (const t of [...(spoken.size <= MOST_VERSIONS ? spoken : []), ...[...hints].map(readable)]) phrases.add(t)
  }
  // Short lessons are fixed lines, so each gets a clip, whatever the grade below READS_ALONE.
  for (const topic of new Set<Topic>(skills.filter((id) => gradeOf(id) < READS_ALONE).map(lessonFor)))
    for (const line of lessons[topic].lines) {
      phrases.add(readable(line))
      learn(line)
    }
  // Reading lessons and questions, cut around the pure sounds in them. The answers in Sound Garden are heard too.
  const lines = Object.values(readingLessons).flatMap((l) => l.lines)
  for (const c of [...ears, ...advanced, ...placement]) {
    if (c.skill !== 'oral') lines.push(c.prompt)
    lines.push(c.why)
    if (c.audio) learn(c.choices.join(' '))
  }
  for (const { text } of lines.flatMap(pieces))
    if (text) {
      phrases.add(text)
      learn(text)
    }
  for (const b of [...books, ...littleBooks]) learn([...b.pages, b.question, b.answer, b.other].join(' '))
  // Named when tapped, so each needs a clip of its own ("ice cream").
  for (const s of STICKERS) words.add(s.name.toLowerCase())
  return { phrases: [...phrases], words: [...words] }
}
