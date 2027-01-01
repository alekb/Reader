import { describe, expect, it } from 'vitest'
import { Mind, random } from './mind'
import { kind, play } from './play'

const DAY = 86400000
const mind = (learns = 1, slips = 0) => new Mind({ learns, pace: 2000, slips, blending: 0.5 }, random(1))

describe('simulated children', () => {
  it('forget over days, and remember longer after practice', () => {
    const once = mind()
    const often = mind()
    once.taught('s', 0)
    often.taught('s', 0)
    for (const day of [1, 2, 4, 8]) often.practiced('s', day * DAY, true)
    expect(once.knows('s', DAY)).toBeLessThan(once.knows('s', 0))
    expect(often.knows('s', 15 * DAY)).toBeGreaterThan(once.knows('s', 7 * DAY))
    expect(once.knows('t', 0)).toBe(0)
  })
  it('guess at chance when they do not know', () => {
    const m = mind()
    const right = Array.from({ length: 4000 }, () => m.answers(0, 4).right).filter(Boolean).length / 4000
    expect(right).toBeCloseTo(0.25, 1)
  })
  it('cover every mix of starting points once', () => {
    expect(new Set(Array.from({ length: 360 }, (_, i) => JSON.stringify(kind(i)))).size).toBe(360)
  })
  it('live the same life every time, and give the clock and chance back', () => {
    const clock = Date.now
    const chance = Math.random
    expect(play(5, 3)).toEqual(play(5, 3))
    expect(Date.now).toBe(clock)
    expect(Math.random).toBe(chance)
  })
  it('learn sounds and math by playing', () => {
    const life = play(0, 8)
    expect(life.reading.startSounds).toBe(0)
    expect(life.reading.sounds).toBeGreaterThan(5)
    expect(life.reading.finished).toBeGreaterThan(0)
    expect(life.math.missions).toBeGreaterThan(10)
  })
})
