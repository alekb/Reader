/**
 * How the game talks to its characters. Activities announce what the child just
 * did with `cue()`; the stage turns that into acting. `lookAt()` moves every
 * character's eyes, and touches on the screen do the same.
 */
import { CHARACTERS, type CharacterBase } from '../content/characters'

/** Things a buddy can act out, with how long each lasts in ms. */
export const ACTS = {
  walk: 750,
  cheer: 1100,
  oops: 1300,
  wave: 1400,
  point: 2000,
  listen: 1500,
  nod: 700,
  giggle: 900,
  highfive: 800,
} as const
export type Act = keyof typeof ACTS

export type CueKind =
  /** A correct answer. */
  | 'right'
  /** A first miss: encourage, never scold. */
  | 'wrong'
  /** The answer was shown and it is the child's turn: point at it. */
  | 'retry'
  /** Something was handed over without a verdict (a sound tile, a skill check answer). */
  | 'give'
  /** The child asked to hear something. */
  | 'help'
export interface Cue {
  kind: CueKind
  /** The tile that was tapped. What it shows flies over to the buddy. */
  from?: Element | null
}

const listeners = new Set<(cue: Cue) => void>()
export function cue(kind: CueKind, from?: Element | null) {
  listeners.forEach((fn) => fn({ kind, from }))
}
export function onCue(fn: (cue: Cue) => void): () => void {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}

/** Where everyone is looking, in screen pixels, until a moment in time. */
export const gaze = { x: 0, y: 0, until: 0 }
export function lookAt(x: number, y: number, ms = 1800) {
  gaze.x = x
  gaze.y = y
  gaze.until = performance.now() + ms
}
export function lookAtElement(el: Element, ms?: number) {
  const r = el.getBoundingClientRect()
  lookAt(r.left + r.width / 2, r.top + r.height / 2, ms)
}

/** The friend who tags along: never the child's own buddy, and a different one on each island. */
export function friendOf(base: CharacterBase, turn: number) {
  const others = CHARACTERS.filter((c) => c.base !== base)
  return others[Math.abs(turn) % others.length]
}
