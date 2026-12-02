import { useEffect, useMemo, useRef, useState } from 'react'
import type { CharacterBase } from '../content/characters'
import { PART_BY_ID } from '../content/parts'
import type { Look, Part } from '../content/parts'
import { say } from '../speech/phonics'
import { sfx } from '../speech/sfx'
import { stopSpeaking } from '../speech/tts'
import { Character } from './Character'
import { Confetti } from './ui'

interface Props {
  base: CharacterBase
  look: Look
  level: number
  /** Skins the wheel can land on. */
  prizes: Part[]
  /** Uses the spin and returns the prize id (already saved), or null. */
  spin: () => string | null
  /** Closed: `wear` is the prize when the child chose to put it on. */
  onClose: (wear: string | null) => void
}

const SLICE_COLORS = ['#fde68a', '#bae6fd', '#fbcfe8', '#bbf7d0', '#ddd6fe', '#fed7aa']
const SPIN_MS = 4600
const QUICK_MS = 1200

/** Ease out: fast at first, then a long slow-down so the last few slices creep past the pointer. */
function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 4)
}

/** A prize wheel of skins. Tap Spin: it whirls, ticks past each slice, slows down and lands on the prize. */
export function SkinWheel({ base, look, level, prizes, spin, onClose }: Props) {
  // Always at least six slices, so a wheel with one or two prizes left still looks like a wheel.
  const slices = useMemo(() => {
    const out: Part[] = []
    while (out.length < Math.max(6, prizes.length)) out.push(prizes[out.length % prizes.length])
    return out
  }, [prizes])
  const n = slices.length
  const step = 360 / n
  const [phase, setPhase] = useState<'ready' | 'spinning' | 'landed' | 'won'>('ready')
  const [angle, setAngle] = useState(0)
  const [prize, setPrize] = useState<string | null>(null)
  const frame = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    say('Spin the wheel to win a new skin!')
    return () => {
      cancelAnimationFrame(frame.current)
      clearTimeout(timer.current)
      stopSpeaking()
    }
  }, [])

  const go = () => {
    if (phase !== 'ready') return
    const won = spin()
    if (!won) return onClose(null)
    stopSpeaking()
    sfx.pop()
    setPrize(won)
    setPhase('spinning')
    // Pick one of the prize's slices and stop with it under the pointer, a little off centre.
    const options = slices.map((s, i) => (s.id === won ? i : -1)).filter((i) => i >= 0)
    const index = options[Math.floor(Math.random() * options.length)]
    const jitter = (Math.random() - 0.5) * step * 0.6
    const quick = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
    const turns = quick ? 1 : 5
    const end = turns * 360 + ((360 - index * step) % 360) + jitter
    const ms = quick ? QUICK_MS : SPIN_MS
    const start = performance.now()
    let lastSlice = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms)
      const a = end * easeOut(t)
      setAngle(a)
      // A click each time a slice edge passes the pointer, like a real prize wheel.
      const passed = Math.floor((a + step / 2) / step)
      if (passed !== lastSlice) {
        lastSlice = passed
        if (!quick) sfx.tap()
      }
      if (t < 1) frame.current = requestAnimationFrame(tick)
      else {
        // Hold on the stopped wheel for a moment so the child sees where it landed.
        setPhase('landed')
        sfx.star()
        timer.current = setTimeout(() => {
          setPhase('won')
          sfx.unlock()
          timer.current = setTimeout(() => sfx.fanfare(), 350)
          const name = PART_BY_ID[won]?.name
          if (name) say(`You won the ${name} skin!`)
        }, 1100)
      }
    }
    frame.current = requestAnimationFrame(tick)
  }

  const won = prize ? PART_BY_ID[prize] : null
  const size = 300
  const r = size / 2
  const gradient = slices.map((_, i) => `${SLICE_COLORS[i % SLICE_COLORS.length]} ${i * step}deg ${(i + 1) * step}deg`).join(', ')

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-ink/70 px-4 backdrop-blur-sm" role="dialog" aria-label="Skin wheel">
      {phase === 'won' && <Confetti count={60} />}

      {phase !== 'won' ? (
        <>
          <div className="text-center text-3xl font-extrabold text-white drop-shadow">🎡 Spin to win a skin!</div>
          <div className="relative" style={{ width: size, height: size }}>
            {/* pointer */}
            <div className="absolute left-1/2 top-[-18px] z-10 -translate-x-1/2" aria-hidden>
              <svg width={40} height={44} viewBox="0 0 40 44">
                <path d="M4 4 h32 l-16 36 z" fill="#ef4444" stroke="#1e1b4b" strokeWidth={4} strokeLinejoin="round" />
                <circle cx={20} cy={14} r={4} fill="white" />
              </svg>
            </div>
            {/* wheel */}
            <div
              className="absolute inset-0 rounded-full border-[6px] border-ink shadow-2xl"
              style={{ background: `conic-gradient(from ${-step / 2}deg, ${gradient})`, transform: `rotate(${angle}deg)` }}
            >
              {slices.map((s, i) => {
                const a = (i * step * Math.PI) / 180
                const d = r * 0.6
                const x = r + Math.sin(a) * d
                const y = r - Math.cos(a) * d
                return (
                  <div key={i} className="absolute" style={{ left: x, top: y, transform: `translate(-50%, -50%) rotate(${i * step}deg)` }}>
                    <Character base={base} look={{ ...look, skin: s.id, hat: null, face: null, outfit: null, aura: null }} level={level} size={n > 6 ? 62 : 72} />
                  </div>
                )
              })}
              {slices.map((_, i) => (
                <div key={`l${i}`} className="absolute left-1/2 top-0 h-1/2 w-[3px] origin-bottom -translate-x-1/2 bg-ink/25" style={{ transform: `rotate(${i * step + step / 2}deg)` }} />
              ))}
            </div>
            {/* hub */}
            <button
              onClick={go}
              disabled={phase !== 'ready'}
              className={`absolute left-1/2 top-1/2 z-10 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[5px] border-ink bg-grape text-2xl font-extrabold text-white shadow-lg ${phase === 'ready' ? 'animate-pop' : ''}`}
            >
              {phase === 'ready' ? 'SPIN!' : '🎲'}
            </button>
          </div>
          {phase === 'ready' && (
            <div className="flex flex-col items-center gap-2">
              <button onClick={go} className="btn btn-primary text-xl">
                🎡 Spin!
              </button>
              <button onClick={() => onClose(null)} className="text-sm font-bold text-white/70 underline">
                Later
              </button>
            </div>
          )}
          {phase === 'spinning' && <div className="h-[88px] text-xl font-extrabold text-white">Round and round…</div>}
          {phase === 'landed' && <div className="animate-pop h-[88px] text-3xl font-extrabold text-sun drop-shadow">{PART_BY_ID[prize ?? '']?.icon} {PART_BY_ID[prize ?? '']?.name}!</div>}
        </>
      ) : (
        won && (
          <div className="animate-pop flex flex-col items-center gap-3 rounded-[2rem] bg-white px-6 py-6 text-center shadow-2xl">
            <div className="text-lg font-extrabold uppercase tracking-wide text-grape">You won!</div>
            <Character base={base} look={{ ...look, skin: won.id }} level={level} mood="happy" size={190} />
            <div className="text-3xl font-extrabold">
              {won.icon} {won.name}
            </div>
            <button onClick={() => onClose(won.id)} className="btn btn-primary text-xl">
              ✨ Wear it!
            </button>
            <button onClick={() => onClose(null)} className="text-sm font-bold text-ink/50 underline">
              Maybe later
            </button>
          </div>
        )
      )}
    </div>
  )
}
