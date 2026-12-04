/**
 * Guided tracing: the child writes a letter stroke by stroke, starting at each
 * stroke's start and going the right way. Progress along a stroke is measured
 * as distance along its path, and only moves forward when the finger is close
 * to the path just ahead of it. Starting elsewhere, going backwards or leaving
 * the track resets the stroke.
 *
 * Distances are in the writing area's units (see content/strokes.ts); the
 * screen passes in its finger-sized tolerances converted to those units.
 */
import type { Pt } from '../../content/strokes'

export interface StrokePath {
  pts: Pt[]
  /** Distance along the path at each point. */
  cum: number[]
  len: number
}

export function makePath(pts: Pt[]): StrokePath {
  const cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y))
  return { pts, cum, len: cum[cum.length - 1] }
}

/** The point `s` along the path. */
export function pointAt(path: StrokePath, s: number): Pt {
  const { pts, cum } = path
  if (s <= 0 || pts.length === 1) return pts[0]
  for (let i = 1; i < pts.length; i++) {
    if (cum[i] >= s) {
      const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1)
      return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t }
    }
  }
  return pts[pts.length - 1]
}

/** The path from its start to `s`, for drawing the ink. */
export function pathUpTo(path: StrokePath, s: number): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i < path.pts.length && path.cum[i] < s; i++) out.push(path.pts[i])
  out.push(pointAt(path, s))
  return out
}

/**
 * The point of the path between `s0` and `s1` that best matches `p`: within `tol` of it, and
 * not far ahead. `d` is Infinity when no point of the window is within `tol`.
 */
function bestMatch(path: StrokePath, p: Pt, s0: number, s1: number, from: number, tol: number): { s: number; d: number } {
  let best = { s: from, d: Infinity }
  let bestScore = Infinity
  const { pts, cum } = path
  for (let i = 1; i < pts.length; i++) {
    if (cum[i] < s0 || cum[i - 1] > s1) continue
    const a = pts[i - 1]
    const b = pts[i]
    const dx = b.x - a.x
    const dy = b.y - a.y
    const l2 = dx * dx + dy * dy
    let t = l2 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2 : 0
    t = Math.max(0, Math.min(1, t))
    let s = cum[i - 1] + t * (cum[i] - cum[i - 1])
    s = Math.max(s0, Math.min(s1, s))
    const q = pointAt(path, s)
    const d = Math.hypot(p.x - q.x, p.y - q.y)
    if (d > tol) continue
    // Where a stroke goes back over itself (up and down the stem of "a") both passes are
    // equally close: prefer the nearer one along the path.
    const score = d + 0.1 * Math.max(0, s - from)
    if (score < bestScore) {
      bestScore = score
      best = { s, d }
    }
  }
  return best
}

export interface Tolerance {
  /** How far from the path the finger may stray. */
  track: number
  /** How close to the green dot the finger must come down. */
  start: number
}

/** The most one finger step may move progress ahead along the path. */
const AHEAD = 30
/** Finger movement is checked in steps this small, so a fast swipe cannot jump a corner. */
const SUBSTEP = 2
/** Resets on one stroke before the demonstration plays again, and before the app finishes the stroke itself. */
export const DEMO_AFTER = 3
export const HELP_AFTER = 5

export type TraceEvent =
  | { type: 'none' }
  | { type: 'progress' }
  | { type: 'stroke-done' }
  | { type: 'letter-done' }
  /** The stroke was reset: `cue` says why; `demo` / `helped` when the mistakes reach DEMO_AFTER / HELP_AFTER. */
  | { type: 'reset'; cue: 'start' | 'arrow'; demo: boolean; helped: boolean }

export class Tracer {
  readonly paths: StrokePath[]
  /** The stroke being written. Equal to paths.length when the letter is done. */
  index = 0
  /** Distance along the current stroke. */
  progress = 0
  /** Resets on the current stroke. */
  mistakes = 0
  /** No stroke was reset. */
  clean = true
  /** The app finished at least one stroke for the child. */
  helped = false
  private finger: Pt | null = null
  private tol: Tolerance
  /** How far behind progress the finger may be after a jump at a corner. */
  private slack = 0

  constructor(strokes: Pt[][], tol: Tolerance) {
    this.paths = strokes.map(makePath)
    this.tol = tol
  }

  setTolerance(tol: Tolerance) {
    this.tol = tol
  }

  get done() {
    return this.index >= this.paths.length
  }
  get current(): StrokePath | null {
    return this.paths[this.index] ?? null
  }
  /** Where the next touch must come down: the stroke's start, or where the finger lifted. */
  get resumePoint(): Pt | null {
    return this.current ? pointAt(this.current, this.progress) : null
  }

  down(p: Pt): TraceEvent {
    const path = this.current
    if (!path) return { type: 'none' }
    const near = (q: Pt) => Math.hypot(p.x - q.x, p.y - q.y) <= this.tol.start
    // Carry on from where the finger lifted (which may be just behind progress, after a corner).
    if (near(pointAt(path, this.progress)) || bestMatch(path, p, this.progress - 3 - this.slack, this.progress, this.progress, this.tol.start).d <= this.tol.start) {
      this.finger = p
    } else if (this.progress > 0 && near(path.pts[0])) {
      // Starting the stroke over from its green dot is fine too.
      this.progress = 0
      this.slack = 0
      this.finger = p
    } else {
      return this.reset('start')
    }
    // A dot is written with a tap.
    if (path.len === 0) return this.finishStroke()
    return { type: 'progress' }
  }

  move(p: Pt): TraceEvent {
    const path = this.current
    if (!path || !this.finger) return { type: 'none' }
    const from = this.finger
    const n = Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / SUBSTEP))
    const before = this.progress
    const stepLen = Math.hypot(p.x - from.x, p.y - from.y) / n
    for (let k = 1; k <= n; k++) {
      const q = { x: from.x + ((p.x - from.x) * k) / n, y: from.y + ((p.y - from.y) * k) / n }
      const m = bestMatch(path, q, this.progress - 3 - this.slack, this.progress + AHEAD, this.progress, this.tol.track)
      if (m.d > this.tol.track) return this.reset('arrow')
      if (m.s > this.progress) {
        // A jump well ahead of the finger: at a sharp corner (the bottom of a V) a finger running
        // inside the letter is near both sides at once. Let it carry on into the corner; the
        // allowance runs out as progress moves on normally after the corner.
        const excess = m.s - this.progress - 3 - 2.5 * stepLen
        this.slack = excess > 0 ? Math.min(AHEAD, Math.max(this.slack, excess)) : Math.max(0, this.slack - (m.s - this.progress))
        this.progress = m.s
      }
      // A finger running a little to one side ends up to a track's width short of the end.
      const end = path.pts[path.pts.length - 1]
      const atEnd = this.progress >= path.len - AHEAD && Math.hypot(q.x - end.x, q.y - end.y) <= this.tol.track
      if (atEnd || this.progress >= path.len - Math.min(this.tol.track, path.len * 0.5)) return this.finishStroke()
    }
    this.finger = p
    return this.progress > before ? { type: 'progress' } : { type: 'none' }
  }

  up() {
    this.finger = null
  }

  /** Finish the current stroke for the child (after HELP_AFTER resets). */
  help(): TraceEvent {
    this.helped = true
    return this.finishStroke()
  }

  /** Start the letter again from its first stroke, keeping what is known about mistakes. */
  restart() {
    this.index = 0
    this.progress = 0
    this.slack = 0
    this.mistakes = 0
    this.finger = null
  }

  private finishStroke(): TraceEvent {
    this.index++
    this.progress = 0
    this.slack = 0
    this.mistakes = 0
    this.finger = null
    return this.done ? { type: 'letter-done' } : { type: 'stroke-done' }
  }

  private reset(cue: 'start' | 'arrow'): TraceEvent {
    this.progress = 0
    this.slack = 0
    this.finger = null
    this.mistakes++
    this.clean = false
    return { type: 'reset', cue, demo: this.mistakes === DEMO_AFTER, helped: this.mistakes >= HELP_AFTER }
  }
}
