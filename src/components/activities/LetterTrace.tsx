import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { sfx } from '../../speech/sfx'
import { say } from '../../speech/phonics'
import { BASE, DESC, LINE_HEIGHT, MID, TOP, layout } from '../../content/strokes'
import type { Pt } from '../../content/strokes'
import { Tracer, pathUpTo, pointAt } from './trace'
import type { TraceEvent } from './trace'

interface Props {
  text: string
  /** Called once the letter is written: `clean` when no stroke had to be started again. */
  onDone: (clean: boolean) => void
  /** Called as the demonstration starts (say the sound). */
  onDemo?: () => void
  /** Called on the first stroke the child writes. */
  onFirstStroke?: () => void
}

/** Finger tolerances in screen pixels: about a child's fingertip. */
const TRACK_PX = 26
const START_PX = 34
/** Demonstration speed (writing units per ms) and the pause between strokes. */
const DEMO_SPEED = 0.12
const DEMO_PAUSE = 300

const INK = '#6d28d9'
const DEMO_INK = '#a78bfa'
const TRACK = '#ede9fe'
const GO = '#22c55e'

type Phase = 'demo' | 'trace' | 'oops' | 'done'

const pts = (p: Pt[]) => p.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ')

/**
 * Guided letter writing: a demonstration writes the letter stroke by stroke, then
 * the child writes each stroke from its green dot, the way the arrow goes.
 */
export function LetterTrace({ text, onDone, onDemo, onFirstStroke }: Props) {
  const lay = useMemo(() => layout(text), [text])
  const tracer = useMemo(() => new Tracer(lay.strokes, { track: 13, start: 17 }), [lay])
  const width = Math.max(lay.width, LINE_HEIGHT)
  const dx = (width - lay.width) / 2
  const markerId = `arrow-${useId().replace(/:/g, '')}`

  const groupRef = useRef<SVGGElement>(null)
  /** The finger that is writing; other fingers are ignored. */
  const pointerRef = useRef<number | null>(null)
  const strokedRef = useRef(false)
  const lastCueRef = useRef(0)
  const timers = useRef<number[]>([])
  const frame = useRef(0)
  const [phase, setPhase] = useState<Phase>('demo')
  /** The demonstration pen: which stroke and how far along it. */
  const [pen, setPen] = useState<{ index: number; s: number; from: number } | null>(null)
  const [, setTick] = useState(0)
  const rerender = () => setTick((t) => t + 1)

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }

  /** Write strokes `from`..`to` with the demonstration pen, then hand over to the child. */
  const playDemo = (from: number, to: number) => {
    cancelAnimationFrame(frame.current)
    setPhase('demo')
    let index = from
    let start = performance.now()
    const step = (now: number) => {
      const path = tracer.paths[index]
      const s = Math.min(path.len, (now - start) * DEMO_SPEED)
      setPen({ index, s, from })
      if (s < path.len || now - start < (path.len / DEMO_SPEED) + DEMO_PAUSE) {
        frame.current = requestAnimationFrame(step)
        return
      }
      if (index < to) {
        index++
        start = now
        frame.current = requestAnimationFrame(step)
        return
      }
      setPen(null)
      setPhase('trace')
    }
    frame.current = requestAnimationFrame(step)
  }

  // A new letter: start over with the demonstration.
  useEffect(() => {
    strokedRef.current = false
    setPen(null)
    setPhase('demo')
    later(() => {
      onDemo?.()
      playDemo(0, tracer.paths.length - 1)
    }, 400)
    const t = timers.current
    return () => {
      cancelAnimationFrame(frame.current)
      t.forEach(clearTimeout)
      timers.current = []
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tracer])

  const cue = (text: string) => {
    const now = Date.now()
    if (now - lastCueRef.current < 3000) return
    lastCueRef.current = now
    say(text)
  }

  const handle = (ev: TraceEvent) => {
    switch (ev.type) {
      case 'progress':
        rerender()
        break
      case 'stroke-done':
        sfx.tap()
        rerender()
        break
      case 'letter-done':
        pointerRef.current = null
        sfx.star()
        setPhase('done')
        later(() => onDone(tracer.clean && !tracer.helped), 600)
        break
      case 'reset':
        pointerRef.current = null
        sfx.wrong()
        cue(ev.cue === 'start' ? 'Start at the green dot.' : 'Follow the arrow.')
        setPhase('oops')
        later(() => {
          if (ev.helped) {
            setPhase('trace')
            handle(tracer.help())
          } else if (ev.demo) playDemo(tracer.index, tracer.index)
          else setPhase('trace')
        }, 450)
        break
    }
  }

  const toLocal = (e: React.PointerEvent): Pt | null => {
    const m = groupRef.current?.getScreenCTM()
    if (!m) return null
    // Tolerances are finger-sized on screen, whatever the letter's scale.
    tracer.setTolerance({ track: TRACK_PX / m.a, start: START_PX / m.a })
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    return { x: p.x, y: p.y }
  }

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (phase !== 'trace' || pointerRef.current !== null) return
    const p = toLocal(e)
    if (!p) return
    e.currentTarget.setPointerCapture(e.pointerId)
    pointerRef.current = e.pointerId
    const ev = tracer.down(p)
    if (ev.type !== 'reset' && !strokedRef.current) {
      strokedRef.current = true
      onFirstStroke?.()
    }
    handle(ev)
  }
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerId !== pointerRef.current || phase !== 'trace') return
    const p = toLocal(e)
    if (p) handle(tracer.move(p))
  }
  const onUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerId !== pointerRef.current) return
    pointerRef.current = null
    tracer.up()
  }

  const watchAgain = () => {
    tracer.restart()
    playDemo(0, tracer.paths.length - 1)
  }

  // ---- drawing ----
  const writing = phase === 'trace' || phase === 'oops'
  const current = writing ? tracer.current : null
  const doneUpTo = phase === 'done' ? tracer.paths.length : pen ? pen.from : tracer.index
  const startDot = current && tracer.progress === 0 ? current.pts[0] : null
  const resume = current && tracer.progress > 0 ? tracer.resumePoint : null
  const chevron = (() => {
    if (!current || current.len === 0) return null
    const s = Math.min(18, current.len * 0.4)
    const a = pointAt(current, Math.max(0, s - 4))
    const b = pointAt(current, s + 4)
    return { at: pointAt(current, s), deg: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI }
  })()

  return (
    <div className="flex flex-col items-center gap-3">
      <svg
        viewBox={`0 0 ${width} ${LINE_HEIGHT}`}
        className={`w-[78vw] max-w-[320px] touch-none select-none rounded-3xl bg-white shadow-md ${phase === 'oops' ? 'animate-[shake_0.35s_ease-in-out]' : ''}`}
        data-trace={phase}
        data-stroke={tracer.index}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <defs>
          <marker id={markerId} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0 L10 5 L0 10 z" fill={INK} />
          </marker>
        </defs>
        {/* writing lines */}
        {[TOP, MID, BASE, DESC].map((y) => (
          <line key={y} x1={0} x2={width} y1={y} y2={y} stroke={y === BASE ? '#cbd5e1' : '#e2e8f0'} strokeWidth={y === BASE ? 1.5 : 1} strokeDasharray={y === BASE ? undefined : '4 4'} />
        ))}
        <g ref={groupRef} transform={`translate(${dx} 0)`}>
          {lay.gaps.map((g) => (
            <line key={g.x} x1={g.x + 4} x2={g.x + g.w - 4} y1={BASE} y2={BASE} stroke="#94a3b8" strokeWidth={3} strokeDasharray="4 5" strokeLinecap="round" />
          ))}
          {/* the track */}
          {tracer.paths.map((p, i) => (
            <polyline key={i} points={pts(p.pts)} fill="none" stroke={TRACK} strokeWidth={17} strokeLinecap="round" strokeLinejoin="round" />
          ))}
          {/* strokes already written */}
          {tracer.paths.slice(0, doneUpTo).map((p, i) =>
            p.len === 0 ? <circle key={i} cx={p.pts[0].x} cy={p.pts[0].y} r={5} fill={INK} /> : <polyline key={i} points={pts(p.pts)} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />,
          )}
          {/* the demonstration pen */}
          {pen && (
            <g>
              {tracer.paths.slice(pen.from, pen.index).map((p, i) =>
                p.len === 0 ? <circle key={i} cx={p.pts[0].x} cy={p.pts[0].y} r={5} fill={DEMO_INK} /> : <polyline key={i} points={pts(p.pts)} fill="none" stroke={DEMO_INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />,
              )}
              {tracer.paths[pen.index].len > 0 && <polyline points={pts(pathUpTo(tracer.paths[pen.index], pen.s))} fill="none" stroke={DEMO_INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />}
              {(() => {
                const at = pointAt(tracer.paths[pen.index], pen.s)
                return <circle cx={at.x} cy={at.y} r={7} fill="#f97316" stroke="white" strokeWidth={2} />
              })()}
            </g>
          )}
          {/* the stroke to write now */}
          {current && (
            <g>
              {current.len > 0 && (
                <polyline data-active="1" points={pts(current.pts)} fill="none" stroke={DEMO_INK} strokeWidth={2.5} strokeDasharray="5 5" strokeLinecap="round" markerEnd={`url(#${markerId})`} />
              )}
              {current.len > 0 && tracer.progress > 0 && <polyline points={pts(pathUpTo(current, tracer.progress))} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />}
              {chevron && tracer.progress === 0 && (
                <path d="M-5 -6 L4 0 L-5 6" transform={`translate(${chevron.at.x} ${chevron.at.y}) rotate(${chevron.deg})`} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
              )}
              {startDot && (
                <g data-start="1">
                  <circle cx={startDot.x} cy={startDot.y} r={9} fill={GO} stroke="white" strokeWidth={2} />
                  <text x={startDot.x} y={startDot.y + 0.5} fill="white" fontSize={11} fontWeight={800} textAnchor="middle" dominantBaseline="central">
                    {tracer.index + 1}
                  </text>
                </g>
              )}
              {resume && <circle cx={resume.x} cy={resume.y} r={7} fill={GO} stroke="white" strokeWidth={2} />}
            </g>
          )}
        </g>
      </svg>
      <button onClick={watchAgain} disabled={phase !== 'trace'} className="btn btn-secondary text-lg">
        ▶ Watch again
      </button>
    </div>
  )
}
