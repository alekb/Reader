/**
 * What a simulated child really knows, hidden from the app. Not part of the app.
 *
 * Memory follows the forgetting curve used by modern flashcard schedulers: recall falls to
 * 90% after `stability` days, and a successful recall strengthens it more the harder it was.
 * The numbers are assumptions, not measurements of real children: see docs/SIMULATION.md.
 */
const DAY = 86400000

export interface Traits {
  /** 1 is typical; 0.5 learns and remembers half as well. */
  learns: number
  /** Milliseconds to answer something very familiar is about half of this. */
  pace: number
  /** Chance of a wrong tap on something known. */
  slips: number
  /** How well the child pushes sounds together into a word, 0 to 1. */
  blending: number
  /** How much a recall strengthens a memory. 1 is the usual guess; less checks that a finding does not hang on it. */
  memory?: number
}

interface Trace {
  stability: number
  last: number
  reps: number
}

/** Seeded, so that a run can be repeated exactly. */
export function random(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const normal = (rnd: () => number) => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())

export class Mind {
  readonly traces: Record<string, Trace> = {}
  blending: number
  readonly traits: Traits
  readonly rnd: () => number
  constructor(traits: Traits, rnd: () => number) {
    this.traits = traits
    this.rnd = rnd
    this.blending = traits.blending
  }
  /** Something known well before the app was opened. */
  already(id: string, now: number) {
    this.traces[id] = { stability: 200, last: now, reps: 40 }
  }
  knows(id: string, now: number): number {
    const t = this.traces[id]
    return t ? 1 / (1 + Math.max(0, now - t.last) / DAY / (9 * t.stability)) : 0
  }
  /** Shown or explained: a new memory, or a faded one refreshed. */
  taught(id: string, now: number) {
    const t = this.traces[id]
    if (!t) this.traces[id] = { stability: 0.5 * this.traits.learns, last: now, reps: 1 }
    else if (this.knows(id, now) < 0.9) this.practiced(id, now, false)
  }
  /** One try, with the right answer shown after a miss. `weight` is less than 1 when it was only part of the task. */
  practiced(id: string, now: number, recalled: boolean, weight = 1) {
    const t = this.traces[id]
    if (!t) return this.taught(id, now)
    const faded = 1 - this.knows(id, now)
    if (recalled) t.stability *= 1 + weight * this.traits.learns * (this.traits.memory ?? 1) * t.stability ** -0.15 * (0.04 + 6 * (Math.exp(1.5 * faded) - 1))
    else t.stability = Math.max(0.3 * this.traits.learns, t.stability * (1 - 0.5 * weight))
    t.stability = Math.min(400, t.stability)
    t.last = now
    t.reps += weight
  }
  /** Blending grows with practice, whatever the letters. */
  blended() {
    this.blending += 0.012 * this.traits.learns * (1 - this.blending)
  }
  /** An answer, given how likely the child is to know it and how many cards there are. */
  answers(known: number, options: number): { right: boolean; recalled: boolean } {
    const recalled = this.rnd() < known
    return { recalled, right: recalled ? this.rnd() > this.traits.slips : this.rnd() < 1 / options }
  }
  /** Time to answer: quicker with practice, slower when unsure. */
  takes(id: string, recalled: boolean): number {
    const reps = this.traces[id]?.reps ?? 0
    return this.traits.pace * (0.55 + 1.6 * Math.exp(-reps / 12)) * (recalled ? 1 : 1.3) * Math.exp(0.3 * normal(this.rnd))
  }
}
