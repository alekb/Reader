import { describe, it, expect } from 'vitest'
import { DESC, GLYPHS, LINE_HEIGHT, TOP, flatten, layout } from '../../content/strokes'
import type { Pt } from '../../content/strokes'
import { GPCS } from '../../content/gpcs'
import { traceTexts } from '../../content/graphemes'
import { HELP_AFTER, Tracer } from './trace'
import type { TraceEvent } from './trace'

// About what the screen uses for a single letter (300 px wide for 150 units).
const TOL = { track: 14, start: 18 }

/** Trace every stroke along its own path, wobbling a little and shifted by `shift`; returns the events. */
function traceAll(t: Tracer, wobble = 0, shift: Pt = { x: 0, y: 0 }): TraceEvent[] {
  const events: TraceEvent[] = []
  while (!t.done) {
    const path = t.current!
    const i0 = t.index
    events.push(t.down(path.pts[0]))
    for (let k = 1; k < path.pts.length && t.index === i0; k += 3) {
      const p = path.pts[k]
      events.push(t.move({ x: p.x + shift.x + wobble * Math.sin(k * 0.7), y: p.y + shift.y + wobble * Math.cos(k * 0.9) }))
    }
    const end = path.pts[path.pts.length - 1]
    if (t.index === i0) events.push(t.move({ x: end.x + shift.x, y: end.y + shift.y }))
    t.up()
    if (t.index === i0) throw new Error(`stroke ${i0} did not finish`)
  }
  return events
}
const tracerFor = (text: string) => new Tracer(layout(text).strokes, TOL)

describe('letter strokes', () => {
  const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
  it('every letter and capital has strokes, inside the writing lines', () => {
    for (const ch of letters) {
      const g = GLYPHS[ch]
      expect(g, ch).toBeDefined()
      for (const s of g.strokes)
        for (const p of flatten(s)) {
          expect(p.y, `${ch} y`).toBeGreaterThanOrEqual(TOP - 4)
          expect(p.y, `${ch} y`).toBeLessThanOrEqual(Math.min(LINE_HEIGHT, DESC + 4))
          expect(p.x, `${ch} x`).toBeGreaterThanOrEqual(-2)
          expect(p.x, `${ch} x`).toBeLessThanOrEqual(g.w + 2)
        }
    }
  })
  it('every sound the child traces can be laid out, and the gap of a split sound is not traced', () => {
    for (const g of GPCS) {
      for (const t of traceTexts(g)) expect(() => layout(t), t).not.toThrow()
    }
    const ae = layout('a_e')
    expect(ae.letters.map((l) => l.char)).toEqual(['a', 'e'])
    expect(ae.gaps).toHaveLength(1)
    expect(ae.strokes).toHaveLength(GLYPHS.a.strokes.length + GLYPHS.e.strokes.length)
  })
  it('the continuous-stroke letters are one stroke; dots and crossings come after', () => {
    for (const ch of 'abdnmhrpgqcoesuvwzl') expect(GLYPHS[ch].strokes, ch).toHaveLength(1)
    for (const ch of 'fijktxy') expect(GLYPHS[ch].strokes, ch).toHaveLength(2)
  })
})

describe('guided tracing', () => {
  it('tracing each letter the right way passes cleanly, wobbles and all', () => {
    for (const ch of 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ') {
      for (const wobble of [0, 6]) {
        const t = tracerFor(ch)
        const events = traceAll(t, wobble)
        expect(events.some((e) => e.type === 'reset'), `${ch} wobble ${wobble}`).toBe(false)
        expect(events[events.length - 1].type, ch).toBe('letter-done')
        expect(t.clean).toBe(true)
      }
    }
  })
  it('a finger running to one side of the track, but inside it, still writes every letter, lifting or not', () => {
    // A 320 px pad: 26 px of track tolerance is 12.2 units, and the finger runs 20 px (9.4 units) off.
    const tol = { track: 12.2, start: 16 }
    for (const ch of 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ')
      for (let deg = 0; deg < 360; deg += 45)
        for (const lift of [false, true]) {
          const shift = { x: 9.4 * Math.cos((deg * Math.PI) / 180), y: 9.4 * Math.sin((deg * Math.PI) / 180) }
          const t = new Tracer(layout(ch).strokes, tol)
          const label = `${ch} off ${deg}°${lift ? ', lifting' : ''}`
          while (!t.done) {
            const path = t.current!
            const i0 = t.index
            const at = (p: Pt) => ({ x: p.x + shift.x, y: p.y + shift.y })
            expect(t.down(at(path.pts[0])).type, label).not.toBe('reset')
            for (let k = 1; k < path.pts.length && t.index === i0; k += 2) {
              expect(t.move(at(path.pts[k])).type, label).not.toBe('reset')
              if (lift && k % 10 === 1 && t.index === i0) {
                t.up()
                expect(t.down(at(path.pts[k])).type, label).not.toBe('reset')
              }
            }
            if (t.index === i0) t.move(at(path.pts[path.pts.length - 1]))
            t.up()
            expect(t.index, label).toBe(i0 + 1)
          }
        }
  })
  it('multi-letter sounds are traced letter by letter', () => {
    for (const text of ['sh', 'igh', 'qu', 'a_e', 'air']) {
      const t = tracerFor(text)
      traceAll(t)
      expect(t.clean, text).toBe(true)
    }
  })
  it('starting away from the green dot resets the stroke', () => {
    const t = tracerFor('a')
    const e = t.down({ x: 70, y: 110 }) // the bottom of the stem: the end, not the start
    expect(e).toMatchObject({ type: 'reset', cue: 'start' })
    expect(t.clean).toBe(false)
  })
  it('going the wrong way resets the stroke', () => {
    const t = tracerFor('l')
    const path = t.current!
    expect(t.down(path.pts[0]).type).toBe('progress')
    // Down a little, then back up past the start.
    t.move(path.pts[10])
    const e = t.move({ x: path.pts[0].x, y: path.pts[0].y - 30 })
    expect(e).toMatchObject({ type: 'reset', cue: 'arrow' })
  })
  it('tracing a stroke backwards from its end does not work', () => {
    const t = tracerFor('t')
    const path = t.current!
    const end = path.pts[path.pts.length - 1]
    expect(t.down(end).type).toBe('reset')
  })
  it('scribbling over the square never finishes a letter', () => {
    for (const ch of 'aesmT') {
      const t = tracerFor(ch)
      for (let row = 0; row < 14 && !t.done; row++) {
        const y = 15 + row * 10
        t.down({ x: 10, y })
        for (let x = 10; x <= 140; x += 6) t.move({ x, y })
        t.up()
      }
      expect(t.done, ch).toBe(false)
    }
  })
  it('lifting the finger mid-stroke and carrying on from there is fine', () => {
    const t = tracerFor('c')
    const path = t.current!
    const half = Math.floor(path.pts.length / 2)
    t.down(path.pts[0])
    for (let k = 1; k <= half; k++) t.move(path.pts[k])
    t.up()
    expect(t.down(path.pts[half]).type).toBe('progress')
    for (let k = half + 1; k < path.pts.length && !t.done; k++) t.move(path.pts[k])
    expect(t.done).toBe(true)
    expect(t.clean).toBe(true)
  })
  it('a dot is a tap', () => {
    const t = tracerFor('i')
    traceAll(t)
    expect(t.done).toBe(true)
  })
  it('after repeated resets the demo plays, then the app finishes the stroke', () => {
    const t = tracerFor('o')
    const far: Pt = { x: 140, y: 140 }
    const events = Array.from({ length: HELP_AFTER }, () => t.down(far))
    expect(events.filter((e) => e.type === 'reset' && e.demo)).toHaveLength(1)
    expect(events[HELP_AFTER - 1]).toMatchObject({ type: 'reset', helped: true })
    expect(t.help().type).toBe('letter-done')
    expect(t.helped).toBe(true)
    expect(t.clean).toBe(false)
  })
})
