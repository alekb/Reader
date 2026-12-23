import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { levelFor } from '../content/parts'
import { STICKER_BY_ID, type Play } from '../content/stickers'
import { BUDDY_HOME, freeSpot, moveTo, worldOf, type Placed } from '../content/stickerWorld'
import { speakWord } from '../speech/phonics'
import { sfx } from '../speech/sfx'
import { stopSpeaking } from '../speech/tts'
import { useProgress } from '../store/progressStore'
import { Character } from './Character'
import { ACTS, friendOf, lookAtElement, type Act } from './cast'
import { Confetti } from './ui'

/** What the buddy and the friend do when a sticker is played with. */
const REACTIONS: Record<Play, [Act, Act]> = {
  fly: ['point', 'point'],
  sky: ['cheer', 'wave'],
  place: ['point', 'cheer'],
  hop: ['wave', 'giggle'],
  drive: ['cheer', 'wave'],
  eat: ['giggle', 'giggle'],
  dance: ['cheer', 'cheer'],
  treasure: ['cheer', 'cheer'],
  party: ['cheer', 'highfive'],
  swim: ['giggle', 'point'],
}
const RIDE = 1700
/** The buddy keeps left of its friend. */
const reach = (x: number) => Math.min(63, Math.max(18, x))

/** The scene where the child's stickers live with their buddy. Drag them around; tap one to play with it. */
export function StickerWorld() {
  const p = useProgress((s) => s.progress)!
  const arrange = useProgress((s) => s.arrangeStickers)
  const world = worldOf(p)
  const friend = friendOf(p.character, p.currentGroup)
  const scene = useRef<HTMLDivElement>(null)
  const grab = useRef<{ id: string; x: number; y: number; dx: number; dy: number; moved: boolean } | null>(null)
  /** This touch belongs to a sticker, so the click that follows is not for a character. */
  const grabbed = useRef(false)
  const timers = useRef<number[]>([])
  const [held, setHeld] = useState<Placed | null>(null)
  const [playing, setPlaying] = useState({ id: '', n: 0 })
  const [spot, setSpot] = useState({ at: BUDDY_HOME, facing: 0, riding: false })
  const [mirrored, mirror] = useState(false)
  const [act, setAct] = useState<{ name: Act }>()
  const [friendAct, setFriendAct] = useState<{ name: Act }>()

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout)
      stopSpeaking()
    },
    [],
  )

  function play(item: Placed, el: Element) {
    const s = STICKER_BY_ID[item.id]
    timers.current.forEach(clearTimeout)
    timers.current = []
    const after = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms))
    const [mine, theirs] = REACTIONS[s.play]
    stopSpeaking()
    void speakWord(s.name)
    lookAtElement(el, 2500)

    // Walk over to things on the ground; look up at things in the sky.
    const near = item.y < 48 ? spot.at : reach(item.x + (item.x > spot.at ? -15 : 15))
    const steps = Math.abs(near - spot.at) > 4
    const facing = item.x > near ? 0.5 : -0.5
    if (steps) {
      setSpot({ at: near, facing: near > spot.at ? 0.95 : -0.95, riding: false })
      setAct({ name: 'walk' })
    } else setSpot({ at: near, facing, riding: false })
    // Touching a sticker makes it one of the latest, which come along to lessons.
    arrange({ items: moveTo(world.items, item.id, item.x, item.y) })

    after(steps ? ACTS.walk : 0, () => {
      sfx.star()
      setPlaying((old) => ({ id: item.id, n: old.n + 1 }))
      setAct({ name: mine })
      setFriendAct({ name: theirs })
      if (item.id === 'sun' || item.id === 'moon') arrange({ night: item.id === 'moon' })
      if (s.play !== 'drive') return setSpot({ at: near, facing, riding: false })
      const { items } = worldOf(useProgress.getState().progress!)
      const right = item.x < 50
      const park = freeSpot(items, item.id, (x) => (right ? x > 50 && x < 75 : x < 50))
      const stop = reach(park.x)
      // Vehicle emoji face left.
      mirror(right)
      setSpot({ at: stop, facing: right ? 0.9 : -0.9, riding: true })
      arrange({ items: moveTo(items, item.id, park.x, park.y) })
      after(RIDE, () => {
        // Hop off and step aside.
        setSpot({ at: reach(park.x + (right ? -20 : 20)), facing: right ? 0.5 : -0.5, riding: false })
        setAct({ name: 'walk' })
      })
    })
    after(3200, () => setPlaying((old) => ({ id: '', n: old.n })))
  }

  /**
   * What a finger means to touch: the smallest thing under it, so a castle never
   * swallows the bee flying past. Behind a character only small things count,
   * or the buddy in front of the castle could not be tapped.
   */
  function under(e: PointerEvent): Element | undefined {
    const stack = document.elementsFromPoint(e.clientX, e.clientY)
    const size = (el: Element) => STICKER_BY_ID[el.getAttribute('data-id')!].size
    const character = stack.findIndex((el) => el.closest('.world-buddy, .world-friend'))
    const found = stack.filter((el) => el.matches('.world-sticker'))
    return found.filter((el) => character < 0 || stack.indexOf(el) < character || size(el) < 16).sort((a, b) => size(a) - size(b))[0]
  }

  function poke() {
    if (grabbed.current) return
    sfx.pop()
    setAct({ name: 'giggle' })
    setFriendAct({ name: 'giggle' })
  }

  /** Where the pointer is, in percent of the scene. */
  function at(e: PointerEvent) {
    const r = scene.current!.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }
  }
  function down(e: PointerEvent) {
    grabbed.current = false
    if (grab.current || !e.isPrimary || e.button) return
    const el = under(e)
    const item = world.items.find((i) => i.id === el?.getAttribute('data-id'))
    if (!item) return
    grabbed.current = true
    scene.current!.setPointerCapture(e.pointerId)
    const { x, y } = at(e)
    grab.current = { id: item.id, x: e.clientX, y: e.clientY, dx: item.x - x, dy: item.y - y, moved: false }
  }
  function drag(e: PointerEvent) {
    const g = grab.current
    if (!g) return
    if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 8) return
    g.moved = true
    const { x, y } = at(e)
    setHeld(moveTo([], g.id, x + g.dx, y + g.dy)[0])
  }
  function drop(e: PointerEvent) {
    const g = grab.current
    if (!g) return
    grab.current = null
    setHeld(null)
    const item = world.items.find((i) => i.id === g.id)
    // The browser took the touch over (to scroll, say): put it back where it was.
    if (e.type !== 'pointerup') {
      grabbed.current = false
      return
    }
    // The click that belongs to this touch comes right after it.
    setTimeout(() => (grabbed.current = false), 60)
    if (g.moved && held) {
      arrange({ items: moveTo(world.items, held.id, held.x, held.y) })
      sfx.pop()
    } else if (item) play(item, scene.current!.querySelector(`[data-id="${g.id}"]`)!)
  }
  function keys(e: KeyboardEvent, item: Placed) {
    const step = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key]
    if (!step) return
    e.preventDefault()
    arrange({ items: moveTo(world.items, item.id, item.x + step[0], item.y + step[1]) })
  }

  const now = STICKER_BY_ID[playing.id]
  const label = world.items.find((i) => i.id === playing.id)
  // Drawn in a fixed order so that a sticker keeps its element while its place in the list changes.
  const items = world.items.filter((i) => STICKER_BY_ID[i.id]).sort((a, b) => a.id.localeCompare(b.id))
  return (
    <section ref={scene} className={`sticker-world ${world.night ? 'night' : ''} ${now ? 'fx-' + now.id : ''}`} aria-label="Buddy World" onPointerDown={down} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop} onLostPointerCapture={drop}>
      <div className="world-fx" key={'fx' + playing.n} aria-hidden="true" />
      <div className="world-pond" aria-hidden="true" />
      {(now?.play === 'party' || now?.name === 'Circus') && <Confetti key={playing.n} />}
      <button type="button" className="world-friend" onClick={poke} aria-label={`Say hi to ${friend.name}`}>
        <Character base={friend.base} size={150} act={friendAct} facing={-0.35} />
      </button>
      <button type="button" className={`world-buddy ${spot.riding ? 'riding' : ''}`} style={{ left: spot.at + '%' }} onClick={poke} aria-label="Play with your buddy">
        <Character base={p.character} look={p.look} level={levelFor(p.xp)} size={170} voice act={act} facing={spot.facing} />
      </button>
      {items.map((item) => {
        const s = STICKER_BY_ID[item.id]
        const { x, y } = held?.id === item.id ? held : item
        const on = playing.id === item.id
        return (
          <button
            type="button"
            key={item.id}
            data-id={item.id}
            className={`world-sticker is-${s.play} ${held?.id === item.id ? 'held' : ''} ${on ? 'on' : ''} ${on && mirrored && s.play === 'drive' ? 'mirrored' : ''}`}
            style={{ left: x + '%', top: y + '%', '--x': x, '--y': y, '--size': s.size } as CSSProperties}
            aria-label={`${s.name}. Tap to play, drag to move`}
            onKeyDown={(e) => keys(e, item)}
            onClick={(e) => {
              // Fingers and mice are handled by the scene; this is the keyboard or a screen reader.
              if (e.detail === 0) play(item, e.currentTarget)
            }}
          >
            <span key={on ? playing.n : 0} className={on ? 'play-' + s.play : ''}>
              {s.emoji}
            </span>
          </button>
        )
      })}
      {now && label && (
        <em key={'word' + playing.n} className="world-word font-letter" style={{ left: Math.min(80, Math.max(20, label.x)) + '%', top: (label.y > 85 ? label.y - now.size : label.y) + '%' }}>
          {now.name.toLowerCase()}
        </em>
      )}
      {!items.length && <p className="world-empty">Hatch an egg to bring your first surprise here!</p>}
    </section>
  )
}
