/**
 * Gold coins: what a parent trades for real rewards. Stars come from every answer;
 * coins only from progress, and each kind of progress pays once, so going back to
 * easy work earns none.
 */
import { gradeOf } from '../math/course'
import { initial, skillsDone, status, tracks, type MathData } from '../math/engine'
import { dayKey } from './scheduler'
import type { Progress } from './types'

export const COINS = { lesson: 2, skill: 2, island: 10 }
/** Stars collected before there were coins are traded in once, at this many for a coin. They stay stars too. */
export const STARS_PER_COIN = 50
/** A reading lesson tapped through at random earns no coins. */
export const LESSON_ACCURACY = 0.5

/** Kept as entries rather than a total, so that two devices can be combined without counting anything twice. */
export interface Coins {
  /** By what it was for: "stars", "lesson:2027-01-01", "island:3", "math:sum". 0 for a skill the child had before there were coins. */
  earned: Record<string, { n: number; at: number }>
  /** Real rewards given. 0 when taken back. */
  spent: Record<string, { n: number; at: number }>
}

/**
 * Give a child saved by a version without coins their first ones, for the stars so far.
 * Skills already learned are marked as paid. Only for children on this device: a cloud copy
 * without coins may come from an older app, with stars that earned coins here already.
 */
export function startCoins(p: Progress, now = Date.now()): Progress {
  if (p.coins) return p
  const earned: Coins['earned'] = Object.fromEntries(skillsDone(p.math ?? initial).map((id) => ['math:' + id, { n: 0, at: now }]))
  const n = Math.ceil(p.xp / STARS_PER_COIN)
  if (n > 0) earned.stars = { n, at: now }
  return { ...p, coins: { earned, spent: {} } }
}
const coinsOf = (p: Progress): Coins => startCoins(p).coins!
const sum = (entries: Coins['earned']) => Object.values(entries).reduce((total, e) => total + e.n, 0)
export const totalEarned = (p: Progress) => sum(p.coins?.earned ?? {})
export const balance = (p: Progress) => totalEarned(p) - sum(p.coins?.spent ?? {})

/** Pay for these, leaving out whatever was paid before. */
function pay(p: Progress, now: number, due: [key: string, n: number][]): Progress {
  const coins = coinsOf(p)
  const fresh = due.filter(([key]) => !(key in coins.earned))
  if (!fresh.length) return p.coins ? p : { ...p, coins }
  return { ...p, coins: { ...coins, earned: { ...coins.earned, ...Object.fromEntries(fresh.map(([key, n]) => [key, { n, at: now }])) } } }
}

/** The first good reading lesson of the day, and every island finished in it. */
export function payLesson(p: Progress, now: number, completed: boolean, attempts: number, accuracy: number, islands: number[]): Progress {
  const due = islands.map((g): [string, number] => ['island:' + g, COINS.island])
  if (completed && attempts > 0 && accuracy >= LESSON_ACCURACY) due.push(['lesson:' + dayKey(now), COINS.lesson])
  return pay(p, now, due)
}

/** The grade a child has reached in one area of math: where the check placed them, or the highest skill learned. */
function reached(m: MathData, area: (typeof tracks)[number]): number {
  const placed = m.placement[area.name]
  return Math.max(-1, ...[...(placed ? [placed.id] : []), ...skillsDone(m, area.list)].map(gradeOf))
}

/** A math skill just learned, unless it is from a grade the child has already passed. `p` is from before the answer. */
export function payMath(p: Progress, after: MathData, now: number): Progress {
  const before = p.math ?? initial
  const id = after.events.at(-1)?.id
  const area = tracks.find((t) => t.list.includes(id ?? ''))
  const learned = !!id && !!area && !status(before, id).proficient && status(after, id).proficient && gradeOf(id) >= reached(before, area)
  return pay(p, now, learned ? [['math:' + id, COINS.skill]] : [])
}

/** Coins traded for a real reward. Never more than there are. */
export function spend(p: Progress, id: string, n: number, now: number): Progress {
  const coins = coinsOf(p)
  if (!Number.isInteger(n) || n < 1 || n > balance(p)) return p
  return { ...p, coins: { ...coins, spent: { ...coins.spent, [id]: { n, at: now } } } }
}
export function unspend(p: Progress, id: string): Progress {
  const coins = coinsOf(p)
  const entry = coins.spent[id]
  return entry?.n ? { ...p, coins: { ...coins, spent: { ...coins.spent, [id]: { ...entry, n: 0 } } } } : p
}

function union(a: Coins['earned'], b: Coins['earned'], pick: (x: number, y: number) => number) {
  const all = { ...a }
  for (const [key, e] of Object.entries(b)) all[key] = all[key] ? { n: pick(all[key].n, e.n), at: Math.max(all[key].at, e.at) } : e
  return all
}
export function mergeCoins(a?: Coins, b?: Coins): Coins | undefined {
  if (!a || !b) return a ?? b
  // A reward taken back on one device stays taken back.
  return { earned: union(a.earned, b.earned, Math.max), spent: union(a.spent, b.spent, Math.min) }
}
