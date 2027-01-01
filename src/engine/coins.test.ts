import { describe, expect, it } from 'vitest'
import { mergeProgress } from '../firebase/sync'
import { gradeOf } from '../math/course'
import { initial, status, tracks, type MathData } from '../math/engine'
import { balance, COINS, payLesson, payMath, spend, startCoins, STARS_PER_COIN, totalEarned, unspend } from './coins'
import { createProgress } from './progress'
import type { Progress } from './types'

const DAY = 86400000
const t0 = Date.UTC(2027, 0, 4, 15)
const child = (): Progress => createProgress('Leo', 'robot', t0)
let serial = 0
/** Answer a skill right, without help, in several missions. */
function practice(p: Progress, id: string, times = 6, mode: 'lesson' | 'quick' = 'lesson'): Progress {
  for (let i = 0; i < times; i++) {
    const m: MathData = p.math ?? initial
    const at = t0 + serial * 1000
    const e = { key: 'k' + serial++, at, id, seed: i, form: 'Story', run: id + (i % 2) + serial, mode, right: true, help: false, trap: false, ms: 1, xp: 4 } as MathData['events'][number]
    const math = { ...m, events: [...m.events, e] }
    p = { ...payMath(p, math, at), math }
  }
  return p
}
const area = tracks.find((t) => t.name === 'Arithmetic')!
const sorted = [...area.list].sort((a, b) => gradeOf(a) - gradeOf(b))
const easy = sorted[0]
const hard = sorted.at(-1)!

describe('gold coins', () => {
  it('pays for one good reading lesson a day', () => {
    let p = payLesson(child(), t0, true, 20, 0.9, [])
    expect(balance(p)).toBe(COINS.lesson)
    p = payLesson(p, t0 + 3600000, true, 20, 0.9, [])
    expect(balance(p)).toBe(COINS.lesson)
    p = payLesson(p, t0 + DAY, true, 20, 0.9, [])
    expect(balance(p)).toBe(2 * COINS.lesson)
  })
  it('pays nothing for a lesson left early or tapped through, and the next good one still counts', () => {
    let p = payLesson(child(), t0, false, 20, 1, [])
    p = payLesson(p, t0, true, 20, 0.3, [])
    p = payLesson(p, t0, true, 0, 1, [])
    expect(balance(p)).toBe(0)
    expect(balance(payLesson(p, t0, true, 20, 0.6, []))).toBe(COINS.lesson)
  })
  it('pays for an island once', () => {
    const p = payLesson(child(), t0, false, 5, 0, [1])
    expect(balance(payLesson(p, t0 + DAY, false, 5, 0, [1]))).toBe(COINS.island)
  })
  it('pays for a math skill once, however often it is repeated', () => {
    const p = practice(child(), easy)
    expect(status(p.math!, easy).proficient).toBe(true)
    expect(balance(p)).toBe(COINS.skill)
    expect(balance(practice(p, easy, 30))).toBe(COINS.skill)
  })
  it('pays nothing for going back to a grade already passed', () => {
    expect(gradeOf(hard)).toBeGreaterThan(gradeOf(easy))
    const ahead = practice(child(), hard)
    expect(balance(ahead)).toBe(COINS.skill)
    expect(balance(practice(ahead, easy))).toBe(COINS.skill)
    const placed = { ...child(), math: { ...initial, placement: { Arithmetic: { id: hard, at: t0 } } } }
    expect(balance(practice(placed, easy))).toBe(0)
    expect(balance(practice(placed, hard))).toBe(COINS.skill)
  })
  it('does not pay for skills learned before there were coins', () => {
    const old = { ...practice(child(), easy), coins: undefined }
    const p = practice(old, easy, 3)
    expect(balance(p)).toBe(0)
    const missed = { ...p.math!, events: [...p.math!.events, { ...p.math!.events.at(-1)!, key: 'miss', at: t0 + 1e7, right: false }] }
    expect(status(missed, easy).proficient).toBe(false)
    expect(balance(practice({ ...p, math: missed }, easy, 30))).toBe(0)
  })
  it('spends no more than there is, and can take it back', () => {
    const p = payLesson(child(), t0, false, 5, 0, [1])
    for (const n of [0, -5, 1.5, NaN, COINS.island + 1]) expect(spend(p, 'a', n, t0)).toBe(p)
    const paid = spend(p, 'a', 4, t0)
    expect(balance(paid)).toBe(COINS.island - 4)
    expect(totalEarned(paid)).toBe(COINS.island)
    expect(balance(unspend(paid, 'a'))).toBe(COINS.island)
  })
  it('combines two devices without losing coins or counting them twice', () => {
    const start = payLesson(child(), t0, true, 20, 1, [1])
    const a = spend(payLesson(start, t0 + DAY, true, 20, 1, []), 'a', 5, t0 + DAY)
    const b = spend(payLesson(start, t0 + DAY, true, 20, 1, [2]), 'b', 3, t0 + DAY)
    const both = mergeProgress(a, b)!
    expect(totalEarned(both)).toBe(2 * COINS.lesson + 2 * COINS.island)
    expect(balance(both)).toBe(totalEarned(both) - 8)
    expect(balance(mergeProgress(both, a)!)).toBe(balance(both))
    expect(balance(mergeProgress(both, unspend(both, 'a'))!)).toBe(balance(both) + 5)
  })
  it('trades in the stars collected before coins once, and keeps the stars', () => {
    const old: Progress = { ...child(), xp: 20 * STARS_PER_COIN + 1, coins: undefined }
    const p = startCoins(old, t0)
    expect(balance(p)).toBe(21)
    expect(p.xp).toBe(old.xp)
    const later = { ...p, xp: p.xp + 500 }
    expect(startCoins(later, t0 + DAY)).toBe(later)
    expect(balance(startCoins({ ...child(), coins: undefined }, t0))).toBe(0)
    // A cloud copy from an older app has no coins, and more stars: it adds none.
    const cloud = { ...old, xp: old.xp + 5000 }
    expect(balance(mergeProgress(p, cloud)!)).toBe(21)
    expect(balance(mergeProgress(cloud, p)!)).toBe(21)
    // Two devices updated separately trade the same stars.
    expect(balance(mergeProgress(p, startCoins(old, t0 + DAY))!)).toBe(21)
  })
})
