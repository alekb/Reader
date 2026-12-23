import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { levelFor } from '../content/parts'
import { companions } from '../content/stickerWorld'
import { useProgress } from '../store/progressStore'
import { sfx } from '../speech/sfx'
import { Character, type Mood } from './Character'
import { ACTS, friendOf, lookAt, lookAtElement, onCue, type Act } from './cast'

export type Scene = 'safari' | 'bridge' | 'rescue' | 'castle' | 'cave' | 'math' | 'story' | 'train'

export interface Line {
  text: string
  mood: Mood
  /** A shorter stage, for activities that need the room. */
  compact: boolean
}
const Prompter = createContext<(line: Line) => void>(() => {})
export const StageLines = Prompter.Provider

/** What the buddy on the stage says and feels during this part of the activity. */
export function Mascot({ text = '', mood = 'idle', compact = false }: { text?: string; mood?: Mood; compact?: boolean }) {
  const say = useContext(Prompter)
  useLayoutEffect(() => say({ text, mood, compact }), [say, text, mood, compact])
  return null
}

interface Props extends Partial<Line> {
  title: string
  count: string
  scene: Scene
  /** Quest steps in this scene, and how many the child has won. */
  total: number
  reached: number
  /** Picks which friend comes along. */
  turn: number
  /** Draws one quest step on the ground. */
  prop?: (index: number, lit: boolean) => ReactNode
  /** Fills the ground instead of the quest steps. */
  ground?: ReactNode
  /** Who or what the story is about, standing between the friends. */
  guest?: string
  /** Leaves the child's stickers at home, where another picture would distract from the one being taught. */
  focus?: boolean
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Throw what was on the tapped tile over to the buddy. */
function toss(from: Element, to: Element) {
  const text = (from.textContent ?? '').trim()
  if (calm() || !text || [...text].length > 9) return
  const a = from.getBoundingClientRect()
  const b = to.getBoundingClientRect()
  const treat = document.createElement('div')
  treat.className = 'treat font-letter'
  treat.setAttribute('aria-hidden', 'true')
  treat.textContent = text
  document.body.append(treat)
  const x = a.left + a.width / 2,
    y = a.top + a.height / 2
  const dx = b.left + b.width / 2 - x,
    dy = b.top + b.height * 0.55 - y
  const at = (u: number, up: number, scale: number) => `translate(${x + dx * u}px, ${y + dy * u - up}px) translate(-50%, -50%) scale(${scale})`
  treat.animate(
    [{ transform: at(0, 0, 1) }, { transform: at(0.55, 70, 1.25), offset: 0.55 }, { transform: at(1, 0, 0.25) }],
    { duration: 520, easing: 'ease-in-out' },
  ).onfinish = () => treat.remove()
}

/**
 * The play area above every activity: the child's buddy and a friend act out
 * what happens. The buddy catches right answers, walks a step along the quest
 * for each win, and high-fives the friend waiting at the end.
 */
export function Stage({ title, count, scene, total, reached, turn, prop, ground, guest, focus, text = '', mood = 'idle', compact = false }: Props) {
  const p = useProgress((s) => s.progress)!
  const friend = friendOf(p.character, turn)
  const buddy = useRef<HTMLButtonElement>(null)
  const [act, setAct] = useState<{ name: Act }>()
  const [friendAct, setFriendAct] = useState<{ name: Act }>()
  const [hop, setHop] = useState({ id: 0, kind: '' })
  // Stickers from the child's world come along, and join in when an answer is right.
  const pals = focus ? [] : companions(p)
  const [joy, setJoy] = useState(0)
  const [shout, setShout] = useState({ id: 0, text: '' })
  const [spot, setSpot] = useState({ at: Math.min(1, reached / total), facing: 0 })
  const spotRef = useRef(spot.at)
  const lastAct = useRef(0)
  const finale = useRef({ until: 0, timers: [] as number[] })
  const taps = useRef(0)

  const play = (mine?: Act, theirs?: Act) => {
    lastAct.current = performance.now()
    if (mine) setAct({ name: mine })
    if (theirs) setFriendAct({ name: theirs })
  }
  const leap = (kind: string) => setHop((h) => ({ id: h.id + 1, kind }))
  const cheerOn = (text: string) => setShout((s) => ({ id: s.id + 1, text }))

  useEffect(() => {
    let later = 0
    const off = onCue(({ kind, from }) => {
      clearTimeout(later)
      if (from && buddy.current && (kind === 'right' || kind === 'give')) {
        toss(from, buddy.current)
        const r = buddy.current.getBoundingClientRect()
        lookAt(r.left + r.width / 2, r.bottom + 120, 450)
      }
      if (kind === 'right') {
        play('cheer', 'cheer')
        setJoy((n) => n + 1)
        leap('hop')
        cheerOn(['🎉', '⭐', '👏', '💜'][Math.floor(Math.random() * 4)])
      } else if (kind === 'wrong') {
        play('oops', 'wave')
        cheerOn('💪')
      } else if (kind === 'retry') {
        if (from) lookAtElement(from, 4000)
        play('point', 'point')
      } else if (kind === 'help') play('listen', 'listen')
      else later = window.setTimeout(() => play('nod'), 380)
    })
    return () => {
      off()
      clearTimeout(later)
    }
  }, [])

  // Walk to the next quest step. At the end the friends high-five; when a new
  // scene begins, the buddy strolls back to the start.
  const goal = Math.min(1, reached / total)
  useEffect(() => {
    const distance = goal - spotRef.current
    if (!distance) return
    // The lesson moves on moments after the last win. The high-five still plays
    // out over the next scene, and only then does the buddy stroll back.
    const last = goal === 1
    const timers: number[] = last ? finale.current.timers : []
    const after = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms))
    if (last) {
      spotRef.current = goal
      finale.current.until = performance.now() + 60 + ACTS.walk + ACTS.highfive
    }
    const wait = last ? 60 : Math.max(distance < 0 ? 900 : 480, finale.current.until - performance.now())
    after(wait, () => {
      spotRef.current = goal
      setSpot({ at: goal, facing: distance > 0 ? 0.95 : -0.95 })
      play('walk')
      after(ACTS.walk, () => {
        setSpot({ at: goal, facing: last ? 0.5 : 0 })
        if (last) {
          play('highfive', 'highfive')
          cheerOn('🙌')
        }
      })
    })
    if (!last) return () => timers.forEach(clearTimeout)
  }, [goal])
  useEffect(() => {
    const { timers } = finale.current
    return () => timers.forEach(clearTimeout)
  }, [])

  // While the child thinks, the friends keep each other company.
  useEffect(() => {
    let turnTaken = 0
    const timer = setInterval(() => {
      if (document.hidden || performance.now() - lastAct.current < 4500) return
      const [mine, theirs] = ([['wave', 'wave'], ['point', undefined], ['giggle', 'giggle'], [undefined, 'wave'], ['listen', undefined]] as const)[turnTaken++ % 5]
      play(mine, theirs)
    }, 1500)
    return () => clearInterval(timer)
  }, [])

  const poke = () => {
    sfx.pop()
    const [name, kind] = ([['giggle', 'wobble'], ['cheer', 'hop'], ['wave', 'spin'], ['highfive', 'hop']] as const)[taps.current++ % 4]
    play(name, name === 'highfive' ? 'highfive' : 'giggle')
    leap(kind)
  }

  return (
    <section className={`stage scene-${scene} ${compact ? 'stage-compact' : ''}`} aria-label={title}>
      <div className="stage-top">
        <strong>{title}</strong>
        <span>{count}</span>
      </div>
      {text && (
        <div className="stage-line" key={text}>
          {text}
        </div>
      )}
      <div className="stage-pals" aria-hidden="true">
        {pals.map((s, i) => (
          <span key={s.id} className={s.play === 'fly' || s.play === 'sky' ? 'aloft' : ''} style={{ '--slot': i, '--grow': Math.min(2.4, Math.max(0.85, s.size / 14)), zIndex: 100 - s.size } as React.CSSProperties}>
            <b key={joy} className={joy ? 'play-' + s.play : ''}>
              {s.emoji}
            </b>
          </span>
        ))}
      </div>
      <div className="stage-ground" aria-hidden="true">
        {ground ?? (total <= 12 && prop ? (
          Array.from({ length: total }, (_, i) => (
            <i key={i} className={i < reached ? 'lit' : ''}>
              {prop(i, i < reached)}
            </i>
          ))
        ) : (
          <b style={{ width: goal * 100 + '%' }} />
        ))}
      </div>
      {guest && (
        <div className="stage-guest" aria-hidden="true">
          <span key={text + reached}>{guest}</span>
        </div>
      )}
      <button type="button" className="actor friend" onClick={() => { sfx.pop(); play('wave', 'giggle'); cheerOn('😄') }} aria-label={`Say hi to ${friend.name}`}>
        <Character base={friend.base} mood="idle" size={150} act={friendAct} facing={-0.45} />
        {shout.id > 0 && (
          <span key={shout.id} className="shout" aria-hidden="true">
            {shout.text}
          </span>
        )}
      </button>
      <button type="button" ref={buddy} className="actor hero" style={{ '--at': spot.at } as React.CSSProperties} onClick={poke} aria-label="Play with your buddy">
        <span key={hop.id} className={hop.kind && 'move-' + hop.kind}>
          <Character
            base={p.character}
            look={p.look}
            level={levelFor(p.xp)}
            mood={mood === 'talking' ? 'idle' : mood}
            size={210}
            voice
            act={act}
            facing={spot.facing}
          />
        </span>
      </button>
    </section>
  )
}
