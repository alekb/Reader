/**
 * How to write each letter, in the continuous-stroke print style: upright, a
 * single-storey "a", and as few pen lifts as possible ("a", "b", "d" and "n" are
 * one stroke; "a" and "d" start as a "c").
 *
 * Letters sit on four writing lines (y grows downwards):
 *   TOP 20   tall letters and capitals start here
 *   MID 65   short letters start here
 *   BASE 110 the line everything stands on
 *   DESC 140 tails of g, j, p, q, y reach down to here
 * Each letter is drawn from x = 0 to its width `w`.
 *
 * A stroke is a small path: `M x y` (move), `L x y` (line), `Q cx cy x y`
 * (curve), and `A cx cy rx ry from to`, an arc of the ellipse centred on
 * (cx, cy) from one angle to another, in degrees. 0° points right and 90°
 * points down, so going from a larger angle to a smaller one turns
 * anticlockwise, the way a "c" is written. A stroke that is only `M x y` is a
 * dot, written with a tap.
 */

export const TOP = 20
export const MID = 65
export const BASE = 110
export const DESC = 140
/** The writing area's height: every letter fits between 0 and this. */
export const LINE_HEIGHT = 150

export interface Glyph {
  w: number
  strokes: string[]
}

// Shared shapes.
/** The "magic c" of a, d, g, q: from the top right, round the left, to the bottom right. */
const MAGIC_C = 'A24 87.5 22 22.5 -40 -335'
/** The bump of b and p: from the stem, over the top and round to the stem again. */
const BUMP = 'A26 88 22 22 -170 165'

export const GLYPHS: Record<string, Glyph> = {
  a: { w: 50, strokes: [`${MAGIC_C} L46 65 L46 110`] },
  b: { w: 50, strokes: [`M4 20 L4 110 L4 84 ${BUMP}`] },
  c: { w: 46, strokes: ['A24 87.5 22 22.5 -40 -320'] },
  d: { w: 50, strokes: [`${MAGIC_C} L46 20 L46 110`] },
  e: { w: 46, strokes: ['M3 88 L45 88 A24 88 21 22 0 -320'] },
  f: { w: 40, strokes: ['A26 36 12 14 -30 -180 L14 110', 'M2 65 L32 65'] },
  g: { w: 50, strokes: [`${MAGIC_C} L46 65 L46 128 A28 128 18 14 0 135`] },
  h: { w: 48, strokes: ['M4 20 L4 110 L4 82 A24 82 20 16 180 360 L44 110'] },
  i: { w: 16, strokes: ['M8 65 L8 110', 'M8 46'] },
  j: { w: 30, strokes: ['M24 65 L24 128 A12 128 12 14 0 160', 'M24 46'] },
  k: { w: 44, strokes: ['M4 20 L4 110', 'M40 65 L5 90 L42 110'] },
  l: { w: 10, strokes: ['M5 20 L5 110'] },
  m: { w: 70, strokes: ['M4 65 L4 110 L4 80 A19 80 15 14 180 360 L34 110 L34 80 A49 80 15 14 180 360 L64 110'] },
  n: { w: 46, strokes: ['M4 65 L4 110 L4 82 A23 82 19 16 180 360 L42 110'] },
  o: { w: 48, strokes: ['A24 87.5 22 22.5 -75 -435'] },
  p: { w: 50, strokes: [`M4 65 L4 140 L4 84 ${BUMP}`] },
  q: { w: 58, strokes: [`${MAGIC_C} L46 65 L46 134 Q47 142 56 136`] },
  r: { w: 34, strokes: ['M4 65 L4 110 L4 82 A19 82 15 15 180 300'] },
  s: { w: 40, strokes: ['A20 76.5 15 11.5 -30 -270 A20 98.5 16 11.5 -90 150'] },
  t: { w: 34, strokes: ['M16 28 L16 110', 'M3 65 L31 65'] },
  u: { w: 46, strokes: ['M4 65 L4 92 A23 92 19 18 180 0 L42 65 L42 110'] },
  v: { w: 46, strokes: ['M2 65 L23 110 L44 65'] },
  w: { w: 70, strokes: ['M2 65 L18 110 L35 72 L52 110 L68 65'] },
  x: { w: 44, strokes: ['M3 65 L41 110', 'M41 65 L3 110'] },
  y: { w: 46, strokes: ['M3 65 L23 110', 'M43 65 L12 140'] },
  z: { w: 44, strokes: ['M4 65 L40 65 L4 110 L42 110'] },

  A: { w: 70, strokes: ['M35 20 L4 110', 'M35 20 L66 110', 'M15 80 L55 80'] },
  B: { w: 56, strokes: ['M4 20 L4 110', 'M4 20 L26 20 A26 42.5 20 22.5 -90 90 L4 65 L30 65 A30 87.5 22 22.5 -90 90 L4 110'] },
  C: { w: 72, strokes: ['A38 65 34 45 -40 -320'] },
  D: { w: 64, strokes: ['M4 20 L4 110', 'M4 20 L22 20 A22 65 38 45 -90 90 L4 110'] },
  E: { w: 50, strokes: ['M4 20 L4 110', 'M4 20 L46 20', 'M4 65 L38 65', 'M4 110 L46 110'] },
  F: { w: 48, strokes: ['M4 20 L4 110', 'M4 20 L44 20', 'M4 65 L36 65'] },
  G: { w: 72, strokes: ['A38 65 34 45 -40 -330 L68 65 L46 65'] },
  H: { w: 60, strokes: ['M4 20 L4 110', 'M56 20 L56 110', 'M4 65 L56 65'] },
  I: { w: 40, strokes: ['M20 20 L20 110', 'M4 20 L36 20', 'M4 110 L36 110'] },
  J: { w: 50, strokes: ['M36 20 L36 90 A20 90 16 20 0 160', 'M22 20 L48 20'] },
  K: { w: 56, strokes: ['M4 20 L4 110', 'M52 20 L5 68 L54 110'] },
  L: { w: 46, strokes: ['M4 20 L4 110 L44 110'] },
  M: { w: 76, strokes: ['M4 20 L4 110', 'M4 20 L38 80 L72 20 L72 110'] },
  N: { w: 62, strokes: ['M4 20 L4 110', 'M4 20 L58 110 L58 20'] },
  O: { w: 76, strokes: ['A38 65 34 45 -90 -450'] },
  P: { w: 54, strokes: ['M4 20 L4 110', 'M4 20 L26 20 A26 42.5 22 22.5 -90 90 L4 65'] },
  Q: { w: 76, strokes: ['A38 65 34 45 -90 -450', 'M48 88 L72 114'] },
  R: { w: 56, strokes: ['M4 20 L4 110', 'M4 20 L26 20 A26 42.5 22 22.5 -90 90 L4 65 L22 65 L52 110'] },
  S: { w: 56, strokes: ['A28 42.5 22 22.5 -30 -270 A28 87.5 24 22.5 -90 150'] },
  T: { w: 60, strokes: ['M4 20 L56 20', 'M30 20 L30 110'] },
  U: { w: 60, strokes: ['M4 20 L4 80 A30 80 26 30 180 0 L56 20'] },
  V: { w: 66, strokes: ['M2 20 L33 110 L64 20'] },
  W: { w: 90, strokes: ['M2 20 L23 110 L45 40 L67 110 L88 20'] },
  X: { w: 60, strokes: ['M4 20 L56 110', 'M56 20 L4 110'] },
  Y: { w: 62, strokes: ['M4 20 L31 65', 'M58 20 L31 65 L31 110'] },
  Z: { w: 56, strokes: ['M4 20 L52 20 L4 110 L54 110'] },
}

export interface Pt {
  x: number
  y: number
}

/** Points along a stroke, at most `step` apart. A dot is a single point. */
export function flatten(d: string, step = 2): Pt[] {
  const tok = d.replace(/([MLQA])/g, ' $1 ').trim().split(/[\s,]+/)
  const pts: Pt[] = []
  const add = (p: Pt) => {
    const last = pts[pts.length - 1]
    if (!last) return void pts.push(p)
    const n = Math.ceil(Math.hypot(p.x - last.x, p.y - last.y) / step)
    for (let i = 1; i <= n; i++) pts.push({ x: last.x + ((p.x - last.x) * i) / n, y: last.y + ((p.y - last.y) * i) / n })
  }
  let i = 0
  const num = () => {
    const v = Number(tok[i++])
    if (!Number.isFinite(v)) throw new Error(`Bad stroke "${d}"`)
    return v
  }
  while (i < tok.length) {
    const cmd = tok[i++]
    if (cmd === 'M') {
      if (pts.length) throw new Error(`Stroke "${d}" moves mid-way: split it into two strokes`)
      pts.push({ x: num(), y: num() })
    } else if (cmd === 'L') {
      add({ x: num(), y: num() })
    } else if (cmd === 'Q') {
      const from = pts[pts.length - 1]
      const [cx, cy, x, y] = [num(), num(), num(), num()]
      for (let k = 1; k <= 24; k++) {
        const t = k / 24
        add({ x: (1 - t) ** 2 * from.x + 2 * (1 - t) * t * cx + t * t * x, y: (1 - t) ** 2 * from.y + 2 * (1 - t) * t * cy + t * t * y })
      }
    } else if (cmd === 'A') {
      const [cx, cy, rx, ry, a0, a1] = [num(), num(), num(), num(), num(), num()]
      const at = (a: number) => ({ x: cx + rx * Math.cos((a * Math.PI) / 180), y: cy + ry * Math.sin((a * Math.PI) / 180) })
      if (!pts.length) pts.push(at(a0))
      else add(at(a0))
      const n = Math.ceil(Math.abs(a1 - a0) / 3)
      for (let k = 1; k <= n; k++) add(at(a0 + ((a1 - a0) * k) / n))
    } else {
      throw new Error(`Unknown command "${cmd}" in stroke "${d}"`)
    }
  }
  return pts
}

/** One piece of a laid-out grapheme: a letter's strokes, or a gap (the "_" of a_e). */
export interface LaidOut {
  width: number
  /** Strokes of every letter in writing order, moved to their place. */
  strokes: Pt[][]
  /** Where each letter starts and how wide it is (for drawing). */
  letters: { char: string; x: number; w: number }[]
  /** Gaps standing for "a letter goes here" (split sounds like a_e). */
  gaps: { x: number; w: number }[]
}

const PAD = 16
const SPACE = 12
const GAP_W = 28

/** Letters side by side, left to right, with padding round the outside. "_" becomes a gap. */
export function layout(text: string): LaidOut {
  const out: LaidOut = { width: 0, strokes: [], letters: [], gaps: [] }
  let x = PAD
  for (const ch of text) {
    if (ch === '_') {
      out.gaps.push({ x, w: GAP_W })
      x += GAP_W + SPACE
      continue
    }
    const g = GLYPHS[ch]
    if (!g) throw new Error(`No strokes for "${ch}"`)
    out.letters.push({ char: ch, x, w: g.w })
    for (const s of g.strokes) out.strokes.push(flatten(s).map((p) => ({ x: p.x + x, y: p.y })))
    x += g.w + SPACE
  }
  out.width = x - SPACE + PAD
  return out
}
