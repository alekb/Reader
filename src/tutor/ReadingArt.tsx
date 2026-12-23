import type { ReactNode } from 'react'
import { Emoji, L, M, T, type Spot } from '../components/scene'
import { BLUE, GREEN, GREY, INK, ORANGE, PALE, RED } from '../components/sceneColors'
import type { ReadingTopic } from './lessons'

/** The drawings for lessons.ts, in a box of 300 by 170. Each is a function of the scene. */
type Tile = [text: string, fill?: string, on?: boolean, gap?: number]
const DARK = [ORANGE, PALE, GREY]
const wide = (text: string) => Math.max(34, 16 + text.length * 15 + (text.match(/[mw]/g)?.length ?? 0) * 8)

/** A word in pieces, centered on x. Pieces glide together when one leaves, and make room when one arrives. */
function Word({ x = 150, y = 120, size = 1, on = true, tiles }: Spot & { tiles: Tile[] }) {
  const widths = tiles.map(([text, , here = true, gap = 0]) => (here ? wide(text) + gap : 0))
  const before = (i: number) => widths.slice(0, i).reduce((sum, w) => sum + w, 0)
  const total = before(tiles.length)
  return (
    <M x={x} y={y} size={size} on={on}>
      {tiles.map(([text, fill = BLUE, here = true], i) => {
        const w = wide(text)
        return (
          <M key={i} x={before(i) - total / 2 + w / 2} on={here}>
            <rect x={-w / 2 + 1.5} y={-21} width={w - 3} height={42} rx={9} fill={fill} />
            <text className="font-letter" y={-2} textAnchor="middle" dominantBaseline="central" fontSize={27} fontWeight="800" fill={DARK.includes(fill) ? INK : '#fff'}>
              {text}
            </text>
          </M>
        )
      })}
    </M>
  )
}
/** A picture that pops in, and pops again when it changes. */
const pic = (emoji: string, x = 150, y = 48, size = 54, on = true) => (
  <Emoji key={emoji + x} x={x} y={y} size={size} on={on}>
    {emoji}
  </Emoji>
)
const note = (text: string, y = 158, size = 16, on = true, x = 150, fill = INK) => (
  <T key={text + x} x={x} y={y} size={size} on={on} fill={fill}>
    {text}
  </T>
)
/** Two ideas side by side: a picture over a word on the left and on the right. */
const pair = (left: ReactNode, right: ReactNode) => (
  <>
    {left}
    {right}
  </>
)

const art: Record<ReadingTopic, (s: number) => ReactNode> = {
  rhyme: (s) =>
    pair(
      <>
        {pic('🐱', 80)}
        <Word x={80} tiles={[['c'], ['at', s === 1 ? GREEN : BLUE]]} />
      </>,
      <>
        {pic(s < 2 ? '🎩' : '🐶', 220)}
        <Word key={s < 2 ? 'hat' : 'dog'} x={220} tiles={s < 2 ? [['h'], ['at', s ? GREEN : BLUE]] : [['d'], ['og', ORANGE]]} />
        {note('✓', 48, 34, s === 1, 150, GREEN)}
        {note('✗', 48, 34, s === 2, 150, RED)}
      </>,
    ),
  first: (s) => (
    <>
      {pic('☀️', s ? (s > 1 ? 52 : 80) : 150)}
      <Word x={s ? (s > 1 ? 52 : 80) : 150} size={s > 1 ? 0.85 : 1} tiles={[['s', GREEN], ['un']]} />
      {pic('🧦', s > 1 ? 150 : 220, 48, 54, s > 0)}
      <Word x={s > 1 ? 150 : 220} size={s > 1 ? 0.85 : 1} on={s > 0} tiles={[['s', GREEN], ['ock']]} />
      {pic('⚽', 248, 48, 54, s > 1)}
      <Word x={248} size={0.85} on={s > 1} tiles={[['b', ORANGE], ['all']]} />
    </>
  ),
  last: (s) => (
    <>
      {pic('🚌', s > 1 ? 80 : 150)}
      <Word x={s > 1 ? 80 : 150} tiles={[['bu'], ['s', s ? GREEN : BLUE]]} />
      {pic('👗', 220, 48, 54, s > 1)}
      <Word x={220} on={s > 1} tiles={[['dre'], ['ss', GREEN]]} />
    </>
  ),
  middle: (s) => (
    <>
      {pic('🐷', s > 1 ? 80 : 150)}
      <Word x={s > 1 ? 80 : 150} tiles={[['p', s ? GREY : BLUE], ['i', s ? GREEN : BLUE], ['g', s ? GREY : BLUE]]} />
      {pic('🐟', 220, 48, 54, s > 1)}
      <Word x={220} on={s > 1} tiles={[['f', GREY], ['i', GREEN], ['sh', GREY]]} />
    </>
  ),
  drop: (s) => (
    <>
      {pic(s > 1 ? '🔒' : '🕐')}
      <Word tiles={[['c', ORANGE, s < 1], ['l'], ['o'], ['ck']]} />
      <T x={40} y={120} size={34} on={s === 1} fill={ORANGE}>
        c
      </T>
    </>
  ),
  swap: (s) => (
    <>
      {pic(s > 1 ? '🎩' : '🐱', s === 1 ? 110 : 150)}
      {pic('🐔', 215, 48, 54, s === 1)}
      <Word x={s === 1 ? 110 : 150} tiles={[['h', GREEN, s > 1], ['c', ORANGE, s < 2], ['at']]} />
      <Word x={215} on={s === 1} tiles={[['h', GREEN], ['en', GREY]]} />
    </>
  ),
  train: (s) => (
    <>
      <path d="M10 126 H290" stroke={GREY} strokeWidth="5" strokeLinecap="round" />
      {pic('🏪', 150, 34, 46)}
      {pic('🚂', s ? 55 : 150, 100, 46)}
      {['sh', 'o', 'p'].map((sound, i) => (
        <g key={sound}>
          <Emoji x={115 + i * 62} y={100} size={46} on={s > 0} delay={0.4 + i * 0.7}>
            🚃
          </Emoji>
          <T x={115 + i * 62} y={150} size={24} on={s > 0} delay={0.4 + i * 0.7} fill={GREEN}>
            {s > 1 ? i + 1 : sound}
          </T>
        </g>
      ))}
    </>
  ),
  magic: (s) => (
    <>
      {pic(s > 1 ? '🌲' : '📌')}
      <Word tiles={[['p'], ['i', s > 1 ? GREEN : ORANGE], ['n'], ['e', s > 1 ? GREEN : GREY, s > 0]]} />
      <L d="M200 96 Q170 68 137 94" on={s > 1} stroke={GREEN} width={4} />
    </>
  ),
  edsounds: (s) => {
    const rows: [string, string, string][] = [
      ['🐸', 'jump', 't'],
      ['🌧️', 'rain', 'd'],
      ['🎨', 'paint', 'id'],
    ]
    return rows.map(([emoji, word, says], i) => (
      <g key={word}>
        {pic(emoji, 40, 30 + i * 54, 34, s >= i)}
        <Word x={145} y={30 + i * 54} size={0.95} on={s >= i} tiles={[[word], ['ed', ORANGE]]} />
        <T x={258} y={30 + i * 54} size={28} on={s >= i} fill={GREEN}>
          {says}
        </T>
      </g>
    ))
  },
  double: (s) => (
    <>
      {pic('🏃')}
      <Word tiles={[['r'], ['u', GREEN], ['n', s ? ORANGE : BLUE], ['n', ORANGE, s > 0], ['ing', PALE, s > 1]]} />
    </>
  ),
  syllables: (s) => (
    <>
      {pic('🎃', 150, 42, 50)}
      <Word tiles={[['pump', BLUE, true, s ? 24 : 0], ['kin', s ? GREEN : BLUE]]} />
      {pic('👏', 108, 82, 26, s === 1)}
      {pic('👏', 204, 82, 26, s === 1)}
      {note('u', 158, 24, s > 1, 108, ORANGE)}
      {note('i', 158, 24, s > 1, 204, ORANGE)}
    </>
  ),
  beats: (s) => (
    <>
      <Word y={s > 2 ? 48 : 95} x={s > 2 ? 110 : 150} size={s > 2 ? 1 : 1.4} tiles={s > 2 ? [['tu', GREEN, true, 8], ['lip']] : [['h'], ['e', s < 2 ? GREEN : ORANGE], ['n', BLUE, s > 1]]} />
      <Word y={118} x={110} on={s > 2} tiles={[['mag', ORANGE, true, 8], ['net']]} />
      {note('open', 156, 20, s < 2, 150, GREEN)}
      {note('closed', 156, 20, s === 2)}
      {note('open', 48, 20, s > 2, 240, GREEN)}
      {note('closed', 118, 20, s > 2, 240)}
    </>
  ),
  teams: (s) => (
    <>
      {pic('🍃', s > 1 ? 80 : 150)}
      <Word x={s > 1 ? 80 : 150} tiles={[['l'], ['ea', GREEN], ['f']]} />
      {pic('🥧', 220, 48, 54, s > 1)}
      <Word x={220} on={s > 1} tiles={[['p'], ['ie', GREEN]]} />
      {note('🤝', 158, 24, s === 0)}
    </>
  ),
  bossyr: (s) => (
    <>
      {pic(s ? '🔥' : '🍞')}
      <Word tiles={[['b'], ['u', s > 1 ? GREEN : ORANGE], ['r', s > 1 ? GREEN : RED, s > 0], ['n']]} />
      <L d="M116 148 H184" on={s > 1} stroke={GREEN} width={5} />
    </>
  ),
  le: (s) => (
    <>
      {pic(s > 1 ? '🐢' : '🍎')}
      <Word key={s > 1 ? 'turtle' : 'apple'} tiles={s > 1 ? [['tur', BLUE, true, 14], ['t', ORANGE], ['le', GREEN]] : [['ap', BLUE, true, s ? 14 : 0], ['p', s ? ORANGE : BLUE], ['le', GREEN]]} />
    </>
  ),
  compound: (s) => (
    <>
      {pic('⭐', s ? 118 : 85)}
      {pic('🐟', s ? 182 : 215)}
      <Word tiles={[['star', BLUE, true, s ? 0 : 50], ['fish', GREEN]]} />
      {note('a sea animal shaped like a star', 160, 16, s > 1)}
    </>
  ),
  prefix: (s) => (
    <>
      {s < 2 && pic(s ? '☹️' : '🙂')}
      {s > 1 && pic('🔁')}
      <Word key={s > 1 ? 'redo' : 'unhappy'} tiles={s > 1 ? [['re', ORANGE], ['do']] : [['un', ORANGE], ['happy']]} />
      {note(s > 1 ? 'do again' : 'not happy', 160, 18, s > 0)}
    </>
  ),
  suffix: (s) => (
    <>
      <Word y={s > 1 ? 40 : 75} tiles={[['care'], ['ful', GREEN]]} />
      {note('full of care', s > 1 ? 76 : 118, 18, s > 0)}
      <Word y={112} on={s > 1} tiles={[['care'], ['less', ORANGE]]} />
      {note('without care', 148, 18, s > 1)}
    </>
  ),
  roots: (s) => (
    <>
      <L d="M150 118 Q150 84 84 62" on={s !== 1} stroke={GREEN} width={5} />
      <L d="M150 118 Q150 84 216 62" on={s !== 1} stroke={GREEN} width={5} />
      {pic('👀', 150, 48, 54, s === 1)}
      <Word y={134} tiles={[['spect', ORANGE]]} />
      <Word x={76} y={42} size={0.78} on={s > 1} tiles={[['spect', ORANGE], ['acles']]} />
      <Word x={222} y={42} size={0.78} on={s > 1} tiles={[['spect', ORANGE], ['ator']]} />
      {pic('🍃', 76, 46, 34, s === 0)}
      {pic('🍃', 222, 46, 34, s === 0)}
    </>
  ),
  endings: (s) =>
    s < 2 ? (
      <>
        <Word x={105} y={34} tiles={[['help']]} />
        <Word x={105} y={86} tiles={[['help'], ['ed', ORANGE]]} />
        <Word x={105} y={138} on={s > 0} tiles={[['help'], ['ing', GREEN]]} />
        {note('today', 34, 18, true, 238)}
        {note('yesterday', 86, 18, true, 238)}
        {note('right now', 138, 18, s > 0, 238)}
      </>
    ) : (
      <>
        <Word y={52} tiles={[['swi'], ['m', ORANGE], ['m', ORANGE], ['ing', GREEN]]} />
        <Word x={76} y={122} on={s > 2} tiles={[['rid'], ['e', GREY]]} />
        {note('→', 122, 26, s > 2, 147)}
        <Word x={230} y={122} on={s > 2} tiles={[['rid'], ['ing', GREEN]]} />
      </>
    ),
  heart: (s) => (
    <>
      <Word y={s > 1 ? 52 : 100} size={1.2} tiles={[['wh', s ? GREY : BLUE], ['a', s ? ORANGE : BLUE], ['t', s ? GREY : BLUE]]} />
      {pic('❤️', 158, 52, 34, s === 1)}
      {['💬', '🔤', '✏️'].map((emoji, i) => (
        <Emoji key={emoji} x={80 + i * 70} y={126} size={42} on={s > 1} delay={i * 0.5}>
          {emoji}
        </Emoji>
      ))}
    </>
  ),
  vocab: (s) => (
    <>
      {s === 0 && (
        <>
          <Word y={90} tiles={[['the', PALE], ['???', ORANGE], ['dog', PALE]]} />
          {pic('🔎', 160, 42, 44)}
        </>
      )}
      {s > 0 && (
        <>
          <rect x={60} y={62} width={180} height={62} rx={16} fill={PALE} />
          <rect x={48} y={92} width={204} height={38} rx={14} fill={BLUE} />
          {pic('🐶', 150, 62, 104)}
          {note('enormous = very big', 156, 19, s > 1)}
        </>
      )}
    </>
  ),
  clues: (s) => (
    <>
      {s === 0 && (
        <>
          {pic('📖', 125, 80, 72)}
          {pic('🔎', 195, 92, 56)}
        </>
      )}
      {s > 0 && (
        <>
          {pic('👦', 100, 78, 72)}
          {pic('🧥', 195, 78, 66)}
          {pic('❄️', 45, 36, 32, s > 1)}
          {pic('❄️', 255, 36, 32, s > 1)}
          {note('Leo is cold', 150, 20, s > 1)}
        </>
      )}
    </>
  ),
  predict: (s) => (
    <>
      {s === 0 && (
        <>
          {pic('📖', 115, 88, 76)}
          {note('?', 80, 64, true, 205, ORANGE)}
        </>
      )}
      {s > 0 && (
        <>
          {pic(s > 1 ? '🌧️' : '☁️', 95, 62, 72)}
          {pic(s > 1 ? '🌧️' : '☁️', 205, 62, 72)}
          {pic('💨', 150, 122, 44, s === 1)}
          {pic('☔', 150, 126, 54, s > 1)}
        </>
      )}
    </>
  ),
  bigidea: (s) => (
    <>
      <L d="M150 66 L60 122 M150 66 L150 122 M150 66 L240 122" stroke={GREY} width={4} />
      <M x={150} y={42}>
        <rect x={-112} y={-24} width={224} height={48} rx={14} fill={s === 1 ? GREEN : BLUE} className="scene-fill" />
        <text textAnchor="middle" dominantBaseline="central" fontSize={18} fontWeight="800" fill="#fff">
          {s ? 'Bees help plants grow' : 'big idea'}
        </text>
      </M>
      {[60, 150, 240].map((x) => (
        <M key={x} x={x} y={134}>
          <rect x={-38} y={-24} width={76} height={48} rx={12} fill={s > 1 ? ORANGE : PALE} className="scene-fill" />
        </M>
      ))}
      {s < 2 && [60, 150, 240].map((x) => note('fact', 134, 16, true, x))}
      {pic('🐝', 60, 134, 32, s > 1)}
      {note('→', 134, 28, s > 1)}
      {pic('🌼', 240, 134, 32, s > 1)}
    </>
  ),
  order: (s) => (
    <>
      {['🥚', '🍳', '😋'].map((emoji, i) => (
        <g key={emoji}>
          <M x={56 + i * 94} y={76}>
            <rect x={-40} y={-44} width={80} height={88} rx={14} fill={PALE} />
          </M>
          <T x={56 + i * 94} y={76} size={44} on={s === 0} fill={BLUE}>
            {i + 1}
          </T>
          <Emoji x={56 + i * 94} y={76} size={50} on={s > 0} delay={s === 1 ? i * 0.9 : 0}>
            {emoji}
          </Emoji>
          <T x={56 + i * 94} y={142} size={20} on={s > 1} delay={i * 0.2}>
            {['first', 'next', 'last'][i]}
          </T>
        </g>
      ))}
    </>
  ),
}
export function ReadingArt({ topic, scene }: { topic: ReadingTopic; scene: number }) {
  return (
    <svg className="lesson-art" viewBox="0 0 300 170" width="100%" aria-hidden="true">
      {art[topic](scene)}
    </svg>
  )
}
