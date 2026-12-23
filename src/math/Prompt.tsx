import type { ReactNode } from 'react'
import type { Question } from './curriculum'
import { Polygon } from './Models'

const SIDES: Record<string, number> = { triangle: 3, square: 4, pentagon: 5, hexagon: 6 }
/** For children who cannot read the answers yet. */
const SIGNS: Record<string, string> = { Yes: '👍', No: '👎', Blue: '🔵', Orange: '🟠' }
const COLORS: Record<string, string> = { '●': '#255ae7', '★': '#c98200', '▲': '#d13a3a', '■': '#0d897a', '✿': '#c2449b' }

/** Big numbers in groups of three, a true minus sign, and fractions with a real bar. */
export function MathText({ text }: { text: string }): ReactNode {
  const shown = text
    .replace(/(^|[\s(“])-(?=\d)/g, '$1−')
    .replace(/(\d) (?=(?:cm|km|m)\b)/g, '$1\u00a0')
    .replace(/(\([^ ()]+,) (?=[^ ()]+\))/g, '$1\u00a0')
    .replace(/(^|[^\d.,])(\d{4,})/g, (_, before: string, digits: string) => before + digits.replace(/\B(?=(\d{3})+$)/g, ','))
  return shown.split(/((?:\d+|\?)\/\d+)/).map((part, i) => {
    if (i % 2 === 0) return part
    const [top, bottom] = part.split('/')
    return (
      <span key={i} className="fraction" role="img" aria-label={(top === '?' ? 'which number' : top) + ' over ' + bottom}>
        <span>{top}</span>
        <span>{bottom}</span>
      </span>
    )
  })
}

/** One sentence to a line, so the question stands apart from the story before it. */
export function Words({ text }: { text: string }) {
  const lines = text.match(/.+?[.?!”](?=\s+[A-Z0-9“?−]|$)|.+$/g) ?? [text]
  const last = lines.map((l) => l.includes('?')).lastIndexOf(true)
  // “Which group has more?” is the question, unless Bongo has already answered it.
  const asks = (line: string, i: number) => i === last || line.includes(' = ') || (line.includes('?') && !text.includes('Bongo says'))
  return (
    <h2 className="question">
      {lines.map((line, i) => (
        <span key={i} className={asks(line, i) || lines.length === 1 ? 'ask' : undefined}>
          <MathText text={line.trim()} />{' '}
        </span>
      ))}
    </h2>
  )
}

function Things({ items, name }: { items: string[]; name?: string }) {
  const pattern = items.at(-1) === '?'
  return (
    <span className={pattern ? 'things in-line' : 'things'} role="img" aria-label={name ?? (pattern ? 'A pattern' : 'Things to count')}>
      {items.map((v, i) => (
        <span key={i} className={v === '?' ? 'blank' : v.endsWith('¢') ? 'coin' : undefined} style={{ color: COLORS[v] }}>
          {v}
        </span>
      ))}
    </span>
  )
}

/** What the question is about, shown before the answers. An example has no answer buttons to draw groups on. */
export function Picture({ q, example = false }: { q: Question; example?: boolean }) {
  const inButtons = !example && q.groups && q.choices.every((v) => q.groups![v])
  return (
    <>
      {q.show && <Things items={q.show} />}
      {q.groups && !inButtons && (
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(q.groups).map(([name, items]) => (
            <div className="group" key={name}>
              <b>{name}</b>
              <Things items={items} name={'Group ' + name} />
            </div>
          ))}
        </div>
      )}
      {q.figure && <Figure figure={q.figure} />}
    </>
  )
}

export function Choice({ q, value }: { q: Question; value: string }) {
  if (q.groups?.[value])
    return (
      <span className="group">
        <b>{value}</b>
        <Things items={q.groups[value]} name={'Group ' + value} />
      </span>
    )
  if (COLORS[value] || /^\p{Extended_Pictographic}/u.test(value))
    return (
      <span className="text-4xl" style={{ color: COLORS[value] }}>
        {value}
      </span>
    )
  if (SIDES[value])
    return (
      <span className="grid justify-items-center gap-1">
        <Polygon sides={SIDES[value]} width={64} />
        {value}
      </span>
    )
  return (
    <span>
      {SIGNS[value] && <span aria-hidden="true">{SIGNS[value]} </span>}
      <MathText text={value} />
    </span>
  )
}

const INK = '#272056',
  FILL = '#cfe0ff',
  LINE = '#255ae7'
function Label({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <text x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="15" fontWeight="800" fill={children === '?' ? '#c2410c' : INK}>
      {children}
    </text>
  )
}

/** A sketch with the numbers of the question on it. Not to scale, as any textbook drawing. */
function Figure({ figure: [kind, ...labels] }: { figure: NonNullable<Question['figure']> }) {
  const [a, b, c, d] = labels
  const shape = { fill: FILL, stroke: LINE, strokeWidth: 3, strokeLinejoin: 'round' as const }
  const dash = { stroke: INK, strokeWidth: 2, strokeDasharray: '5 4' }
  const draw = () => {
    switch (kind) {
      case 'rect':
        return (
          <>
            <rect x="40" y="25" width="150" height="80" {...shape} />
            <Label x={115} y={121}>{a}</Label>
            <Label x={210} y={65}>{b}</Label>
            <Label x={115} y={65}>{c}</Label>
          </>
        )
      case 'square':
        return (
          <>
            <rect x="75" y="15" width="90" height="90" {...shape} />
            <Label x={120} y={121}>{a}</Label>
            <Label x={184} y={60}>{b}</Label>
            <Label x={120} y={60}>{c}</Label>
          </>
        )
      case 'triangle':
        return (
          <>
            <path d="M35 105 H205 L95 20 Z" {...shape} />
            <path d="M95 20 V105" {...dash} />
            <Label x={120} y={121}>{a}</Label>
            <Label x={78} y={72}>{b}</Label>
            <Label x={136} y={84}>{c}</Label>
          </>
        )
      case 'parallelogram':
        return (
          <>
            <path d="M30 105 H170 L210 25 H70 Z" {...shape} />
            <path d="M70 25 V105" {...dash} />
            <Label x={100} y={121}>{a}</Label>
            <Label x={86} y={66}>{b}</Label>
          </>
        )
      case 'trapezoid':
        return (
          <>
            <path d="M35 105 H205 L160 27 H80 Z" {...shape} />
            <path d="M80 27 V105" {...dash} />
            <Label x={120} y={121}>{a}</Label>
            <Label x={98} y={68}>{b}</Label>
            <Label x={120} y={13}>{d}</Label>
          </>
        )
      case 'box':
        return (
          <>
            <path d="M40 50 H150 V108 H40 Z" {...shape} />
            <path d="M40 50 L80 18 H190 L150 50 Z" {...shape} fill="#e6efff" />
            <path d="M150 50 L190 18 V76 L150 108 Z" {...shape} fill="#afc9fb" />
            <Label x={95} y={123}>{a}</Label>
            <Label x={184} y={101}>{b}</Label>
            <Label x={24} y={80}>{c}</Label>
          </>
        )
      case 'floor':
        return (
          <>
            <path d="M40 18 H145 V52 H190 V105 H40 Z" {...shape} />
            <path d="M145 18 H190 V52" fill="none" {...dash} />
            <Label x={115} y={121}>{b}</Label>
            <Label x={24} y={62}>{a}</Label>
            <Label x={168} y={9}>{d}</Label>
            <Label x={204} y={36}>{c}</Label>
          </>
        )
      case 'circle':
        return (
          <>
            <circle cx="120" cy="65" r="55" {...shape} />
            <path d="M120 65 H175" {...dash} />
            <circle cx="120" cy="65" r="3" fill={INK} />
            <Label x={148} y={54}>{a}</Label>
          </>
        )
      case 'right':
        return (
          <>
            <path d="M50 105 H200 L50 15 Z" {...shape} />
            <path d="M50 91 H64 V105" fill="none" stroke={INK} strokeWidth="2" />
            <Label x={155} y={93}>{a}</Label>
            <Label x={64} y={44}>{b}</Label>
          </>
        )
      case 'angles':
        return (
          <>
            <path d="M25 108 H215 L105 12 Z" {...shape} />
            <Label x={62} y={95}>{a}</Label>
            <Label x={172} y={95}>{b}</Label>
            <Label x={107} y={42}>{c}</Label>
          </>
        )
      case 'straight':
        return (
          <>
            <path d="M20 95 H220 M120 95 L175 20" stroke={LINE} strokeWidth="4" strokeLinecap="round" />
            <Label x={176} y={74}>{a}</Label>
            <Label x={92} y={72}>{b}</Label>
          </>
        )
      case 'turn':
        return (
          <>
            <circle cx="120" cy="65" r="55" {...shape} />
            <path d="M120 65 V10 M120 65 L170 88 M120 65 L74 95" stroke={LINE} strokeWidth="3" />
            <Label x={146} y={48}>{a}</Label>
            <Label x={122} y={98}>{b}</Label>
            <Label x={92} y={52}>{c}</Label>
          </>
        )
      case 'plane': {
        const points = [labels.slice(0, 2), labels.slice(2, 4)].filter((p) => p.length).map((p) => p.map(Number))
        const reach = Math.max(...points.flat().map(Math.abs)) * 1.25
        const at = ([x, y]: number[]) => [120 + (x / reach) * 100, 65 - (y / reach) * 55]
        const spots = points.map(at)
        return (
          <>
            <path d="M12 65 H228 M120 5 V125" stroke={INK} strokeWidth="2" />
            <Label x={222} y={77}>x</Label>
            <Label x={131} y={10}>y</Label>
            {spots.length > 1 && <path d={'M' + spots.map((p) => p.join(' ')).join(' L')} {...dash} stroke={LINE} />}
            {spots.map(([x, y], i) => (
              <g key={i}>
                <circle cx={x} cy={y} r="5" fill={i ? '#f27b32' : LINE} />
                <Label x={x + (points[i][0] < 0 ? -1 : 1) * 13} y={y + (points[i][1] < 0 ? 5 : -7)}>{'AB'[i]}</Label>
              </g>
            ))}
          </>
        )
      }
    }
  }
  return (
    <svg viewBox="0 0 240 132" className="figure" role="img" aria-label={'Drawing for the question: ' + labels.filter((v) => v !== '').join(', ')}>
      {draw()}
    </svg>
  )
}
