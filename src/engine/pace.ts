/** How long a child takes to answer, for the parent screen and for setting the simulated children (docs/SIMULATION.md). */
import type { Answer } from '../math/engine'
import { AUTOMATIC_MS } from './scheduler'
import type { SessionLog } from './types'

/** Left in the middle of a question: not thinking time. */
export const AWAY_MS = 120000
const NAMES: Record<string, string> = {
  speedSounds: 'Sounds and heart words review',
  oralBlend: 'Blending by ear',
  newSound: 'New sound',
  blend: 'Reading words',
  trickyIntro: 'New heart word',
  sentences: 'Sentences',
}
export interface Pace {
  name: string
  answers: number
  /** Seconds, for right answers: half were quicker. */
  median: number
  /** A quarter were slower than this. */
  slow: number
  /** Share of right answers within the time that counts as automatic. */
  quick: number
  /** Seconds, for wrong answers; null without any. */
  wrong: number | null
}

const at = (list: number[], share: number) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * share))] / 1000
function row(name: string, right: number[], wrong: number[]): Pace[] {
  const own = right.filter((ms) => ms > 0 && ms < AWAY_MS)
  const bad = wrong.filter((ms) => ms > 0 && ms < AWAY_MS)
  if (!own.length) return []
  return [{ name, answers: own.length + bad.length, median: at(own, 0.5), slow: at(own, 0.75), quick: own.filter((ms) => ms <= AUTOMATIC_MS).length / own.length, wrong: bad.length ? at(bad, 0.5) : null }]
}

/** One row for each kind of question answered from `since` on. */
export function paces(sessions: SessionLog[], math: Answer[], since: number): Pace[] {
  const steps = sessions.filter((s) => s.startedAt >= since).flatMap((s) => s.steps)
  const own = math.filter((e) => e.at >= since && e.mode === 'lesson' && !e.help)
  return [
    ...Object.entries(NAMES).flatMap(([kind, name]) => {
      const mine = steps.filter((s) => s.kind === kind)
      return row(name, mine.flatMap((s) => s.right ?? []), mine.flatMap((s) => s.wrong ?? []))
    }),
    ...row('Math missions', own.filter((e) => e.right).map((e) => e.ms), own.filter((e) => !e.right).map((e) => e.ms)),
  ]
}
