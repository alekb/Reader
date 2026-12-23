import type { ReactNode } from 'react'
import { units } from './course'
import { spare, type Pictured, type Topic } from './lessons'
import { SHAPES } from './shapes'

/**
 * The drawings for lessons.ts, in a box of 300 by 170. Each is a function of the
 * scene: whatever changes between two scenes moves there by itself (math.css),
 * or just appears for children who have motion turned off.
 */
const BLUE = '#255ae7',
  ORANGE = '#f27b32',
  GREEN = '#0d897a',
  RED = '#d13a3a',
  INK = '#272056',
  PALE = '#cfe0ff',
  GREY = '#d5d3e4'
type Spot = { x?: number; y?: number; on?: boolean; size?: number; turn?: number; delay?: number }

/** Anything that can move, turn, grow or hide. Its children are drawn around (0, 0). */
function M({ x = 0, y = 0, on = true, size = 1, turn = 0, delay = 0, children }: Spot & { children: ReactNode }) {
  return (
    <g
      className="scene-move"
      style={{ transform: `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${on ? size : 0})`, opacity: on ? 1 : 0, transitionDelay: delay + 's' }}
    >
      <g className="scene-pop" style={{ animationDelay: delay + 's' }}>
        {children}
      </g>
    </g>
  )
}
function T({ children, size = 20, fill = INK, ...spot }: Omit<Spot, 'size'> & { size?: number; fill?: string; children: ReactNode }) {
  return (
    <M {...spot}>
      <text textAnchor="middle" dominantBaseline="central" fontSize={size} fontWeight="800" fill={fill}>
        {children}
      </text>
    </M>
  )
}
/** A fraction with a real bar. */
function F({ a, b, size = 22, fill = INK, ...spot }: Omit<Spot, 'size'> & { a: number | string; b: number | string; size?: number; fill?: string }) {
  const wide = Math.max(String(a).length, String(b).length) * size * 0.62 + 4
  return (
    <M {...spot}>
      <g fill={fill} fontSize={size} fontWeight="800" textAnchor="middle">
        <text y={-size * 0.28}>{a}</text>
        <text y={size}>{b}</text>
      </g>
      <path d={`M${-wide / 2} 0 H${wide / 2}`} stroke={fill} strokeWidth="2.5" />
    </M>
  )
}
function Dot({ fill = BLUE, r = 11, label, hollow, ...spot }: Spot & { fill?: string; r?: number; label?: ReactNode; hollow?: boolean }) {
  return (
    <M {...spot}>
      <circle r={r} fill={hollow ? '#fff' : fill} stroke={hollow ? fill : 'none'} strokeWidth="2.5" strokeDasharray={hollow ? '4 3' : undefined} />
      {label !== undefined && (
        <text textAnchor="middle" dominantBaseline="central" fontSize={r * (String(label).length > 2 ? 0.85 : 1.25)} fontWeight="800" fill={fill === ORANGE || hollow ? INK : '#fff'}>
          {label}
        </text>
      )}
    </M>
  )
}
function Box({ w, h, fill = BLUE, label, dark, stroke, ...spot }: Spot & { w: number; h: number; fill?: string; label?: ReactNode; dark?: boolean; stroke?: string }) {
  return (
    <M {...spot}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={Math.min(5, h / 6)} fill={fill} stroke={stroke ?? '#fff'} strokeWidth={stroke ? 2.5 : 1.5} strokeDasharray={stroke ? '5 4' : undefined} />
      {label !== undefined && (
        <text textAnchor="middle" dominantBaseline="central" fontSize={Math.min(20, h * 0.7)} fontWeight="800" fill={dark ? INK : '#fff'}>
          {label}
        </text>
      )}
    </M>
  )
}
/** A line that draws itself. */
function L({ d, on = true, stroke = INK, width = 3, delay = 0 }: { d: string; on?: boolean; stroke?: string; width?: number; delay?: number }) {
  return (
    <path
      className="scene-trace"
      d={d}
      pathLength={1}
      fill="none"
      stroke={stroke}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ strokeDashoffset: on ? 0 : 1, opacity: on ? 1 : 0, transitionDelay: delay + 's' }}
    />
  )
}
const Emoji = ({ children, size = 34, ...spot }: Omit<Spot, 'size'> & { size?: number; children: string }) => (
  <M {...spot}>
    <text textAnchor="middle" dominantBaseline="central" fontSize={size}>
      {children}
    </text>
  </M>
)
const each = (n: number, draw: (i: number) => ReactNode) => Array.from({ length: n }, (_, i) => draw(i))

/** Work written on a board, a line for each scene. "a/b" is drawn as a fraction. */
const board =
  (...rows: string[]) =>
  (s: number) =>
    rows.map((row, i) => <T key={i} x={150} y={88 + (i - (rows.length - 1) / 2) * 44} on={s >= i} size={26} fill={i === s ? BLUE : INK}>{row}</T>)

/** A number line, and where a number stands on it. */
const line = (lo: number, hi: number, y = 110) => {
  const at = (v: number) => 22 + ((v - lo) * 256) / (hi - lo)
  return {
    at,
    y,
    draw: (skip: (v: number) => boolean = () => false) => (
      <>
        <path d={`M8 ${y} H292`} stroke={INK} strokeWidth="3" strokeLinecap="round" />
        {each(hi - lo + 1, (i) => (
          <g key={i}>
            <path d={`M${at(lo + i)} ${y - 6} V${y + 6}`} stroke={INK} strokeWidth="2" />
            {!skip(lo + i) && (
              <text x={at(lo + i)} y={y + 24} textAnchor="middle" fontSize="15" fontWeight="800" fill={INK}>
                {String(lo + i).replace('-', '−')}
              </text>
            )}
          </g>
        ))}
      </>
    ),
    hop: (from: number, to: number, on: boolean, delay = 0, label?: string, stroke = ORANGE) => (
      <g key={from + '>' + to}>
        <L d={`M${at(from)} ${y - 8} Q${(at(from) + at(to)) / 2} ${y - 30 - Math.abs(at(to) - at(from)) * 0.45} ${at(to)} ${y - 8}`} on={on} stroke={stroke} width={4} delay={delay} />
        {label && (
          <T x={(at(from) + at(to)) / 2} y={y - 34 - Math.abs(at(to) - at(from)) * 0.25} on={on} size={16} delay={delay}>
            {label}
          </T>
        )}
      </g>
    ),
  }
}
/** A bar that starts at x, with its label in the middle. */
const bar = (x: number, y: number, w: number, fill: string, label: ReactNode, on = true, stroke?: string) => (
  <Box key={x + '-' + y} x={x + w / 2} y={y} w={w} h={34} fill={fill} label={label} on={on} stroke={stroke} dark={fill === ORANGE || fill === '#fff'} />
)
/** A square of unit squares with its corner at x, y. */
const squares = (rows: number, cols: number, x: number, y: number, size: number, fill: (r: number, c: number) => string, on: (r: number, c: number) => boolean = () => true, delay: (r: number, c: number) => number = () => 0) =>
  each(rows, (r) => each(cols, (c) => <Box key={r + '-' + c} x={x + (c + 0.5) * size} y={y + (r + 0.5) * size} w={size} h={size} fill={fill(r, c)} on={on(r, c)} delay={delay(r, c)} />))
/** A ten and its ones, as blocks. */
const rod = (key: string, spot: Spot, fill = BLUE) => (
  <M key={key} {...spot}>
    {each(10, (i) => (
      <rect key={i} x="-6" y={-60 + i * 12} width="12" height="12" fill={fill} stroke="#fff" />
    ))}
  </M>
)
const unit = (key: string, spot: Spot, fill = ORANGE) => <Box key={key} {...spot} w={12} h={12} fill={fill} />
/** One slice of a pie, from the middle at 0, 0. */
const slice = (i: number, parts: number, r = 50) => {
  const point = (k: number) => `${r * Math.sin((k * 2 * Math.PI) / parts)} ${-r * Math.cos((k * 2 * Math.PI) / parts)}`
  return `M0 0 L${point(i)} A${r} ${r} 0 0 1 ${point(i + 1)} Z`
}
const pie = (parts: number, x: number, y: number, fill: (i: number) => string, r = 50, on: (i: number) => boolean = () => true) =>
  each(parts, (i) => (
    <M key={i} x={x} y={y} on={on(i)}>
      <path d={slice(i, parts, r)} fill={fill(i)} stroke="#fff" strokeWidth="2.5" className="scene-fill" />
    </M>
  ))
/** Equal parts of one bar. */
const parts = (n: number, x: number, y: number, w: number, fill: (i: number) => string, on = true, h = 34) =>
  each(n, (i) => <Box key={i} x={x + ((i + 0.5) * w) / n} y={y} w={w / n} h={h} fill={fill(i)} on={on} />)
const polygon = (sides: number, r: number) =>
  each(sides, (i) => {
    const turn = ((i + (sides % 2 ? 0 : 0.5)) * 2 * Math.PI) / sides
    return r * Math.sin(turn) + ',' + -r * Math.cos(turn)
  }).join(' ')
const Poly = ({ sides, r = 34, fill = BLUE, ...spot }: Spot & { sides: number; r?: number; fill?: string }) => (
  <M {...spot}>
    <polygon points={polygon(sides, r)} fill={fill} />
  </M>
)
const Solid = ({ name, ...spot }: Spot & { name: string }) => (
  <M {...spot}>
    <g transform="translate(-50 -45)">{SHAPES[name]}</g>
  </M>
)
const Coin = ({ cents, ...spot }: Spot & { cents: number }) => {
  const r = { 1: 16, 5: 19, 10: 15, 25: 23 }[cents]!
  return (
    <M {...spot}>
      <circle r={r} fill={cents === 1 ? '#e0a06a' : '#d3d5e0'} stroke={INK} strokeWidth="2" />
      <text textAnchor="middle" dominantBaseline="central" fontSize="13" fontWeight="800" fill={INK}>
        {cents}¢
      </text>
    </M>
  )
}
const hand = (length: number, turn: number, stroke: string, width: number) => (
  <g className="scene-move" style={{ transform: `rotate(${turn}deg)` }}>
    <path d={`M0 0 V${-length}`} stroke={stroke} strokeWidth={width} strokeLinecap="round" />
  </g>
)
/** The three corners of a triangle, or a point on a grid. */
const plane = (points: ReactNode) => (
  <>
    {each(9, (i) => (
      <path key={i} d={`M${70 + i * 20} 5 V165 M70 ${5 + i * 20} H230`} stroke={PALE} strokeWidth="1.5" />
    ))}
    <path d="M66 85 H234 M150 3 V167" stroke={INK} strokeWidth="2.5" />
    {points}
  </>
)
const px = (v: number) => 150 + v * 20
const py = (v: number) => 85 - v * 20
const tree = { cards: (list: (string | number)[], y: number, on: boolean, mark: (v: string | number) => boolean = () => false, gap = 40) =>
  list.map((v, i) => (
    <Dot key={y + '-' + i} x={150 + (i - (list.length - 1) / 2) * gap} y={y} r={16} label={v} on={on} delay={i * 0.06} fill={mark(v) ? GREEN : BLUE} />
  )) }
const five = (i: number) => 90 + i * 30

const graph = (s: number) => (
    <>
      {([['Blue', 4, BLUE], ['Orange', 6, ORANGE], ['Green', 2, GREEN]] as const).map(([name, n, fill], r) => (
        <g key={name}>
          <T x={36} y={32 + r * 42} size={15}>{name}</T>
          {each(n, (i) => <Box key={i} x={85 + i * 28} y={32 + r * 42} w={27} h={30} fill={s === 1 && r === 0 ? GREY : fill} label={s === 2 && r === 0 ? i + 1 : undefined} delay={i * 0.08} />)}
          <T x={270} y={32 + r * 42} on={s > 2 || (s === 1 && r > 0)} size={s === 1 ? 14 : 20}>{s === 1 ? (r === 1 ? 'most' : 'fewest') : n}</T>
        </g>
      ))}
      <T x={150} y={152} on={s > 2}>4 + 6 + 2 = 12</T>
    </>
)
const art: Record<Pictured, (s: number) => ReactNode> = {
  same: (s) =>
    each(6, (i) => {
      const star = i % 2 === 0
      return (
        <T key={i} x={s < 1 ? 40 + i * 44 : star ? 45 + i * 22 : 185 + (i - 1) * 22} y={s < 1 ? 70 + (i % 3) * 20 : 85} size={44} fill={star ? '#c98200' : BLUE}>
          {s > 1 && star ? <tspan>★</tspan> : star ? '★' : '●'}
        </T>
      )
    }).concat(each(3, (i) => <T key={'n' + i} x={45 + i * 44} y={130} on={s > 1} delay={i * 0.3}>{i + 1}</T>)),
  oddone: (s) => ['🐶', '🐱', '🐰', '🍎'].map((v, i) => <Emoji key={v} x={45 + i * 70} y={i === 3 && s ? 45 : 90} size={i === 3 && s ? 52 : 42}>{v}</Emoji>),
  more: (s) => (
    <>
      {each(5, (i) => <Dot key={i} x={five(i)} y={55} size={s === 1 && i > 2 ? 1.35 : 1} />)}
      {each(3, (i) => <Dot key={i} x={five(i)} y={115} fill={ORANGE} size={s === 2 ? 1.25 : 1} />)}
      {each(3, (i) => <L key={i} d={`M${five(i)} 70 V100`} stroke={GREY} delay={i * 0.25} />)}
    </>
  ),
  conserve: (s) => (
    <>
      {each(5, (i) => <Dot key={i} x={five(i)} y={55} label={s > 1 ? i + 1 : undefined} />)}
      {each(5, (i) => <Dot key={i} x={s ? 30 + i * 60 : five(i)} y={115} fill={ORANGE} label={s > 1 ? i + 1 : undefined} />)}
    </>
  ),
  count: (s) => (
    <>
      {each(5, (i) => <Dot key={i} x={50 + i * 50} y={80} r={18} label={s ? i + 1 : undefined} size={s > 1 && i === 4 ? 1.35 : 1} delay={s === 1 ? i * 0.45 : 0} />)}
      {s === 0 && <Emoji x={50} y={122}>👆</Emoji>}
    </>
  ),
  jumps: (s) => {
    const n = line(0, 10)
    return (
      <>
        {n.draw()}
        {n.hop(2, 4, s < 2)}
        {n.hop(4, 6, s === 1, 0.4)}
        {n.hop(6, 8, s === 1, 0.8)}
        {n.hop(8, 6, s > 1, 0, undefined, GREEN)}
        {n.hop(6, 4, s > 1, 0.4, undefined, GREEN)}
        <Emoji x={n.at([4, 8, 4][s] ?? 2)} y={n.y - 16} size={28}>🐸</Emoji>
      </>
    )
  },
  one: (s) => {
    const n = line(0, 6)
    return (
      <>
        {n.draw()}
        {n.hop(3, 4, s === 1, 0, '+ 1')}
        {n.hop(3, 2, s === 2, 0, '− 1', GREEN)}
        <Emoji x={n.at([3, 4, 2][s] ?? 3)} y={n.y - 20}>🐸</Emoji>
      </>
    )
  },
  parts: (s) => (
    <>
      {each(5, (i) => <Dot key={i} x={70 + i * 36 + (s && i > 2 ? 16 : 0)} y={70} r={15} fill={i > 2 && s ? ORANGE : BLUE} hollow={s > 1 && i > 2} label={s > 1 ? (i > 2 ? i + 1 : undefined) : undefined} />)}
      <T x={106} y={118} on={s > 0}>3</T>
      <T x={212} y={118} on={s > 0}>{s > 1 ? '?' : '2'}</T>
      <T x={150} y={150} on={s === 1}>5</T>
    </>
  ),
  teens: (s) => (
    <>
      {each(10, (i) => <Dot key={i} x={50 + (i % 5) * 26} y={60 + Math.floor(i / 5) * 28} />)}
      {each(3, (i) => <Dot key={i} x={215 + i * 26} y={74} fill={ORANGE} on={s > 0} delay={i * 0.25} />)}
      <T x={102} y={125}>10</T>
      <T x={241} y={125} on={s > 0}>3</T>
      <T x={180} y={150} on={s > 0} delay={0.8} fill={BLUE}>13</T>
    </>
  ),
  tens: (s) => (
    <>
      {s === 0
        ? each(10, (i) => <Box key={'u' + i} x={90} y={30 + i * 12} w={12} h={12} fill={ORANGE} delay={i * 0.08} />)
        : [rod('a', { x: 90, y: 72 }), rod('b', { x: 112, y: 72 })]}
      {s === 0 && <T x={138} y={84} delay={0.9} size={28}>=</T>}
      {s === 0 && rod('c', { x: 185, y: 84, delay: 1 })}
      {each(3, (i) => unit('o' + i, { x: 150 + i * 18, y: 126, on: s > 0 }))}
      <T x={236} y={70} size={38} on={s > 0}>23</T>
      <T x={101} y={150} size={17} on={s > 1} fill={BLUE}>20</T>
      <T x={168} y={150} size={17} on={s > 1} fill="#b0490f">3</T>
    </>
  ),
  tenmore: (s) => (
    <>
      {each(4, (i) => rod('r' + i, { x: 60 + i * 20, y: 78, on: i < (s === 1 ? 4 : s === 2 ? 2 : 3) }, i === 3 ? GREEN : BLUE))}
      {each(4, (i) => unit('u' + i, { x: 155 + (i % 2) * 18, y: 115 + Math.floor(i / 2) * 18 }))}
      <T key={s} x={235} y={80} size={42}>{[34, 44, 24][s] ?? 34}</T>
    </>
  ),
  bigger: (s) => (
    <>
      {[[4, 2], s > 1 ? [4, 9] : [3, 9]].map(([t, o], side) => (
        <g key={side}>
          {each(t, (i) => rod('r' + i, { x: 30 + side * 150 + i * 16, y: 66 }, s === 1 ? (side ? GREY : GREEN) : BLUE))}
          {each(o, (i) => unit('u' + i, { x: 102 + side * (s > 1 ? 144 : 134) + (i % 3) * 14, y: 120 - Math.floor(i / 3) * 14 }, s > 1 ? GREEN : ORANGE))}
          <T x={75 + side * 150} y={150} size={26} fill={s === 1 && !side ? GREEN : INK}>{t + '' + o}</T>
        </g>
      ))}
    </>
  ),
  digits: (s) => (
    <>
      {[...(s > 1 ? '3402' : '3482')].map((d, i) => (
        <g key={i}>
          <Box x={60 + i * 60} y={85} w={52} h={62} fill={s === 1 && i === 1 ? '#ffe08a' : s > 1 && i === 2 ? '#ffe08a' : '#eef2ff'} />
          <T x={60 + i * 60} y={85} size={36}>{d}</T>
          <T x={60 + i * 60} y={35} size={11}>{['thousands', 'hundreds', 'tens', 'ones'][i]}</T>
        </g>
      ))}
      <T x={120} y={142} on={s === 1} fill={BLUE}>400</T>
    </>
  ),
  shift: (s) => (
    <>
      {['hundreds', 'tens', 'ones'].map((name, i) => (
        <g key={name}>
          <Box x={75 + i * 75} y={90} w={64} h={62} fill="#eef2ff" />
          <T x={75 + i * 75} y={42} size={13}>{name}</T>
        </g>
      ))}
      <T x={225 - s * 75} y={90} size={38} fill={BLUE}>6</T>
      <T x={225} y={90} size={38} on={s > 0} delay={0.5}>0</T>
      <T x={150} y={90} size={38} on={s > 1} delay={0.5}>0</T>
      <T x={150} y={148} size={18}>{['10 ones = 1 ten', '6 × 10 = 60', '6 × 100 = 600'][s]}</T>
    </>
  ),
  round: (s) => {
    const n = line(30, 40)
    return (
      <>
        {n.draw()}
        <Dot x={n.at(s > 1 ? 35 : 38)} y={n.y} r={8} fill={ORANGE} />
        {n.hop(38, 40, s === 1, 0, undefined, GREEN)}
        {n.hop(35, 40, s > 1, 0.4, undefined, GREEN)}
        <Dot x={n.at(40)} y={n.y} r={8} fill={GREEN} on={s > 0} delay={0.5} />
      </>
    )
  },

  add: (s) => (
    <>
      {each(5, (i) => <Dot key={i} x={s ? 78 + i * 36 : i < 3 ? 30 + i * 36 : 200 + (i - 3) * 36} y={75} r={15} fill={i > 2 ? ORANGE : BLUE} label={s > 1 && i > 1 ? i + 1 : undefined} delay={s > 1 ? (i - 2) * 0.4 : 0} />)}
      <T x={150} y={130} size={26}>{s > 1 ? '3 + 2 = 5' : '3 + 2'}</T>
    </>
  ),
  three: (s) => (
    <>
      <Dot x={60} y={60} r={24} label="9" />
      <Dot x={s ? 170 : 150} y={60} r={24} fill={ORANGE} label="6" />
      <Dot x={s ? 215 : 240} y={60} r={24} fill={ORANGE} label="4" />
      <T x={192} y={105} on={s > 0} fill="#b0490f" size={24}>10</T>
      <T x={150} y={145} on={s > 1} size={26}>10 + 9 = 19</T>
    </>
  ),
  maketen: (s) => (
    <>
      {each(10, (i) => <Box key={i} x={36 + (i % 5) * 28} y={60 + Math.floor(i / 5) * 28} w={28} h={28} fill="#fff" stroke={GREY} />)}
      {each(8, (i) => <Dot key={i} x={36 + (i % 5) * 28} y={60 + Math.floor(i / 5) * 28} />)}
      {each(5, (i) => <Dot key={i} fill={ORANGE} x={s && i < 2 ? 120 + i * 28 : 196 + (i % 3) * 28 + (i > 2 ? 14 : 0)} y={s && i < 2 ? 88 : 60 + Math.floor(i / 3) * 28} delay={s === 1 ? i * 0.3 : 0} />)}
      <T x={150} y={140} size={26}>{s > 1 ? '10 + 3 = 13' : '8 + 5'}</T>
    </>
  ),
  doubles: (s) => (
    <>
      {each(4, (i) => <Dot key={i} x={85 + i * 32} y={50} r={13} />)}
      {each(5, (i) => <Dot key={i} x={85 + i * 32} y={88} r={13} fill={i === 4 ? GREEN : ORANGE} on={i < 4 || s > 0} />)}
      <T x={150} y={138} size={26}>{['4 + 4 = 8', '4 + 5', '4 + 5 = 9'][s]}</T>
    </>
  ),
  twin: (s) => (
    <>
      {each(8, (i) => <Dot key={i} x={s ? (i % 2 ? 200 : 50) + Math.floor(i / 4) * 34 + 8 : 48 + i * 29} y={s ? 60 + (Math.floor(i / 2) % 2) * 34 : 78} fill={s && i % 2 ? ORANGE : BLUE} delay={s === 1 ? i * 0.12 : 0} />)}
      <T x={75} y={138} on={s > 1} size={28}>4</T>
      <T x={225} y={138} on={s > 1} size={28}>4</T>
    </>
  ),
  missing: (s) => (
    <>
      {bar(30, 45, 240, GREEN, '8')}
      {bar(30, 85, 150, BLUE, '5')}
      {bar(180, 85, 90, s > 1 ? ORANGE : '#fff', s > 1 ? '3' : '?', s > 0, s > 1 ? undefined : ORANGE)}
      {each(3, (i) => <T key={i} x={195 + i * 30} y={125} on={s > 1} delay={i * 0.4}>{6 + i}</T>)}
    </>
  ),
  undo: (s) => (
    <>
      {each(5, (i) => <Dot key={i} x={(s ? 38 : 24) + i * 30} y={75} r={13} />)}
      {each(3, (i) => <Dot key={i} x={(s ? 188 : 216) + i * 30} y={s ? 75 : 45} r={13} fill={ORANGE} />)}
      <T x={150} y={135} size={26} on={s > 1}>5 + 3 = 8</T>
    </>
  ),
  take: (s) => (
    <>
      {each(5, (i) => <Dot key={i} x={78 + i * 36} y={s && i > 2 ? 20 : 78} r={15} fill={s && i > 2 ? GREY : BLUE} on={s < 2 || i < 3} label={s > 1 ? i + 1 : undefined} />)}
      <T x={150} y={132} size={26}>{s > 1 ? '5 − 2 = 3' : s ? '5 − 2' : '5'}</T>
    </>
  ),
  cross: (s) => {
    const n = line(5, 14)
    return (
      <>
        {n.draw()}
        {n.hop(13, 10, true, 0.3, '− 3')}
        {n.hop(10, 8, s > 1, 0, '− 2', GREEN)}
        <Dot x={n.at(s > 1 ? 8 : 10)} y={n.y} r={8} />
      </>
    )
  },
  difference: (s) => (
    <>
      {each(7, (i) => <Box key={i} x={60 + i * 30} y={55} w={30} h={34} fill={s && i > 3 ? GREEN : BLUE} />)}
      {each(4, (i) => <Box key={i} x={60 + i * 30} y={95} w={30} h={34} fill={ORANGE} />)}
      <L d="M165 78 V120" on={s > 0} stroke={GREY} />
      <T x={210} y={95} on={s > 0} fill={GREEN}>{s > 1 ? '3' : '?'}</T>
      <T x={150} y={142} on={s > 1} size={26}>7 − 4 = 3</T>
    </>
  ),
  morethan: (s) => (
    <>
      {bar(40, 50, 120, BLUE, '4')}
      {bar(40, 92, 120, ORANGE, '4', s > 0)}
      {bar(160, 92, 90, GREEN, '3', s > 0)}
      <T x={150} y={140} on={s > 1} size={26}>4 + 3 = 7</T>
    </>
  ),
  together: (s) => (
    <>
      <Emoji x={24} y={42} size={26}>🐵</Emoji>
      <Emoji x={24} y={84} size={26}>🐲</Emoji>
      {bar(50, 42, 120, BLUE, '4')}
      {bar(50, 84, 120, ORANGE, '4')}
      {bar(170, 84, 90, GREEN, '3')}
      <T x={150} y={136} on={s > 0} size={26}>{s > 1 ? '4 + 7 = 11' : '4 + 3 = 7'}</T>
    </>
  ),
  coladd: (s) => <Column top="37" bottom="25" sign="+" carry={s > 0 ? '1' : ''} sum={[s > 1 ? '6' : '', s > 0 ? '2' : '']} side={['7 + 5 = 12', '12 = 1 ten, 2 ones', '1 + 3 + 2 = 6'][s]} hot={s > 1 ? 0 : 1} />,
  colsub: (s) => <Column top="52" bottom="27" sign="−" trade={s > 0 ? ['4', '12'] : undefined} sum={[s > 1 ? '2' : '', s > 0 ? '5' : '']} side={['2 − 7 ?', '12 − 7 = 5', '4 − 2 = 2'][s]} hot={s > 1 ? 0 : 1} />,
  equal: (s) => <Scale left={s ? '5' : '3 + 2'} right={s ? '5' : '4 + 1'} sign="=" good={s > 1} />,
  balance: (s) => <Scale left={s ? '11' : '7 + 4'} right={s > 1 ? '6 + 5' : '? + 5'} sign="=" good={s > 1} />,

  rows: (s) => (
    <>
      <g className="scene-move" style={{ transform: s > 1 ? 'translate(150px,68px) rotate(90deg) scale(0.88)' : 'translate(150px,68px)' }}>
        {each(3, (r) => each(4, (c) => <Dot key={r + '-' + c} x={(c - 1.5) * 34} y={(r - 1) * 34} r={13} fill={[BLUE, ORANGE, GREEN][r]} delay={s ? 0 : r * 0.3} />))}
      </g>
      {each(3, (r) => <T key={r} x={245} y={34 + r * 34} on={s === 1} delay={r * 0.4}>{4 * (r + 1)}</T>)}
      <T x={150} y={148} size={24}>{['3 rows of 4', '3 × 4 = 12', '4 × 3 = 12'][s]}</T>
    </>
  ),
  split: (s) => (
    <>
      <Box x={s ? 105 : 110} y={75} w={150} h={80} fill={BLUE} label={s ? '60' : undefined} />
      <Box x={s ? 225 : 215} y={75} w={60} h={80} fill={ORANGE} label={s ? '24' : undefined} dark />
      <T x={s ? 105 : 110} y={22}>10</T>
      <T x={s ? 225 : 215} y={22}>4</T>
      <T x={16} y={75}>6</T>
      <T x={150} y={145} size={24} on={s > 1}>60 + 24 = 84</T>
    </>
  ),
  share: (s) => (
    <>
      {each(3, (i) => <Emoji key={i} x={60 + i * 90} y={148}>{['🐵', '🐲', '🤖'][i]}</Emoji>)}
      {each(12, (i) => <Emoji key={i} size={20} x={s ? 48 + (i % 3) * 90 + (Math.floor(i / 3) % 2) * 24 : 28 + i * 22} y={s ? 80 + Math.floor(i / 6) * 24 : 32} delay={s === 1 ? i * 0.15 : 0}>🍎</Emoji>)}
      <T x={150} y={35} size={24} on={s > 1}>12 ÷ 3 = 4</T>
    </>
  ),
  groups: (s) => (
    <>
      {each(12, (i) => <Dot key={i} x={(s ? 30 + Math.floor(i / 3) * 12 : 48) + i * 18.5} y={70} r={8} />)}
      {each(4, (g) => (
        <M key={g} x={48.5 + g * 67.5} y={70} on={s > 0} delay={g * 0.35}>
          <rect x="-31" y="-20" width="62" height="40" rx="20" fill="none" stroke={ORANGE} strokeWidth="3" />
        </M>
      ))}
      {each(4, (g) => <T key={g} x={48.5 + g * 67.5} y={108} on={s > 0} delay={g * 0.35}>{g + 1}</T>)}
      <T x={150} y={145} size={24} on={s > 1}>12 ÷ 3 = 4</T>
    </>
  ),
  remainder: (s) => (
    <>
      {each(3, (g) => <Box key={g} x={50 + g * 72} y={100} w={62} h={62} fill="#fff1b8" stroke={ORANGE} />)}
      {each(14, (i) => <Emoji key={i} size={20} x={!s ? 20 + i * 20 : i < 12 ? 37 + Math.floor(i / 4) * 72 + (i % 2) * 26 : 255 + (i - 12) * 24} y={!s ? 35 : i < 12 ? 87 + (Math.floor(i / 2) % 2) * 26 : 100} delay={s === 1 ? i * 0.1 : 0}>🍎</Emoji>)}
      <T x={150} y={155} on={s > 1} size={19}>3 bags, 2 left over</T>
    </>
  ),
  roundup: (s) => (
    <>
      {each(4, (g) => <Emoji key={g} size={46} x={40 + g * 72} y={104} on={g < 3 || s > 1}>🚗</Emoji>)}
      {each(14, (i) => <Dot key={i} r={6} fill={i < 12 ? BLUE : ORANGE} x={!s ? 22 + i * 19.5 : i < 12 ? 16 + Math.floor(i / 4) * 72 + (i % 4) * 16 : 248 + (i - 12) * 16} y={!s ? 30 : i < 12 || s > 1 ? 70 : 34} delay={s === 1 ? i * 0.08 : 0} />)}
      <T x={150} y={150} on={s > 1}>3 + 1 = 4 cars</T>
    </>
  ),
  longdiv: (s) => (
    <>
      <T x={150} y={26} size={24}>{s > 1 ? '84 ÷ 3 = 28' : '84 ÷ 3'}</T>
      {each(3, (g) => <Box key={g} x={55 + g * 95} y={122} w={84} h={76} fill="#eef2ff" />)}
      {each(6, (i) => <Box key={i} x={36 + Math.floor(i / 2) * 95 + (i % 2) * 14} y={122} w={10} h={60} fill={BLUE} />)}
      {each(2, (i) => <Box key={i} x={105 + i * 14} y={62} w={10} h={30} fill={BLUE} on={s === 0} />)}
      {each(24, (i) => <Box key={i} x={s > 1 ? 66 + (i % 3) * 95 + (Math.floor(i / 3) % 2) * 12 : 80 + (i % 12) * 12} y={s > 1 ? 98 + Math.floor(i / 6) * 14 : 56 + Math.floor(i / 12) * 13} w={10} h={10} fill={ORANGE} on={s > 0} delay={s > 1 ? i * 0.03 : 0} />)}
      {each(4, (i) => <Box key={i} x={172 + i * 13} y={62} w={10} h={10} fill={ORANGE} on={s === 0} />)}
    </>
  ),

  fraction: (s) => (
    <>
      {pie(4, 110, 85, (i) => (s === 0 ? PALE : i < 3 || s > 2 ? BLUE : PALE), 65)}
      <F x={225} y={85} a={s > 2 ? 4 : 3} b={4} size={38} on={s > 1} />
      <T x={225} y={150} on={s > 2}>= 1</T>
    </>
  ),
  fraccompare: (s) => (
    <>
      {s < 2 ? pie(2, 80, 75, (i) => (i ? PALE : BLUE), 55) : pie(4, 80, 75, (i) => (i < 3 ? BLUE : PALE), 55)}
      {pie(4, 220, 75, (i) => (i ? PALE : ORANGE), 55)}
      <F key={'f' + s} x={80} y={150} a={s < 2 ? 1 : 3} b={s < 2 ? 2 : 4} size={16} on={s > 0} />
      <F x={220} y={150} a={1} b={4} size={16} on={s > 0} />
      <T x={150} y={75} size={30} on={s > 0}>&gt;</T>
    </>
  ),
  fracset: (s) => (
    <>
      {each(3, (g) => <Box key={g} x={60 + g * 90} y={72} w={80} h={80} fill={s > 1 && g < 2 ? '#ffe08a' : '#eef2ff'} />)}
      {each(12, (i) => <Dot key={i} x={44 + Math.floor(i / 4) * 90 + (i % 2) * 32} y={56 + (Math.floor(i / 2) % 2) * 32} />)}
      {each(3, (g) => <T key={g} x={60 + g * 90} y={130} on={s > 0}>4</T>)}
      <T x={105} y={154} on={s > 1} fill={BLUE}>4 + 4 = 8</T>
    </>
  ),
  equivalent: (s) => (
    <>
      {parts(2, 30, 50, 170, (i) => (i ? PALE : BLUE))}
      {parts(4, 30, 100, 170, (i) => (i < 2 ? BLUE : PALE), s > 0)}
      <F x={245} y={48} a={1} b={2} size={18} />
      <F x={245} y={100} a={2} b={4} size={18} on={s > 0} />
      <T x={150} y={150} on={s > 1} size={18}>top × 2, bottom × 2</T>
    </>
  ),
  fracadd: (s) => (
    <>
      {parts(6, 30, 60, 240, (i) => (i < 2 ? BLUE : i < 5 && s < 3 ? ORANGE : PALE), true, 44)}
      <F x={65} y={118} a={s > 2 ? 5 : 2} b={6} />
      <T x={95} y={118}>{s > 2 ? '−' : '+'}</T>
      <F x={125} y={118} a={3} b={6} />
      <T x={160} y={118}>=</T>
      <F x={200} y={118} a={s > 2 ? 2 : s ? 5 : '?'} b={s > 1 ? 6 : '?'} fill={BLUE} />
    </>
  ),
  mixed: (s) => (
    <>
      {pie(4, 80, 70, () => BLUE, 48)}
      {each(4, (i) => (
        <M key={i} x={200} y={70}>
          <path d={slice(i, 4, 48)} fill={i ? '#fff' : ORANGE} stroke={i ? GREY : '#fff'} strokeWidth="2" strokeDasharray={i ? '4 3' : undefined} />
        </M>
      ))}
      {s === 1 ? (
        <>
          <T x={80} y={142} size={26}>1</T>
          <F x={200} y={142} a={1} b={4} size={18} />
        </>
      ) : (
        <>
          <F x={80} y={142} a={4} b={4} size={18} />
          <F x={200} y={142} a={1} b={4} size={18} />
          <F x={265} y={70} a={5} b={4} size={24} fill={BLUE} />
        </>
      )}
    </>
  ),
  fractimes: (s) => (
    <>
      {parts(8, 30, 60, 240, (i) => (i < 2 ? BLUE : i < 4 ? ORANGE : i < 6 ? GREEN : PALE), true, 44)}
      {each(6, (i) => <T key={i} x={45 + i * 30} y={60} on={s > 0} fill="#fff" delay={i * 0.2}>{i + 1}</T>)}
      <T x={95} y={122}>3 ×</T>
      <F x={132} y={122} a={2} b={8} />
      <T x={165} y={122}>=</T>
      <F x={200} y={122} a={s > 0 ? 6 : '?'} b={s > 1 ? 8 : '?'} fill={BLUE} />
    </>
  ),
  fracfit: (s) => (
    <>
      {pie(3, 85, 72, (i) => [BLUE, ORANGE, GREEN][i], 52)}
      {pie(3, 215, 72, (i) => [BLUE, ORANGE, GREEN][i], 52)}
      {each(6, (i) => {
        const turn = ((i % 3) + 0.5) * 120 * (Math.PI / 180)
        return <T key={i} x={(i < 3 ? 85 : 215) + 28 * Math.sin(turn)} y={72 - 28 * Math.cos(turn)} fill="#fff" on={i < 3 ? s > 0 : s > 1} delay={(i % 3) * 0.25}>{i + 1}</T>
      })}
      <T x={150} y={148} size={24}>{s > 1 ? '2 × 3 = 6' : 'How many fit?'}</T>
    </>
  ),
  common: (s) => (
    <>
      {parts(s ? 6 : 2, 30, 38, 180, (i) => (i < (s ? 3 : 1) ? BLUE : PALE))}
      {parts(s ? 6 : 3, 30, 86, 180, (i) => (i < (s ? 2 : 1) ? ORANGE : PALE))}
      <F key={'a' + Math.min(s, 1)} x={245} y={38} a={s ? 3 : 1} b={s ? 6 : 2} size={18} />
      <F key={'b' + Math.min(s, 1)} x={245} y={86} a={s ? 2 : 1} b={s ? 6 : 3} size={18} />
      <M x={0} y={0} on={s > 1}>
        {parts(6, 30, 138, 180, (i) => (i < 3 ? BLUE : i < 5 ? ORANGE : PALE))}
      </M>
      <F x={245} y={138} a={5} b={6} size={18} on={s > 1} />
    </>
  ),
  fracmulti: (s) => (
    <>
      {squares(2, 4, 40, 25, 46, (r, c) => (c < 3 ? (s && r === 0 ? BLUE : '#8fb0f5') : '#eef2ff'))}
      <L d="M34 71 H230" on={s > 0} stroke={ORANGE} width={4} />
      <T x={150} y={145} on={s < 2} size={22}>half of 3/4</T>
      <F x={262} y={71} a={3} b={8} size={26} on={s > 1} fill={BLUE} />
    </>
  ),
  fracdiv: (s) => (
    <>
      {parts(8, 30, 60, 240, (i) => (i < 6 ? BLUE : PALE), true, 44)}
      {each(3, (i) => <L key={i} d={`M${90 + i * 60} 30 V90`} stroke={INK} />)}
      {each(6, (i) => <T key={i} x={45 + i * 30} y={60} on={s > 0} fill="#fff" delay={i * 0.25}>{i + 1}</T>)}
      {s < 2 ? (
        <>
          <F x={120} y={125} a={3} b={4} />
          <T x={150} y={125}>÷</T>
          <F x={180} y={125} a={1} b={8} />
        </>
      ) : (
        <>
          <F x={70} y={125} a={3} b={4} />
          <T x={98} y={125}>×</T>
          <F x={126} y={125} a={8} b={1} fill={ORANGE} />
          <T x={155} y={125}>=</T>
          <F x={188} y={125} a={24} b={4} />
          <T x={235} y={125}>= 6</T>
        </>
      )}
    </>
  ),

  decimal: (s) => (
    <>
      {squares(10, 10, 20, 10, 15, (r, c) => (s === 0 ? (c === 0 ? BLUE : PALE) : s === 1 ? (c === 0 ? (r === 9 ? ORANGE : BLUE) : PALE) : c < 3 ? BLUE : c === 3 && r > 5 ? ORANGE : PALE))}
      <T key={s} x={235} y={80} size={36}>{['0.1', '0.01', '0.34'][s]}</T>
    </>
  ),
  decfrac: (s) =>
    s < 2 ? (
      <>
        {parts(10, 30, 50, 240, (i) => (i < 7 ? BLUE : PALE), true, 44)}
        <F x={100} y={118} a={7} b={10} size={28} />
        <T x={150} y={118} on={s > 0}>=</T>
        <T x={205} y={118} on={s > 0} size={34}>0.7</T>
      </>
    ) : (
      <>
        {squares(10, 10, 20, 10, 15, (r, c) => (c === 0 && r > 2 ? BLUE : PALE))}
        <T x={235} y={80} size={36}>0.07</T>
      </>
    ),
  decadd: (s) => (
    <>
      <path d="M150 12 V150" stroke={GREY} strokeWidth="3" strokeDasharray="5 5" />
      <Digits text={['3', '.', '5', s > 0 ? '0' : '']} y={35} hot={s === 1 ? 3 : -1} />
      <T x={80} y={82} size={30}>+</T>
      <Digits text={['0', '.', '2', '5']} y={82} />
      <path d="M70 106 H230" stroke={INK} strokeWidth="3" />
      {s > 1 && <Digits text={['3', '.', '7', '5']} y={132} fill={BLUE} />}
    </>
  ),
  deccompare: (s) => (
    <>
      {[[50, 0.5], [35, 0.35]].map(([n], side) => (
        <g key={side}>
          {squares(10, 10, 25 + side * 145, 8, 11, (r, c) => (c * 10 + r < n ? (side ? ORANGE : BLUE) : PALE))}
          <T x={80 + side * 145} y={142} size={26} fill={s > 1 && !side ? GREEN : INK}>{side ? '0.35' : s ? '0.50' : '0.5'}</T>
        </g>
      ))}
      <T x={152} y={62} on={s > 1} size={28}>&gt;</T>
    </>
  ),
  decmul: board('1.2 × 3', '12 × 3 = 36', '1.2 × 3 = 3.6'),
  decdiv: board('3.6 ÷ 3', '36 ÷ 3 = 12 tenths', '3.6 ÷ 3 = 1.2'),
  ratio: (s) => (
    <>
      {each(3, (g) => <Box key={g} x={52 + g * 98} y={68} w={88} h={86} fill="#eef2ff" on={g === 0 || s > 0} delay={g * 0.3} />)}
      {each(3, (g) => each(5, (i) => <Dot key={g + '-' + i} fill={i < 2 ? RED : BLUE} x={(i < 2 ? 40 : 28) + (i < 2 ? i : i - 2) * 24 + g * 98} y={i < 2 ? 50 : 84} r={10} on={g === 0 || s > 0} delay={g * 0.3} />))}
      <T x={150} y={138} on={s > 1} size={19}>{s > 2 ? '3 × 2 red, 3 × 3 blue' : '6 red + 9 blue = 15'}</T>
    </>
  ),
  rate: (s) => (
    <>
      {each(3, (i) => <Emoji key={i} x={60 + i * 90} y={95} size={44}>📓</Emoji>)}
      <T x={150} y={28} size={26} on={s === 0}>$12</T>
      {each(3, (i) => <Dot key={i} x={s ? 60 + i * 90 : 150} y={s ? 45 : 28} r={20} label="$4" fill={GREEN} on={s > 0} delay={i * 0.2} />)}
      <T x={150} y={145} on={s > 0} size={24}>12 ÷ 3 = 4</T>
    </>
  ),
  mapscale: (s) => (
    <>
      <Box x={150} y={62} w={270} h={76} fill="#dff3e4" />
      <Emoji x={50} y={52} size={28}>🏠</Emoji>
      <Emoji x={250} y={52} size={28}>🏰</Emoji>
      {each(4, (i) => <Box key={i} x={75 + i * 50} y={84} w={50} h={10} fill={i % 2 ? ORANGE : BLUE} on={s > 0 || i === 0} delay={i * 0.3} />)}
      {each(4, (i) => <T key={i} x={75 + i * 50} y={112} size={16} on={s > 1 || i === 0} delay={i * 0.3}>{5 * (i + 1) + ' km'}</T>)}
      <T x={150} y={146} on={s > 1} size={24}>4 × 5 = 20 km</T>
    </>
  ),
  percent: (s) => (
    <>
      {squares(10, 10, 20, 10, 15, (r, c) => (s === 1 ? (r === 0 && c === 0 ? ORANGE : PALE) : c < 2 ? BLUE : PALE))}
      <T key={s} x={235} y={60} size={34}>{s === 1 ? '1%' : '20%'}</T>
      <T x={235} y={110} size={24} on={s > 0} fill={BLUE}>{s > 1 ? '= 60' : '= 3'}</T>
    </>
  ),
  percentwhole: (s) => (
    <>
      {parts(5, 30, 60, 240, (i) => (i === 0 || s > 1 ? BLUE : PALE), true, 40)}
      <T x={54} y={24} size={17}>20%</T>
      <T x={54} y={60} fill="#fff">60</T>
      <T x={150} y={112} on={s > 0} size={20}>1% → 60 ÷ 20 = 3</T>
      <T x={150} y={145} on={s > 1} size={24} fill={BLUE}>100% → 300</T>
    </>
  ),
  sale: (s) => (
    <>
      <Emoji x={40} y={60} size={46}>🧥</Emoji>
      {each(10, (i) => <Box key={i} x={90 + i * 20} y={s && i === 9 ? 25 : 60} w={20} h={38} fill={i === 9 ? ORANGE : BLUE} on={s < 2 || i < 9} />)}
      <T x={236} y={24} size={17} on={s === 1}>$20</T>
      <T x={150} y={130} size={26}>{['$200', '$200 − $20', '$180'][s]}</T>
    </>
  ),
  tax: (s) => (
    <>
      <Emoji x={36} y={60} size={46}>🚲</Emoji>
      <Box x={160} y={60} w={180} h={38} fill={BLUE} label="$200" />
      <Box x={256} y={60} w={9} h={38} fill={ORANGE} on={s > 0} />
      <T x={261} y={28} size={17} on={s > 0}>$10</T>
      <T x={150} y={130} size={26} on={s > 1}>200 + 10 = 210</T>
    </>
  ),
  interest: (s) => (
    <>
      <Emoji x={60} y={80} size={64}>🏦</Emoji>
      <T x={170} y={40} size={26}>$200</T>
      <Dot x={150} y={90} r={24} fill={GREEN} label="$10" on={s > 0} />
      <Dot x={215} y={90} r={24} fill={GREEN} label="$10" on={s > 1} />
      <T x={182} y={142} on={s > 1} size={24}>2 × 10 = 20</T>
    </>
  ),

  names: (s) => art.flat([2, 0, 1][s]),
  flat: (s) => (
    <>
      <Poly sides={3} x={150} y={92} r={62} on={s === 0} />
      {s === 0 && ([[150, 50, 104, 122], [104, 122, 196, 122], [196, 122, 150, 50]] as const).map(([a, b, c, d], i) => <T key={i} x={(a + c) / 2 + [-22, 0, 22][i]} y={(b + d) / 2 + [-8, 18, -8][i]} delay={0.4 + i * 0.4}>{i + 1}</T>)}
      <Box x={90} y={85} w={72} h={72} on={s === 1} />
      <Box x={210} y={85} w={110} h={58} fill={GREEN} on={s === 1} />
      <Dot x={150} y={85} r={55} on={s === 2} fill={ORANGE} />
      <Poly sides={5} x={85} y={88} r={50} on={s === 3} />
      <Poly sides={6} x={215} y={85} r={50} fill={GREEN} on={s === 3} />
    </>
  ),
  solid: (s) => (
    <>
      <Dot x={85} y={85} r={42} on={s === 0} />
      <Solid name="sphere" x={s === 0 ? 215 : 85} y={75} size={1.15} on={s < 2} />
      <Solid name="cube" x={215} y={75} size={1.1} on={s === 1} />
      <Solid name="cylinder" x={85} y={75} size={1.1} on={s === 2} />
      <Solid name="cone" x={215} y={75} size={1.1} on={s === 2} />
      <T x={85} y={148}>{['flat', 'sphere', 'cylinder'][s]}</T>
      <T x={215} y={148}>{['solid', 'cube', 'cone'][s]}</T>
    </>
  ),
  faces: (s) => (
    <>
      <Solid name="cylinder" x={85} y={75} size={1.2} on={s < 2} />
      <Solid name="cone" x={215} y={75} size={1.2} on={s < 2} />
      <Solid name="cube" x={85} y={75} size={1.2} on={s > 1} />
      <Solid name="sphere" x={215} y={75} size={1.2} on={s > 1} />
      <T x={85} y={148} on={s > 0} size={26}>{s > 1 ? 6 : 2}</T>
      <T x={215} y={148} on={s > 0} size={26}>{s > 1 ? 0 : 1}</T>
    </>
  ),
  cube: (s) => (
    <>
      <path d="M85 60 H175 V150 H85 Z M85 60 L120 25 H210 L175 60 Z M175 60 L210 25 V115 L175 150 Z" fill={s ? 'none' : PALE} stroke={BLUE} strokeWidth="3" strokeLinejoin="round" />
      <path d="M85 150 L120 115 H210 M120 115 V25" fill="none" stroke={BLUE} strokeWidth="2" strokeDasharray="5 5" />
      {s === 1 && ['M85 60 H175', 'M175 60 V150', 'M175 150 H85', 'M85 150 V60', 'M85 60 L120 25', 'M175 60 L210 25', 'M175 150 L210 115', 'M85 150 L120 115', 'M120 25 H210', 'M210 25 V115', 'M210 115 H120', 'M120 115 V25'].map((d, i) => <Trace key={d} d={d} delay={i * 0.12} />)}
      {([[85, 60], [175, 60], [175, 150], [85, 150], [120, 25], [210, 25], [210, 115], [120, 115]] as const).map(([x, y], i) => <Dot key={i} x={x} y={y} r={8} fill={ORANGE} on={s === 2} delay={i * 0.12} />)}
      <T key={s} x={258} y={90} size={44}>{[6, 12, 8][s]}</T>
    </>
  ),
  build: (s) => (
    <>
      <M x={s ? 150 : 100} y={85}>
        <path d="M-45 -45 V45 H45 Z" fill={BLUE} stroke="#fff" strokeWidth="2" />
      </M>
      <M x={s ? 150 : 200} y={85}>
        <path d="M-45 -45 H45 V45 Z" fill={ORANGE} stroke="#fff" strokeWidth="2" />
      </M>
    </>
  ),
  symmetry: (s) => (
    <>
      <Box x={150} y={85} w={110} h={110} fill={PALE} />
      <g className="scene-move" style={{ transform: s === 0 ? 'translateX(150px) scaleX(-0.55)' : 'translateX(150px) scaleX(1)' }}>
        <rect x="0" y="30" width="55" height="110" fill={BLUE} opacity="0.75" />
      </g>
      <L d="M150 18 V152" stroke={ORANGE} width={4} />
      <L d="M83 85 H217" on={s > 1} stroke={ORANGE} width={4} delay={0.2} />
      <L d="M88 23 L212 147" on={s > 1} stroke={ORANGE} width={4} delay={0.6} />
      <L d="M212 23 L88 147" on={s > 1} stroke={ORANGE} width={4} delay={1} />
    </>
  ),
  turns: (s) => {
    const quarters = [1, 2, 4][s] ?? 0
    return (
      <>
        <circle cx="110" cy="85" r="62" fill="#eef2ff" stroke={GREY} strokeWidth="3" />
        {each(4, (i) => (
          <M key={i} x={110} y={85} on={i < quarters}>
            <path d={slice(i, 4, 62)} fill={i % 2 ? '#8fb0f5' : PALE} />
          </M>
        ))}
        <g transform="translate(110 85)">
          <g className="scene-move" style={{ transform: `rotate(${quarters * 90}deg)` }}>
            <path d="M0 10 V-42 M-11 -30 L0 -46 L11 -30" stroke={ORANGE} strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
        <T key={s} x={235} y={85} size={36}>{quarters * 90}°</T>
      </>
    )
  },
  lineangle: (s) =>
    s < 2 ? (
      <>
        <M x={150} y={120}>
          <path d="M-60 0 A60 60 0 0 1 60 0 Z" fill={PALE} />
        </M>
        <M x={150} y={120} on={s > 0}>
          <path d="M0 0 H60 A60 60 0 0 0 20.5 -56.4 Z" fill={ORANGE} />
        </M>
        <path d="M30 120 H270" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <L d="M150 120 L184 26" on={s > 0} />
        <T x={s ? 188 : 150} y={s ? 98 : 92} size={18}>{s ? '70°' : '180°'}</T>
        <T x={120} y={92} on={s > 0} size={18}>110°</T>
      </>
    ) : (
      <>
        {pie(3, 150, 80, (i) => [BLUE, ORANGE, PALE][i], 62)}
        <T x={182} y={62} size={16} fill="#fff">120°</T>
        <T x={150} y={116} size={16}>120°</T>
        <T x={118} y={62} size={20}>?</T>
        <T x={150} y={156} size={19}>360 − 120 − 120 = 120</T>
      </>
    ),
  triangle: (s) => {
    const wedge = (from: number) => {
      const p = (deg: number) => `${46 * Math.cos((deg * Math.PI) / 180)} ${-46 * Math.sin((deg * Math.PI) / 180)}`
      return `M0 0 L${p(from)} A46 46 0 0 0 ${p(from + 60)} Z`
    }
    const corners = [[80, 138, 0, BLUE], [220, 138, 120, ORANGE], [150, 17, 240, GREEN]] as const
    const place = [[150, 138, 0], [150, 138, 120], [150, 138, -180]] as const
    return (
      <>
        <path d="M80 138 H220 L150 17 Z" fill={s ? 'none' : '#eef2ff'} stroke={s ? GREY : INK} strokeWidth="3" strokeLinejoin="round" strokeDasharray={s ? '5 5' : undefined} />
        {corners.map(([x, y, from, fill], i) => (
          <g key={i} className="scene-move" style={{ transform: s ? `translate(${place[i][0]}px, ${place[i][1]}px) rotate(${i === 2 ? 180 : 0}deg)` : `translate(${x}px, ${y}px) rotate(0deg)` }}>
            <path d={wedge(from)} fill={fill} />
          </g>
        ))}
        <L d="M40 138 H260" on={s > 0} width={4} />
        <T x={255} y={60} on={s > 0} size={26}>180°</T>
        <T x={150} y={158} on={s > 1} size={18}>180 − 60 − 60 = 60</T>
      </>
    )
  },
  outside: (s) => (
    <>
      <rect x="70" y="35" width="100" height="100" fill="#eef2ff" stroke={BLUE} strokeWidth="4" />
      {([[70, 35], [170, 35], [170, 135], [70, 135]] as const).map(([x, y], i) => <Dot key={i} x={x} y={y} r={13} fill={ORANGE} label={i + 1} on={s > 1} delay={i * 0.2} />)}
      <Emoji x={s ? 70 : 170} y={35} size={28} on={s < 2}>🐜</Emoji>
      <T key={s} x={235} y={85} size={30} on={s > 0}>{s > 1 ? '90°' : '360°'}</T>
    </>
  ),
  coord: (s) =>
    plane(
      <>
        <L d={`M${px(0)} ${py(0)} H${px(3)}`} stroke={ORANGE} width={5} />
        <L d={`M${px(3)} ${py(0)} V${py(2)}`} stroke={GREEN} width={5} on={s > 0} />
        <Dot x={px(3)} y={s ? py(2) : py(0)} r={8} />
        <T x={px(3) - 6} y={py(2) - 20} on={s > 1} size={18}>(3, 2)</T>
      </>,
    ),
  coorddist: (s) => {
    const n = line(-3, 4)
    return (
      <>
        {n.draw()}
        <Dot x={n.at(-2)} y={n.y} r={8} />
        <Dot x={n.at(3)} y={n.y} r={8} fill={ORANGE} />
        <T x={n.at(-2)} y={n.y + 44}>A</T>
        <T x={n.at(3)} y={n.y + 44}>B</T>
        {n.hop(-2, 0, s > 0, 0, '2')}
        {n.hop(0, 3, s > 0, 0.4, '3', GREEN)}
        <T x={150} y={18} on={s > 1} size={24}>2 + 3 = 5</T>
      </>
    )
  },
  reflect: (s) =>
    plane(
      <>
        <Dot x={px(3)} y={py(2)} r={8} />
        <T x={px(3) - 4} y={py(2) - 20} size={16}>(3, 2)</T>
        <L d={s > 1 ? `M${px(-4)} ${py(0)} H${px(4)}` : `M${px(0)} ${py(4)} V${py(-4)}`} stroke={ORANGE} width={5} />
        <Dot x={s === 0 ? px(3) : s === 1 ? px(-3) : px(3)} y={s > 1 ? py(-2) : py(2)} r={8} fill={GREEN} on={s > 0} />
        <T x={s > 1 ? px(3) - 6 : px(-3) + 4} y={s > 1 ? py(-2) + 22 : py(2) - 20} on={s > 0} size={16}>{s > 1 ? '(3, −2)' : '(−3, 2)'}</T>
      </>,
    ),
  around: (s) => (
    <>
      <circle cx="80" cy="70" r="36" fill="#eef2ff" stroke={BLUE} strokeWidth="4" />
      <L d="M80 70 H116" stroke={ORANGE} width={5} />
      <L d="M80 70 H44" stroke={ORANGE} width={5} on={s > 0} />
      <circle cx="80" cy="70" r="4" fill={INK} />
      {each(3, (i) => <Box key={i} x={45 + i * 72} y={145} w={72} h={10} fill={i % 2 ? '#ffb98c' : ORANGE} on={s > 1} delay={i * 0.35} />)}
      <Box x={230} y={145} w={10} h={10} fill={GREEN} on={s > 1} delay={1.1} />
      <T x={215} y={70} size={22}>{['radius', '2 × radius', '3.14 widths'][s]}</T>
    </>
  ),
  circlearea: (s) => (
    <>
      <circle cx="85" cy="85" r="60" fill="#eef2ff" stroke={BLUE} strokeWidth="4" />
      {([[1, -1], [-1, -1], [-1, 1]] as const).map(([x, y], i) => (
        <M key={i} x={85} y={85} on={i === 0 || s > 0} delay={i * 0.35}>
          <rect x={x < 0 ? -60 : 0} y={y < 0 ? -60 : 0} width="60" height="60" fill={ORANGE} opacity="0.5" stroke={INK} strokeWidth="2" />
        </M>
      ))}
      <L d="M85 85 H145" width={4} />
      <T x={115} y={98} size={16}>r</T>
      <T x={226} y={85} size={22}>{['r × r', '3 and a bit', '3.14 × r × r'][s]}</T>
    </>
  ),

  length: (s) => (
    <>
      <path d="M45 25 V135" stroke={GREY} strokeWidth="3" strokeDasharray="5 5" />
      <Box x={145} y={50} w={200} h={24} fill={BLUE} />
      <Box x={45 + 60} y={110} w={120} h={24} fill={ORANGE} />
      {each(5, (i) => <T key={i} x={65 + i * 40} y={80} on={s > 0} delay={i * 0.3} size={18}>{i + 1}</T>)}
      {each(4, (i) => <L key={i} d={`M${85 + i * 40} 38 V62`} stroke="#fff" on={s > 0} delay={i * 0.3} />)}
      <T x={266} y={50} on={s > 1} size={24}>5</T>
    </>
  ),
  perimeter: (s) => (
    <>
      <rect x="65" y="40" width={s > 1 ? 80 : 130} height="80" fill="#eef2ff" />
      <Trace key={s > 1 ? 'square' : 'rect'} d={s > 1 ? 'M65 40 H145 V120 H65 Z' : 'M65 40 H195 V120 H65 Z'} slow />
      {s < 2 && ([[130, 24, 5], [212, 80, 3], [130, 138, 5], [48, 80, 3]] as const).map(([x, y, v], i) => <T key={i} x={x} y={y} on={s > 0} delay={i * 0.4}>{v}</T>)}
      <T x={105} y={140} on={s > 1}>4</T>
      <T key={s} x={250} y={80} size={24} on={s > 0} delay={0.8}>{s > 1 ? '4 × 4' : '16'}</T>
    </>
  ),
  sideback: (s) =>
    s < 2 ? (
      <>
        <rect x="50" y="35" width="95" height="95" fill="#eef2ff" />
        <Trace d="M50 35 H145 V130 H50 Z" slow />
        {([[97, 20], [160, 83], [97, 147], [35, 83]] as const).map(([x, y], i) => <T key={i} x={x} y={y} on={s > 0} delay={i * 0.2}>4</T>)}
        <T key={s} x={236} y={83} size={20}>{s ? '16 ÷ 4 = 4' : '16'}</T>
      </>
    ) : (
      <>
        <rect x="40" y="45" width="130" height="80" fill="#eef2ff" />
        <path d="M40 45 V125 H170" fill="none" stroke={GREY} strokeWidth="4" />
        <Trace d="M40 45 H170 V125" slow />
        <T x={105} y={28}>?</T>
        <T x={184} y={85}>3</T>
        <T x={245} y={70} size={20}>5 + 3 = 8</T>
      </>
    ),
  area: (s) => (
    <>
      <rect x="55" y="22" width="180" height="108" fill="#eef2ff" stroke={s ? 'none' : INK} strokeWidth="3" />
      {squares(3, 5, 55, 22, 36, (r) => [BLUE, ORANGE, GREEN][r], () => s > 0, (r, c) => (s === 1 ? r * 0.6 + c * 0.1 : 0))}
      <T x={145} y={148} on={s > 1}>5</T>
      <T x={36} y={76} on={s > 1}>3</T>
      <T x={268} y={76} on={s > 1} size={26} fill={BLUE}>15</T>
    </>
  ),
  areaback: (s) =>
    s < 3 ? (
      <>
        {squares(3, 5, 70, 20, 34, (r) => [BLUE, ORANGE, GREEN][r], (r) => s > 0 || r === 0, (r) => r * 0.4)}
        <T x={155} y={140}>5</T>
        <T x={45} y={71}>{s > 1 ? '3' : '?'}</T>
        <T x={270} y={71} size={26}>15</T>
      </>
    ) : (
      <>
        {squares(5, 5, 90, 10, 24, () => BLUE)}
        <T x={150} y={148}>5</T>
        <T x={70} y={70}>5</T>
        <T x={250} y={70} size={26}>25</T>
      </>
    ),
  lfloor: (s) => (
    <>
      <path d="M60 25 H170 V80 H225 V135 H60 Z" fill={BLUE} />
      <Box x={197.5} y={52.5} w={55} h={55} fill={s > 1 ? '#fff' : ORANGE} stroke={ORANGE} label={s > 1 ? '4' : undefined} dark />
      <T x={125} y={92} fill="#fff" size={28}>{s === 1 ? '24' : s > 1 ? '20' : ''}</T>
      <T x={142} y={152} on={s > 0}>6</T>
      <T x={44} y={80} on={s > 0}>4</T>
      <T x={240} y={52} on={s > 1} size={16}>2</T>
      <T x={197} y={13} on={s > 1} size={16}>2</T>
    </>
  ),
  slant: (s) => (
    <>
      <path d="M110 30 H210 V120 H110 Z M210 30 H260 L210 120 Z" fill={BLUE} />
      <M x={s ? 200 : 50} y={0}>
        <path d="M10 120 L60 30 V120 Z" fill={ORANGE} stroke="#fff" strokeWidth="1.5" />
      </M>
      <L d="M110 30 V120" stroke={INK} on={s === 0} />
      <T x={s ? 185 : 135} y={142} on={s > 1}>8</T>
      <T x={92} y={75} on={s > 1}>5</T>
      <T x={48} y={75} on={s > 1} size={26} fill={BLUE}>40</T>
    </>
  ),
  triarea: (s) => (
    <>
      <path d="M30 125 H150 V35 Z" fill={BLUE} />
      <M x={s ? 90 : 225} y={80} turn={s ? 180 : 0} on={s < 2}>
        <path d="M-60 45 H60 V-45 Z" fill={ORANGE} stroke="#fff" strokeWidth="1.5" />
      </M>
      {s > 1 && <path d="M30 125 V35 H150" fill="none" stroke={GREY} strokeWidth="3" strokeDasharray="5 5" />}
      <T x={90} y={146} on={s > 0}>8</T>
      <T x={166} y={80} on={s > 0}>{s > 2 ? '?' : 5}</T>
      <T key={s} x={238} y={80} size={22} on={s > 1}>{s > 2 ? '20 × 2 ÷ 8' : '20'}</T>
    </>
  ),
  trapezoid: (s) => (
    <>
      <path d="M30 125 H150 L110 45 H50 Z" fill={BLUE} />
      <M x={s ? 170 : 235} y={85} turn={s ? 180 : 0} on={s < 2} size={s ? 1 : 0.9}>
        <path d="M-60 40 H60 L20 -40 H-40 Z" fill={ORANGE} />
      </M>
      <T x={80} y={30}>4</T>
      <T x={90} y={144}>8</T>
      <T x={180} y={144} on={s === 1}>4</T>
      <T x={262} y={85} on={s === 1} size={18}>4 + 8</T>
      <T x={215} y={85} on={s > 1} size={24}>30</T>
    </>
  ),
  volume: (s) => (
    <>
      {each(4, (layer) =>
        each(2, (z) =>
          each(3, (x) => {
            const cx = 62 + x * 30 - z * 12,
              cy = 128 - layer * 27 + z * 10
            return (
              <M key={layer + '-' + z + '-' + x} x={cx} y={cy} on={layer === 0 || s > 0} delay={s === 1 ? layer * 0.3 : 0}>
                <path d="M-15 -13 H15 V13 H-15 Z" fill={layer % 2 ? '#6f97f2' : BLUE} stroke="#fff" />
                <path d="M-15 -13 L-3 -23 H27 L15 -13 Z" fill="#c4d6ff" stroke="#fff" />
                <path d="M15 -13 L27 -23 V3 L15 13 Z" fill="#1c46b8" stroke="#fff" />
              </M>
            )
          }),
        ),
      )}
      <T key={s} x={226} y={80} size={23}>{['3 × 2 = 6', '4 layers', '6 × 4 = 24', '24 ÷ 6 = 4'][s]}</T>
    </>
  ),
  surface: (s) => (
    <>
      {([[0, 0, 60, 40, BLUE], [0, 32.5, 60, 25, ORANGE], [0, -32.5, 60, 25, ORANGE], [0, 65, 60, 40, BLUE], [-42.5, 0, 25, 40, GREEN], [42.5, 0, 25, 40, GREEN]] as const).map(([x, y, w, h, fill], i) => (
        <Box key={i} x={130 + x * 1.1} y={65 + y * 1.1} w={w * 1.1} h={h * 1.1} fill={s ? fill : '#8fb0f5'} delay={i * 0.15} label={s > 1 ? i + 1 : undefined} dark={fill === ORANGE} />
      ))}
      <T x={245} y={70} size={22}>{['6 faces', '3 pairs', 'add all 6'][s]}</T>
    </>
  ),

  clock: (s) => (
    <g transform="translate(110 85)">
      <circle r="74" fill="#fff" stroke={BLUE} strokeWidth="5" />
      {each(12, (i) => (
        <text key={i} x={59 * Math.sin((i * Math.PI) / 6)} y={-59 * Math.cos((i * Math.PI) / 6)} textAnchor="middle" dominantBaseline="central" fontSize="14" fontWeight="800" fill={(s === 2 && i > 0 && i < 4) || (s === 1 && i === 0) || (s > 2 && i === 6) ? '#b0490f' : INK}>
          {i || 12}
        </text>
      ))}
      {hand(30, 90 + (s > 2 ? 15 : s === 2 ? 7.5 : 0), BLUE, 8)}
      {s > 0 && hand(46, s > 2 ? 180 : s === 2 ? 90 : 0, ORANGE, 4)}
      <circle r="5" fill={INK} />
      <T key={s} x={132} y={0} size={26}>{['3', '3:00', '3:15', '3:30'][s]}</T>
    </g>
  ),
  elapsed: (s) => {
    const at = (m: number) => 40 + (m * 220) / 35
    const arc = (a: number, b: number) => `M${at(a)} 92 Q${(at(a) + at(b)) / 2} ${60 - (b - a)} ${at(b)} 92`
    return (
      <>
        <path d="M20 100 H280" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        {([[0, '2:45'], [15, '3:00'], [35, '3:20']] as const).map(([m, t]) => (
          <g key={t}>
            <Dot x={at(m)} y={100} r={7} />
            <T x={at(m)} y={125} size={17}>{t}</T>
          </g>
        ))}
        <L d={arc(0, 15)} stroke={ORANGE} width={4} />
        <L d={arc(15, 35)} stroke={GREEN} width={4} on={s > 1} />
        <T x={(at(0) + at(15)) / 2} y={48} on={s > 0} size={18}>15</T>
        <T x={(at(15) + at(35)) / 2} y={42} on={s > 1} size={18}>20</T>
        <T x={150} y={155} on={s > 1} size={20}>{s > 2 ? '3:20 − 35 minutes = 2:45' : '35 minutes'}</T>
      </>
    )
  },
  coins: (s) => (
    <>
      {[25, 10, 5, 1].map((c, i) => <Coin key={c} cents={c} x={s ? 48 + i * 68 : [120, 48, 252, 184][i]} y={65} size={1.35} />)}
      {[25, 35, 40, 41].map((c, i) => <T key={c} x={48 + i * 68} y={122} on={s > 1 || (s === 1 && i === 0)} delay={s > 1 ? i * 0.4 : 0} size={24}>{c}</T>)}
    </>
  ),
  change: (s) => {
    const n = line(5, 11)
    return (
      <>
        {n.draw()}
        <Emoji x={n.at(7)} y={n.y + 45} size={28}>🧸</Emoji>
        <Emoji x={n.at(10)} y={n.y + 45} size={28}>💵</Emoji>
        {each(3, (i) => n.hop(7 + i, 8 + i, s > 0, i * 0.4, '+ 1'))}
        <T x={150} y={26} on={s > 1} size={26}>$3 back</T>
      </>
    )
  },
  steps: (s) => (
    <>
      {each(3, (g) => <Box key={g} x={60 + g * 90} y={62} w={80} h={70} fill="#eef2ff" />)}
      {each(15, (i) => <T key={i} x={36 + Math.floor(i / 5) * 90 + ((i % 5) % 3) * 24 + (i % 5 > 2 ? 12 : 0)} y={(s > 1 && i > 12 ? -45 : 50) + (i % 5 > 2 ? 26 : 0)} size={24} fill="#c98200" on={s < 2 || i < 13}>★</T>)}
      <T x={150} y={130} size={26} on={s > 0}>{s > 1 ? '15 − 2 = 13' : '3 × 5 = 15'}</T>
    </>
  ),
  saving: (s) => (
    <>
      {each(20, (i) => <Box key={i} x={30 + i * 12.6} y={60} w={12.6} h={36} fill={i < 5 ? BLUE : s > 1 ? (Math.floor((i - 5) / 3) % 2 ? GREEN : ORANGE) : PALE} />)}
      <T x={56} y={28}>$5</T>
      <T x={180} y={28} on={s > 0}>$15</T>
      <T x={150} y={120} size={26} on={s > 0}>{s > 1 ? '15 ÷ 3 = 5 weeks' : '20 − 5 = 15'}</T>
    </>
  ),
  profit: (s) => (
    <>
      {each(3, (i) => (
        <g key={i}>
          <Box x={55 + i * 95 + (s < 2 ? 95 * (1 - i) : 0)} y={85} w={40} h={50} fill={GREY} label="5" dark on={i === 0 || s > 1} />
          <Box x={55 + i * 95 + (s < 2 ? 95 * (1 - i) : 0)} y={40} w={40} h={40} fill={GREEN} label="4" on={s > 0 && (i === 0 || s > 1)} />
        </g>
      ))}
      <T x={150} y={140} size={26}>{['cost $5, sell $9', '9 − 5 = 4', '3 × 4 = 12'][s]}</T>
    </>
  ),

  votes: (s) => graph(s),
  graph: (s) => graph([0, 2, 3][s]),
  picturegraph: (s) => (
    <>
      <T x={150} y={26} size={20}>★ = 5 books</T>
      {each(4, (i) => <T key={i} x={60 + i * 60} y={78} size={46} fill="#c98200">★</T>)}
      {each(4, (i) => <T key={i} x={60 + i * 60} y={125} on={s > 1 || (s === 1 && i < 2)} delay={i * 0.35} size={24}>{5 * (i + 1)}</T>)}
    </>
  ),
  tally: (s) => (
    <>
      {each(2, (g) => each(4, (i) => <L key={g + '-' + i} d={`M${40 + g * 100 + i * 16} 35 V105`} width={6} on={g === 0 || s > 1} delay={i * 0.2} />))}
      {each(2, (g) => <L key={g} d={`M${30 + g * 100} 100 L${98 + g * 100} 42`} stroke={ORANGE} width={6} on={g ? s > 1 : s > 0} delay={0.3} />)}
      {each(2, (i) => <L key={i} d={`M${245 + i * 18} 35 V105`} width={6} on={s > 1} delay={0.6 + i * 0.2} />)}
      {[5, 10, 11, 12].map((v, i) => <T key={v} x={[64, 164, 243, 269][i]} y={135} on={s > 1 || (s === 1 && i === 0)} delay={s > 1 ? i * 0.35 : 0.5}>{v}</T>)}
    </>
  ),
  frequency: (s) => (
    <>
      {[6, 9, 6, 4, 9, 6].map((v, i) => <Dot key={i} x={40 + i * 44} y={65} r={18} label={v} fill={s && v === 6 ? GREEN : BLUE} />)}
      {[0, 2, 5].map((i, k) => <T key={i} x={40 + i * 44} y={108} on={s > 0} delay={k * 0.3}>{s > 1 ? k + 1 : '✓'}</T>)}
    </>
  ),
  range: (s) => {
    const n = line(3, 12)
    return (
      <>
        {n.draw()}
        {[4, 7, 11].map((v) => <Dot key={v} x={n.at(v)} y={n.y} r={9} fill={v === 7 ? GREY : ORANGE} />)}
        {n.hop(4, 11, s > 0, 0, '7', GREEN)}
      </>
    )
  },
  mean: (s) => (
    <>
      {[2, 6, 4].map((n, t) => each(n, (i) => {
        const moved = s > 0 && t === 1 && i > 3
        return <Box key={t + '-' + i} x={moved ? 70 : 70 + t * 80} y={128 - (moved ? i - 2 : i) * 21} w={44} h={20} fill={[BLUE, ORANGE, GREEN][t]} delay={moved ? (i - 4) * 0.4 : 0} />
      }))}
      <path d="M35 140 H265" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <L d="M35 54 H265" on={s > 1} stroke={RED} />
      <T x={282} y={54} on={s > 1} fill={RED}>4</T>
    </>
  ),
  missingscore: (s) => (
    <>
      <Box x={150} y={40} w={240} h={36} fill={GREEN} label="3 × 5 = 15" />
      {bar(30, 88, 64, BLUE, '4', s > 0)}
      {bar(94, 88, 48, ORANGE, '3', s > 0)}
      {bar(142, 88, 128, s > 1 ? BLUE : '#fff', s > 1 ? '8' : '?', true, s > 1 ? undefined : ORANGE)}
      <T x={150} y={140} on={s > 1} size={24}>15 − 7 = 8</T>
    </>
  ),
  spread: (s) => {
    const n = line(2, 10)
    return (
      <>
        {n.draw()}
        {[3, 6, 9].map((v) => <Dot key={v} x={n.at(v)} y={n.y} r={9} fill={v === 6 ? GREEN : ORANGE} />)}
        {n.hop(6, 3, s > 0, 0, '3')}
        {n.hop(6, 9, s > 0, 0.3, '3')}
        <T x={150} y={22} on={s > 1} size={22}>3 + 0 + 3 = 6, 6 ÷ 3 = 2</T>
      </>
    )
  },
  median: (s) => (
    <>
      {[3, 4, 7, 8, 9].map((v, i) => <Dot key={v} x={46 + (s ? i : [1, 3, 0, 4, 2][i]) * 52} y={s === 1 && i === 2 ? 60 : 75} r={21} label={v} fill={s === 1 && i === 2 ? GREEN : BLUE} on={s < 2 || i < 4} delay={s ? 0 : i * 0.2} />)}
      <M x={124} y={110} on={s > 1}>
        <text textAnchor="middle" fontSize="20" fontWeight="800" fill="#b0490f" y="14">↑ 5.5</text>
      </M>
    </>
  ),
  chance: (s) => (
    <>
      {pie(5, 100, 85, (i) => (s && i < 2 ? BLUE : s ? ORANGE : i % 2 ? PALE : '#8fb0f5'), 66)}
      <M x={100} y={85} turn={s * 432 + 40}>
        <path d="M-6 0 L0 -50 L6 0 Z" fill={INK} />
        <circle r="7" fill={INK} />
      </M>
      <F x={235} y={85} a={2} b={5} size={34} on={s > 1} />
    </>
  ),

  repeat: (s) => (
    <>
      {each(6, (i) => <T key={i} x={35 + i * 46} y={75} size={40} fill={i % 2 ? GREEN : '#c98200'} on={i < 5 || s > 1} delay={s === 1 ? i * 0.1 : 0}>{i % 2 ? '■' : '★'}</T>)}
      {each(3, (g) => <M key={g} x={58 + g * 92} y={78} on={s > 0} delay={g * 0.35}><rect x="-44" y="-30" width="88" height="60" rx="14" fill="none" stroke={ORANGE} strokeWidth="3" /></M>)}
      {s < 2 && <T x={265} y={77} size={30}>?</T>}
    </>
  ),
  sequence: (s) => (
    <>
      {(s > 1 ? [6, 7, 9, 12, '?'] : [3, 7, 11, s ? 15 : '?']).map((v, i, list) => (
        <g key={(s > 1 ? 'b' : 'a') + i}>
          <Dot x={(s > 1 ? 34 : 50) + i * (s > 1 ? 58 : 66)} y={100} r={19} label={v} fill={i === list.length - 1 ? GREEN : BLUE} />
          {i > 0 && <L d={`M${(s > 1 ? 34 : 50) + (i - 1) * (s > 1 ? 58 : 66)} 76 q${s > 1 ? 29 : 33} -36 ${s > 1 ? 58 : 66} 0`} stroke={ORANGE} width={4} delay={i * 0.3} />}
          {i > 0 && <T x={(s > 1 ? 34 : 50) + (i - 0.5) * (s > 1 ? 58 : 66)} y={42} delay={i * 0.3} size={18} on={s > 0}>{'+ ' + (s > 1 ? i : 4)}</T>}
        </g>
      ))}
    </>
  ),
  doubling: (s) => (
    <>
      {[3, 6, 12, 24].map((v, i) => (
        <g key={v}>
          <Dot x={45 + i * 70} y={95} r={12 + i * 4} label={i === 3 && s < 2 ? '?' : v} fill={i === 3 ? GREEN : BLUE} />
          {i > 0 && <L d={`M${45 + (i - 1) * 70} 66 q35 -34 70 0`} stroke={ORANGE} width={4} on={i < 3 || s > 1} delay={i * 0.25} />}
          {i > 0 && <T key={'t' + Math.min(s, 1)} x={10 + i * 70} y={32} size={18} on={i < 3 || s > 1} delay={i * 0.25}>{s ? '× 2' : '+ ' + v / 2}</T>}
        </g>
      ))}
    </>
  ),
  squares: (s) =>
    s < 2 ? (
      <>
        {squares(1, 1, 35, 98, 24, () => (s ? GREY : BLUE))}
        {squares(2, 2, 90, 74, 24, () => (s ? GREY : ORANGE))}
        {squares(3, 3, 175, 50, 24, () => GREEN)}
        {([[47, 1], [114, 4], [211, 9]] as const).map(([x, v]) => <T key={v} x={x} y={142}>{v}</T>)}
      </>
    ) : (
      <>
        {squares(5, 5, 30, 15, 25, () => BLUE)}
        <T x={232} y={78} size={22}>5 × 5 = 25</T>
      </>
    ),
  machine: (s) => (
    <>
      <Box x={105} y={85} w={76} h={76} fill={BLUE} label="× 3" />
      <Box x={205} y={85} w={76} h={76} fill={GREEN} label="+ 2" />
      <path d="M143 85 H167" stroke={INK} strokeWidth="4" />
      <Dot key={s} x={[35, 155, 268][s]} y={s === 1 ? 30 : 85} r={19} fill={ORANGE} label={[5, 15, 17][s]} />
    </>
  ),
  loop: (s) => {
    const n = line(0, 15)
    return (
      <>
        {n.draw((v) => v % 3 !== 2 && v !== 0)}
        {each(4, (i) => n.hop(2 + 3 * i, 5 + 3 * i, true, i * 0.35, '+ 3'))}
        <Dot x={n.at(2)} y={n.y} r={8} />
        <Dot x={n.at(14)} y={n.y} r={8} fill={GREEN} on={s > 1} />
        <T x={150} y={26} on={s > 0} size={24}>{s > 1 ? '2 + 12 = 14' : '4 × 3 = 12'}</T>
      </>
    )
  },
  solve: (s) => <Scale left={['3x + 2', '3x', 'x'][s]} right={['14', '12', '4'][s]} sign="=" good={s > 1} />,
  brackets: (s) => <Scale left={['3(x + 2)', 'x + 2', 'x'][s]} right={['18', '6', '4'][s]} sign="=" good={s > 1} />,
  bothsides: (s) => <Scale left={['5x + 3', 'x + 3', 'x'][s]} right={['4x + 10', '10', '7'][s]} sign="=" good={s > 1} />,
  negative: (s) => {
    const n = line(-4, 4)
    return (
      <>
        {n.draw()}
        <Dot x={n.at(s > 1 ? -3 : s ? 2 : 0)} y={n.y} r={9} fill={s > 1 ? GREEN : BLUE} />
        {n.hop(2, -3, s > 0, 0.2, '− 5')}
      </>
    )
  },
  absolute: (s) => {
    const n = line(-5, 5)
    return (
      <>
        {n.draw()}
        <Dot x={n.at(-4)} y={n.y} r={9} />
        {n.hop(-4, 0, s > 0, 0, '4')}
        <Dot x={n.at(4)} y={n.y} r={9} fill={GREEN} on={s > 1} />
        {n.hop(0, 4, s > 1, 0.3, '4', GREEN)}
      </>
    )
  },
  negproduct: (s) => {
    const n = line(-7, 2)
    return (
      <>
        {n.draw()}
        {each(3, (i) => n.hop(-2 * i, -2 * i - 2, true, i * 0.4, '− 2'))}
        <Dot x={n.at(-6)} y={n.y} r={9} fill={GREEN} on={s > 0} />
        <T x={150} y={26} on={s > 0} size={24}>−2 × 3 = −6</T>
      </>
    )
  },
  subnegative: (s) => {
    const n = line(-4, 5)
    return (
      <>
        {n.draw()}
        <Dot x={n.at(s > 1 ? 3 : -2)} y={n.y} r={9} fill={s > 1 ? GREEN : BLUE} />
        {n.hop(-2, 3, s > 0, 0, '+ 5')}
        <T x={150} y={18} size={22}>{['−2 − (−5)', '−2 + 5', '−2 + 5 = 3'][s]}</T>
      </>
    )
  },
  order: board('2 + 3 × 4', '2 + 12', '14'),
  powers: (s) =>
    s < 2 ? (
      <>
        <T x={75} y={80} size={54}>5<tspan dy="-22" fontSize="30" fill="#b0490f">2</tspan></T>
        {squares(5, 5, 150, 20, 24, () => BLUE, () => s > 0, (r) => r * 0.15)}
        <T x={75} y={140} on={s > 0}>5 × 5 = 25</T>
      </>
    ) : (
      <>
        <T x={75} y={75} size={54}>2<tspan dy="-22" fontSize="30" fill="#b0490f">3</tspan></T>
        <T x={200} y={60} size={24}>2 × 2 × 2 = 8</T>
        <T x={200} y={105} size={20} fill={RED}>not 2 × 3</T>
      </>
    ),
  liketerms: (s) => (
    <>
      {each(5, (i) => <Box key={i} x={(s ? 54 : 38) + i * 48 + (!s && i > 2 ? 32 : 0)} y={65} w={44} h={44} fill={i < 3 ? BLUE : ORANGE} label="x" dark={i > 2} />)}
      <T x={150} y={130} size={28}>{s > 1 ? '3x + 2x = 5x' : '3x + 2x'}</T>
    </>
  ),
  distribute: (s) => (
    <>
      {each(3, (r) => (
        <g key={r}>
          <Box x={(s > 1 ? 100 : 120)} y={28 + r * 36} w={100} h={32} label="x" on delay={r * 0.2} />
          <Box x={s > 1 ? 215 : 196} y={28 + r * 36} w={50} h={32} fill={ORANGE} label="2" dark delay={r * 0.2} />
        </g>
      ))}
      <T x={150} y={146} size={26}>{s > 1 ? '3x + 6' : '3(x + 2)'}</T>
    </>
  ),
  evaluate: board('3x − 2', '3 × 4 − 2', '12 − 2 = 10'),
  inequality: (s) => {
    const n = line(0, 8)
    return (
      <>
        {n.draw()}
        <T x={150} y={32} size={26}>x + 3 &gt; 7</T>
        <Dot x={n.at(4)} y={n.y} r={9} fill={ORANGE} hollow on={s > 0} />
        <L d={`M${n.at(4) + 10} ${n.y} H292`} stroke={GREEN} width={7} on={s > 1} />
        <Dot x={n.at(5)} y={n.y} r={9} fill={GREEN} on={s > 1} delay={0.4} />
      </>
    )
  },

  odd: (s) => (
    <>
      {each(8, (i) => <Dot key={i} x={75 + Math.floor(i / 2) * 50} y={60 + (i % 2) * 42} r={15} on={s < 2 || i < 7} fill={s > 1 && i === 6 ? ORANGE : BLUE} delay={s ? 0 : i * 0.1} />)}
      {each(4, (i) => <L key={i} d={`M${75 + i * 50} 75 V87`} stroke={GREEN} width={5} on={s < 2 || i < 3} delay={i * 0.2} />)}
      <T x={150} y={145} size={26} on={s > 0}>{s > 1 ? '7 is odd' : '8 is even'}</T>
    </>
  ),
  secret: (s) =>
    each(8, (i) => {
      const v = i + 3
      const out = v < 6 || (s > 0 && v > 8) || (s > 2 && v !== 7)
      return (
        <g key={v}>
          <Dot x={32 + i * 34} y={s > 2 && v === 7 ? 60 : 85} r={15} label={v} fill={out ? '#8a87a0' : s > 1 ? GREEN : BLUE} />
          <L d={`M${20 + i * 34} 99 L${44 + i * 34} 71`} stroke={RED} width={4} on={out} delay={i * 0.08} />
        </g>
      )
    }),
  clues: (s) =>
    ([['★', BLUE], ['●', BLUE], ['★', ORANGE], ['●', ORANGE]] as const).map(([v, fill], i) => {
      const out = i > 1 || (i === 1 && s > 0)
      return (
        <g key={i}>
          <T x={48 + i * 68} y={s > 1 && i === 0 ? 70 : 85} size={s > 1 && i === 0 ? 64 : 50} fill={fill}>{v}</T>
          <L d={`M${26 + i * 68} 110 L${70 + i * 68} 60`} stroke={RED} width={5} on={out} delay={0.3} />
        </g>
      )
    }),
  inorder: (s) => (
    <>
      <path d="M40 140 H260" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      {([['Bolt', 100, BLUE], ['Ember', 72, ORANGE], ['Fuzz', 44, GREEN]] as const).map(([name, h, fill], i) => (
        <g key={name}>
          <Box x={80 + i * 70} y={138 - h / 2} w={48} h={h} fill={fill} on={i < 2 || s > 0} />
          <T x={80 + i * 70} y={156} size={16} on={i < 2 || s > 0}>{name}</T>
          <T x={80 + i * 70} y={26 + i * 28} size={22} on={s > 1 && i === 0}>⭐</T>
        </g>
      ))}
    </>
  ),
  growing: (s) => ['🥚', '🐣', '🐔'].map((v, i) => <Emoji key={v} x={60 + i * 90} y={85} size={40 + i * 14} on={s >= i}>{v}</Emoji>),
  handshakes: (s) => {
    const spots = [[90, 35], [210, 35], [210, 120], [90, 120]] as const
    const pairs = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] as const
    return (
      <>
        {pairs.map(([a, b], i) => <L key={i} d={`M${spots[a].join(' ')} L${spots[b].join(' ')}`} stroke={i < 3 ? ORANGE : i < 5 ? GREEN : RED} width={4} on={i < 3 ? s > 0 : s > 1} delay={(i % 3) * 0.3} />)}
        {spots.map(([x, y], i) => <Emoji key={i} x={x} y={y}>{['🐵', '🐲', '🤖', '🐻'][i]}</Emoji>)}
        <T x={150} y={156} on={s > 2}>3 + 2 + 1 = 6</T>
      </>
    )
  },
  outfits: (s) => (
    <>
      {each(3, (i) => <Emoji key={i} x={55 + i * 95} y={35}>{['🧢', '🎩', '👒'][i]}</Emoji>)}
      {each(3, (i) => each(2, (c) => (
        <g key={i + '-' + c}>
          <L d={`M${55 + i * 95} 54 L${33 + i * 95 + c * 44} 82`} on={s > 0} stroke={GREY} delay={i * 0.3} />
          <Emoji x={33 + i * 95 + c * 44} y={100} size={30} on={s > 0 || i === 1} delay={i * 0.3}>{c ? '🧥' : '🥼'}</Emoji>
        </g>
      )))}
      <T x={150} y={148} on={s > 1} size={24}>{s > 2 ? '3 × 2 × shoes' : '3 × 2 = 6'}</T>
    </>
  ),
  factorpairs: (s) => (
    <>
      {squares(1, 12, 30, 12, 20, () => BLUE)}
      {squares(2, 6, 30, 50, 20, () => ORANGE, () => s > 0)}
      {squares(3, 4, 185, 50, 20, () => GREEN, () => s > 0, () => 0.4)}
      <T x={90} y={125} size={18} on={s > 0}>2 × 6</T>
      <T x={225} y={125} size={18} on={s > 0}>3 × 4</T>
      <T x={150} y={150} on={s > 1}>3 rectangles</T>
    </>
  ),
  prime: (s) => (
    <>
      {squares(2, 3, 100, 20, 32, () => (s ? GREY : ORANGE))}
      {squares(1, 7, 38, 105, 32, () => BLUE, () => s > 0, (_, c) => c * 0.1)}
      <T x={245} y={52} size={24}>6</T>
      <T x={150} y={156} size={18} on={s > 1}>7 is prime</T>
    </>
  ),
  gcf: (s) => (
    <>
      {tree.cards([1, 2, 3, 4, 6, 12], 42, true, (v) => (s > 1 ? v === 6 : s > 0 && [1, 2, 3, 6].includes(+v)))}
      {tree.cards([1, 2, 3, 6, 9, 18], 92, true, (v) => (s > 1 ? v === 6 : s > 0 && [1, 2, 3, 6].includes(+v)))}
      <T x={18} y={42} size={15}>12:</T>
      <T x={18} y={92} size={15}>18:</T>
      <T x={150} y={142} size={26} on={s > 1}>6</T>
    </>
  ),
  lcm: (s) => (
    <>
      {tree.cards([4, 8, 12, 16], 48, true, (v) => s > 0 && v === 12, 54)}
      {tree.cards([6, 12, 18, 24], 100, true, (v) => s > 0 && v === 12, 54)}
      <T x={150} y={148} size={26} on={s > 1}>12</T>
    </>
  ),
  backwards: (s) => (
    <>
      {(['?', '', '11'] as const).map((_, i) => {
        const v = [s > 1 ? 4 : '?', s > 0 ? 8 : '?', 11][i]
        return <Dot key={i + '' + v} x={50 + i * 100} y={85} r={23} label={v} fill={i === 2 - s ? GREEN : BLUE} />
      })}
      <L d="M75 65 Q100 45 125 65" stroke={GREY} />
      <L d="M175 65 Q200 45 225 65" stroke={GREY} />
      <T x={100} y={36} size={18}>× 2</T>
      <T x={200} y={36} size={18}>+ 3</T>
      <L d="M225 105 Q200 128 175 105" stroke={ORANGE} width={4} on={s > 0} />
      <L d="M125 105 Q100 128 75 105" stroke={ORANGE} width={4} on={s > 1} />
      <T x={200} y={138} size={18} on={s > 0}>− 3</T>
      <T x={100} y={138} size={18} on={s > 1}>÷ 2</T>
    </>
  ),
  extra: (s) => (
    <>
      {each(4, (g) => <Box key={g} x={38 + g * 56} y={62} w={48} h={56} fill="#fff1b8" stroke={ORANGE} />)}
      {each(12, (i) => <Emoji key={i} size={17} x={27 + Math.floor(i / 3) * 56 + (i % 3 === 2 ? 11 : (i % 3) * 22)} y={i % 3 === 2 ? 76 : 50}>🐚</Emoji>)}
      {each(2, (i) => <Emoji key={i} size={26} x={262} y={46 + i * 34} on={s === 0}>🏅</Emoji>)}
      <T x={150} y={130} size={26} on={s > 1}>4 × 3 = 12</T>
    </>
  ),
  info: (s) => (
    <>
      <Box x={80} y={60} w={104} h={64} fill={s === 0 ? '#eef2ff' : BLUE} label={s ? '4 bags' : '?'} dark={!s} />
      <T x={150} y={60} size={28}>×</T>
      <Box x={220} y={60} w={104} h={64} fill={s === 1 ? ORANGE : '#eef2ff'} label={s === 1 ? '3 in each' : '?'} dark />
      <T x={150} y={130} size={24} on={s > 0}>{s > 1 ? 'cannot tell' : '4 × 3 = 12'}</T>
    </>
  ),
}

/** One or two big units above what they are made of. */
function Units({ unit, s }: { unit: string; s: number }) {
  const { one, many, small, smalls, size } = units[unit],
    extra = spare(size),
    coin = { dime: 10, nickel: 5, quarter: 25 }[unit]
  return (
    <>
      {each(2, (i) => (
        <g key={i}>
          {coin ? (
            <Coin cents={coin} x={i ? 180 : s ? 68 : 150} y={42} size={1.5} on={!i || s > 0} />
          ) : (
            <Box x={i ? 180 : s ? 68 : 150} y={42} w={106} h={42} fill={BLUE} label="" on={!i || s > 0} />
          )}
          {!coin && <T x={i ? 180 : s ? 68 : 150} y={42} size={one.length > 8 ? 14 : 17} fill="#fff" on={!i || s > 0}>{'1 ' + one}</T>}
          <Box x={i ? 180 : s ? 68 : 150} y={92} w={106} h={30} fill={ORANGE} label={size} dark on={!i || s > 0} delay={0.3} />
        </g>
      ))}
      <Box x={262} y={92} w={44} h={30} fill={GREEN} label={extra} on={s > 2} delay={0.3} />
      <T x={264} y={67} size={smalls.length > 9 ? 10 : 12} on={s > 2}>{extra === 1 ? small : smalls}</T>
      <T x={150} y={142} size={smalls.length + many.length > 14 ? 15 : 18}>
        {[`1 ${one} = ${size} ${smalls}`, `${size} + ${size} = ${2 * size} ${smalls}`, `${2 * size} ${smalls} = 2 ${many}`, `${2 * size} + ${extra} = ${2 * size + extra} ${smalls}`][s]}
      </T>
    </>
  )
}
export function LessonArt({ topic, scene }: { topic: Topic; scene: number }) {
  return (
    <svg viewBox="0 0 300 170" className="lesson-art" aria-hidden="true">
      {topic.startsWith('unit-') ? <Units unit={topic.slice(5)} s={scene} /> : art[topic as Pictured](scene)}
    </svg>
  )
}
/** Draws itself on arrival, for parts that are not there in the scene before. */
function Trace({ d, delay = 0, slow }: { d: string; delay?: number; slow?: boolean }) {
  return <path className={slow ? 'scene-draw slow' : 'scene-draw'} d={d} pathLength={1} fill="none" stroke={ORANGE} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" style={{ animationDelay: delay + 's' }} />
}
function Digits({ text, y, hot = -1, fill = INK }: { text: string[]; y: number; hot?: number; fill?: string }) {
  return text.map((v, i) => <T key={i + v} x={[122, 150, 176, 206][i]} y={y} size={32} fill={i === hot ? '#b0490f' : fill}>{v}</T>)
}
function Column({ top, bottom, sign, carry, trade, sum, side, hot }: { top: string; bottom: string; sign: string; carry?: string; trade?: string[]; sum: string[]; side: string; hot: number }) {
  const x = (i: number) => 70 + i * 38
  return (
    <>
      <Box x={x(hot)} y={85} w={34} h={150} fill="#fff1b8" />
      {[0, 1].map((i) => (
        <g key={i}>
          <T x={x(i)} y={52} size={32} fill={trade ? '#8a87a0' : INK}>{top[i]}</T>
          <T x={x(i)} y={90} size={32}>{bottom[i]}</T>
          <T key={sum[i]} x={x(i)} y={138} size={32} fill={BLUE}>{sum[i]}</T>
          {trade && <L d={`M${x(i) - 11} 62 L${x(i) + 11} 42`} stroke={RED} />}
          {trade && <T x={x(i)} y={20} size={19} fill="#b0490f">{trade[i]}</T>}
        </g>
      ))}
      {carry && <T x={x(0)} y={20} size={19} fill="#b0490f">{carry}</T>}
      <T x={32} y={90} size={30}>{sign}</T>
      <path d="M22 114 H128" stroke={INK} strokeWidth="3" />
      <T key={side} x={215} y={85} size={19}>{side}</T>
    </>
  )
}
function Scale({ left, right, sign, good }: { left: string; right: string; sign: string; good: boolean }) {
  return (
    <>
      <path d="M150 130 L125 158 H175 Z" fill={INK} />
      <path d="M30 110 H270 M150 110 V135" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <Box key={'l' + left} x={85} y={78} w={104} h={56} fill={good ? GREEN : BLUE} label={left} />
      <Box key={'r' + right} x={215} y={78} w={104} h={56} fill={good ? GREEN : ORANGE} label={right} dark={!good} />
      <T x={150} y={78} size={28}>{sign}</T>
    </>
  )
}
