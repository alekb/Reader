import { Volume } from './Volume'
import { useState } from 'react'
import type { Question } from './curriculum'
const blue = '#255ae7',
  orange = '#f27b32'
export function Clock({ hour, minutes }: { hour: number; minutes: number }) {
  return (
    <svg className="mx-auto" width="162" viewBox="-60 -60 120 120" aria-label="Clock face">
      <circle r="57" fill="white" stroke={blue} strokeWidth="5" />
      {Array.from({ length: 12 }, (_, i) => (
        <text
          key={i}
          textAnchor="middle"
          x={43 * Math.sin((i * Math.PI) / 6)}
          y={4 - 43 * Math.cos((i * Math.PI) / 6)}
          fontSize="11"
          fontWeight="bold"
        >
          {i || 12}
        </text>
      ))}
      <path d="M0 0 V-25" transform={'rotate(' + (hour * 30 + minutes / 2) + ')'} stroke={blue} strokeLinecap="round" strokeWidth="6" />
      <path d="M0 0 V-36" transform={'rotate(' + minutes * 6 + ')'} stroke={orange} strokeLinecap="round" strokeWidth="3" />
      <circle r="4" fill="#282160" />
    </svg>
  )
}
export function Circle({
  parts,
  selected,
  toggle,
  spinner = false,
}: {
  parts: number
  selected: number[]
  toggle?: (i: number) => void
  spinner?: boolean
}) {
  const point = (i: number) => [50 + 46 * Math.sin((i * 2 * Math.PI) / parts), 50 - 46 * Math.cos((i * 2 * Math.PI) / parts)].join(' ')
  return (
    <svg width="145" viewBox="0 0 100 100" className="max-w-[48%]">
      {Array.from({ length: parts }, (_, i) => (
        <path
          key={i}
          d={'M50 50 L' + point(i) + ' A46 46 0 0 1 ' + point(i + 1) + ' Z'}
          stroke="white"
          strokeWidth="1.7"
          fill={selected.includes(i) ? blue : spinner ? orange : '#cedbf5'}
          onClick={() => toggle?.(i)}
          role={toggle ? 'button' : undefined}
          aria-label={'Piece ' + (i + 1)}
          tabIndex={toggle ? 0 : undefined}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              toggle?.(i)
            }
          }}
        />
      ))}
    </svg>
  )
}
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
function Dots({ count, other = 0 }: { count: number; other?: number }) {
  const [marked, set] = useState<number[]>([])
  return (
    <div className="beads">
      {range(count + other).map((i) => (
        <button
          key={i}
          aria-label={'Bead ' + (i + 1)}
          aria-pressed={marked.includes(i)}
          onClick={() => set(marked.includes(i) ? marked.filter((j) => j !== i) : [...marked, i])}
          style={{ backgroundColor: i < count ? blue : orange }}
        >
          {marked.includes(i) ? '✓' : ''}
        </button>
      ))}
    </div>
  )
}
function Stepper({ name, n, on, max = 10 }: { name: string; n: number; on: (v: number) => void; max?: number }) {
  return (
    <div className="stepper">
      <button aria-label={'Remove ' + name} disabled={!n} onClick={() => on(n - 1)}>
        −
      </button>
      <b>{name}</b>
      <button aria-label={'Add ' + name} disabled={n >= max} onClick={() => on(n + 1)}>
        +
      </button>
    </div>
  )
}
export function Blocks({ tens, ones }: { tens: number; ones: number }) {
  return (
    <div className="flex items-end justify-center flex-wrap gap-1">
      {range(tens).map((i) => (
        <div key={i} className="rod">
          {range(10).map((j) => (
            <i key={j} />
          ))}
        </div>
      ))}
      <div className="grid grid-cols-3 gap-1">
        {range(ones).map((i) => (
          <i key={i} className="cube" />
        ))}
      </div>
    </div>
  )
}
export function Model({ q, submit }: { q: Question; submit?: (v: string) => void }) {
  const [a, b, c] = q.values
  const [x, X] = useState(0),
    [y, Y] = useState(0)
  const [picked, P] = useState<number[]>([])
  const [groups, G] = useState(() => Array(q.action === 'share' ? a : 0).fill(0) as number[])
  const clock = q.action === 'clock',
    trade = q.action === 'trade',
    share = q.action === 'share',
    fill = q.action === 'fill'
  const left = share ? b - groups.reduce((s, n) => s + n, 0) : 0
  const value = clock
    ? x + 1 + ':' + (y ? '30' : '00')
    : trade
      ? x * 10 + y
      : share
        ? groups.every((v) => v === groups[0]) && !left
          ? groups[0]
          : 'unequal'
        : q.action === 'shade'
          ? picked.length
          : x
  const toggle = (i: number) => P(picked.includes(i) ? picked.filter((k) => k !== i) : [...picked, i])
  function model() {
    switch (q.model) {
      case 'prism':
        return <Volume rows={a} columns={b} layers={c} />
      case 'dots':
        return c ? (
          <div className="grid gap-4">
            <Dots count={a} />
            <div style={{ display: 'flex', justifyContent: 'center', scale: '1.14' }}>
              <Dots count={b} />
            </div>
          </div>
        ) : (
          <Dots count={a} other={b} />
        )
      case 'frame':
        return (
          <>
            <div className="ten">
              {range(q.action ? 10 : a + (b || 0) > 10 ? 20 : 10).map((i) => (
                <span key={i}>{i < a ? '🔵' : i < a + (q.action ? x : b || 0) ? (fill ? '🟠' : q.action ? '🍎' : '🟠') : ''}</span>
              ))}
            </div>
            {q.action && <Stepper name={fill ? 'Orange' : 'Apple'} n={x} on={X} max={10 - a} />}
          </>
        )
      case 'blocks':
        return (
          <>
            <Blocks tens={trade ? x : a - y} ones={trade ? y : b + 10 * y} />
            {trade ? (
              <>
                <Stepper name="Tens" n={x} on={X} max={9} />
                <Stepper name="Ones" n={y} on={Y} max={9} />
              </>
            ) : (
              <button className="tile" disabled={!a} onClick={() => Y(y ? 0 : 1)}>
                {y ? 'Pack ten ones' : 'Unpack one ten'}
              </button>
            )}
          </>
        )
      case 'grid':
        return share ? (
          <>
            <b>{left} 🍌 left</b>
            {groups.map((v, i) => (
              <button
                key={i}
                className="tile w-full"
                disabled={!left}
                aria-label={'Give to friend ' + (i + 1)}
                onClick={() => G(groups.map((n, j) => n + Number(j === i)))}
              >
                🐵 {'🍌'.repeat(v)} ＋
              </button>
            ))}
            <button className="underline" onClick={() => G(groups.map(() => 0))}>
              Start over
            </button>
          </>
        ) : (
          <div className="mx-auto grid w-fit gap-1" style={{ gridTemplateColumns: 'repeat(' + b + ', 1fr)' }}>
            {range(a * b).map((i) => (
              <i className="cube" key={i} />
            ))}
          </div>
        )
      case 'slice':
      case 'spinner':
        return (
          <div className="flex justify-center">
            <Circle spinner={q.model === 'spinner'} parts={a} selected={q.action ? picked : range(b)} toggle={q.action ? toggle : undefined} />
            {c && <Circle parts={c} selected={[0]} />}
          </div>
        )
      case 'clock':
        return (
          <>
            <Clock hour={clock ? x + 1 : a} minutes={clock ? y * 30 : b} />
            {clock && (
              <>
                <Stepper name="Hour" n={x} max={11} on={X} />
                <button className="tile" onClick={() => Y(1 - y)}>
                  Move 30 min
                </button>
              </>
            )}
          </>
        )
      case 'chart':
      case 'bars':
        return q.values.map((v, i) => (
          <div className="bar" key={i} style={{ width: (90 * v) / Math.max(...q.values) + '%', backgroundColor: [blue, orange, '#0d897a'][i] }}>
            {q.model === 'chart' ? range(v).map((j) => <i key={j} />) : v}
          </div>
        ))
      case 'shape':
        return (
          <svg width="135" viewBox="0 0 100 100" className="mx-auto">
            <polygon
              fill={blue}
              points={range(a)
                .map((i) =>
                  [
                    50 + 46 * Math.sin(((i + (a === 4 ? 0.5 : 0)) * 2 * Math.PI) / a),
                    50 - 46 * Math.cos(((i + (a === 4 ? 0.5 : 0)) * 2 * Math.PI) / a),
                  ].join(','),
                )
                .join(' ')}
            />
          </svg>
        )
      case 'ruler':
        return (
          <div className="flex mx-auto w-fit">
            {range(a).map((i) => (
              <div key={i} className="border-x border-indigo-950 bg-amber-300 h-10 w-6" />
            ))}
          </div>
        )
      case 'line':
        return (
          <div>
            {a} {b < 0 ? '←' : '→'} {Math.abs(b)} steps
          </div>
        )
      case 'coins':
        return (
          <div className="beads">
            {range(a + b).map((i) => (
              <strong key={i}>{i < a ? 5 : 1}¢</strong>
            ))}
          </div>
        )
      case 'scale':
        return (
          <div className="text-2xl">
            {a} + {b} ⚖️ ? + {c}
          </div>
        )
      case 'pattern':
        return <div className="text-2xl">{range(a).map((i) => (i % 2 ? '🟠' : '🔵'))}</div>
    }
  }
  return (
    <div className="model">
      {model()}
      {q.action && submit && (
        <button className="btn btn-primary w-full" disabled={share && left > 0} onClick={() => submit(String(value))}>
          Check my model
        </button>
      )}
    </div>
  )
}
