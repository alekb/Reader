import { useEffect, useRef, useState, type ReactNode } from 'react'
import { GROUPS } from '../content/gpcs'
import { useProgress } from '../store/progressStore'
import { sfx } from '../speech/sfx'
import type { createWorld } from './islandWorld'

export function JourneyMap({ children, arrival }: { children: ReactNode; arrival?: number }) {
  const p = useProgress((s) => s.progress)!
  const collect = useProgress((s) => s.collectTreasure)
  const current = Math.max(
    0,
    GROUPS.findIndex((g) => g.id === p.currentGroup),
  )
  const [zoom, setZoom] = useState(1)
  const [prize, setPrize] = useState<number | null>(null)
  const [secret, setSecret] = useState(false)
  const [hour] = useState(() => new Date().getHours())
  const light = hour < 6 || hour >= 20 ? 'night' : hour >= 17 ? 'sunset' : 'day'
  const [index, setIndex] = useState(current)
  const [landed, setLanded] = useState<number | null>(null)
  const [ready, setReady] = useState(false)
  const flying = ready && landed !== index
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<ReturnType<typeof createWorld> | null>(null)
  const previous = GROUPS.findIndex((g) => g.id === arrival)
  const start = useRef(previous < 0 ? current : previous === current ? current - 0.64 : previous)
  const down = useRef<{ x: number; id: number } | null>(null)
  const g = GROUPS[index]
  const done = p.completedGroups.includes(g.id)
  const opened = p.treasures.includes(g.id)
  const waiting = GROUPS.findIndex((group) => p.completedGroups.includes(group.id) && !p.treasures.includes(group.id))
  const here = index === current
  const sounds = g.gpcIds.filter((id) => p.gpcs[id]).length

  useEffect(() => {
    const el = canvas.current!
    let active = true
    const lost = (event: Event) => {
      event.preventDefault()
      setReady(false)
    }
    const restored = () => setReady(true)
    el.addEventListener('webglcontextlost', lost)
    el.addEventListener('webglcontextrestored', restored)
    import('./islandWorld')
      .then(({ createWorld }) => {
        if (!active) return
        engine.current = createWorld(el, start.current, setLanded)
        setReady(true)
      })
      .catch(() => {
        if (active) setReady(false)
      })
    return () => {
      active = false
      el.removeEventListener('webglcontextlost', lost)
      el.removeEventListener('webglcontextrestored', restored)
      engine.current?.dispose()
      engine.current = null
    }
  }, [])
  useEffect(() => {
    if (ready) engine.current?.focus(index, p.treasures)
  }, [index, ready, p.treasures])
  useEffect(() => {
    if (ready) engine.current?.zoom(zoom)
  }, [ready, zoom])
  function visit(i: number) {
    if (i < 0 || i >= GROUPS.length || i === index) return
    sfx.pop()
    setLanded(null)
    setZoom(1)
    setSecret(false)
    setIndex(i)
  }
  function open() {
    if (!flying && collect(g.id)) {
      setPrize(g.id)
      sfx.unlock()
    }
  }
  return (
    <section aria-label="Your journey" className="world">
      <div
        className={`seascape ${light}`}
        onPointerDown={(e) => {
          if (e.target !== canvas.current || !e.isPrimary || e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          down.current = { x: e.clientX, id: e.pointerId }
        }}
        onPointerCancel={(e) => {
          if (down.current?.id === e.pointerId) down.current = null
        }}
        onPointerUp={(e) => {
          if (down.current?.id !== e.pointerId) return
          const delta = e.clientX - down.current.x
          down.current = null
          if (Math.abs(delta) > 55) visit(index - Math.sign(delta))
        }}
      >
        <canvas ref={canvas} aria-hidden="true" style={{ opacity: ready ? 1 : 0 }} />
        {!ready && (
          <div className="island-fallback" aria-hidden="true">
            {g.theme.emoji}
          </div>
        )}
        {here && !flying && zoom === 1 && (
          <div key={index} className="island-buddy">
            {children}
          </div>
        )}
        <button className="port" disabled={!index} aria-label="Previous island" onClick={() => visit(index - 1)}>
          ‹
        </button>
        <button className="starboard" disabled={index === GROUPS.length - 1} aria-label="Next island" onClick={() => visit(index + 1)}>
          ›
        </button>
        {ready && (
          <button className="zoom-map" aria-label="Change map zoom" onClick={() => setZoom(zoom === 1 ? 2 : zoom === 2 ? 3 : 1)}>
            {zoom === 1 ? '−' : zoom === 2 ? '− −' : '＋'}
          </button>
        )}
        {!flying && (
          <button
            className="secret"
            aria-label="Discover a visitor"
            onClick={() => {
              sfx.pop()
              setSecret(!secret)
            }}
          >
            {secret ? ['🐚', '🦀', '🦄', '🐠'][index % 4] : '✦'}
          </button>
        )}
        <div className="island-count">
          {index + 1} / {GROUPS.length}
        </div>
        {done && !opened && !flying && zoom === 1 && (
          <button className="chest-target" onClick={open} aria-label="Collect island treasure">
            Open!
          </button>
        )}
      </div>
      <div className="island-info">
        <select aria-label="Explore islands" value={index} onChange={(e) => visit(Number(e.target.value))}>
          {GROUPS.map((island, i) => (
            <option key={island.id} value={i}>
              {island.theme.emoji} {island.title}{' '}
              {p.treasures.includes(island.id) ? '💎' : p.completedGroups.includes(island.id) ? '🎁' : i === current ? '★' : '🔒'}
            </option>
          ))}
        </select>
        <div aria-live="polite">
          {flying ? (
            `Flying to ${g.title}…`
          ) : opened ? (
            <span className="treasure-reveal" key={g.id}>
              💎 {g.title} crystal collected!
            </span>
          ) : done ? (
            <button onClick={open}>🎁 Open treasure chest</button>
          ) : here ? (
            g.gpcIds.length ? (
              `${sounds} / ${g.gpcIds.length} sounds · Finish to open the chest`
            ) : (
              g.tagline
            )
          ) : (
            <>🔒 {g.tagline}</>
          )}
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {!here && <button onClick={() => visit(current)}>↩ Back to {GROUPS[current].title}</button>}
          {waiting >= 0 && waiting !== index && <button onClick={() => visit(waiting)}>🎁 Find treasure</button>}
        </div>
      </div>
      {prize !== null && <Treasure id={prize} close={() => setPrize(null)} />}
      <details className="crystals">
        <summary>
          💎 My crystals · {p.treasures.length} / {GROUPS.length}
        </summary>
        <div className="grid grid-cols-8 gap-1 p-2">
          {GROUPS.map((group, i) => (
            <button
              key={group.id}
              aria-label={group.title + (p.treasures.includes(group.id) ? ' crystal' : ' empty slot')}
              onClick={() => visit(i)}
            >
              <span style={{ background: p.treasures.includes(group.id) ? group.theme.color : '#cbcde2' }}>{i + 1}</span>
            </button>
          ))}
        </div>
      </details>
    </section>
  )
}

function Treasure({ id, close }: { id: number; close: () => void }) {
  const tier = id === 16 ? 4 : id % 4 === 0 ? 3 : id % 3 === 0 ? 2 : id % 2 === 0 ? 1 : 0
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return (
    <dialog ref={dialog} onClose={close} aria-labelledby="loot-title" className={'loot tier-' + tier}>
      <div className="text-sm uppercase tracking-widest">{['Common', 'Rare', 'Epic', 'Legendary', 'Mythic'][tier]}</div>
      <div className="loot-gem" aria-hidden="true">
        💎
        {Array.from({ length: 12 }, (_, i) => (
          <i key={i} style={{ rotate: i * 30 + 'deg' }}>
            ✦
          </i>
        ))}
      </div>
      <h2 id="loot-title" className="text-2xl font-extrabold">
        {GROUPS[id - 1].title} crystal
      </h2>
      <button className="btn btn-secondary mt-4" onClick={close}>
        Keep exploring
      </button>
    </dialog>
  )
}
