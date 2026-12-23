import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useProgress } from '../store/progressStore'
import { Character } from './Character'
import { levelFor } from '../content/parts'
import { Screen, TopBar } from './ui'
import { sfx } from '../speech/sfx'
import type { createWorld } from './islandWorld'

const roofs = ['#de3858', '#5231ac', '#008477', '#ff9317']
const pets = ['🐣', '🐇', '🐲']
export function Haven() {
  const nav = useNavigate()
  const p = useProgress((s) => s.progress)!
  const update = useProgress((s) => s.decorate)
  const stories = useProgress((s) => s.sessions).filter((s) => s.completed && s.steps?.some((k) => k.kind === 'sentences' && k.correct > 0))
  const bookCount = stories.length + (p.tutor?.books.length ?? 0)
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<ReturnType<typeof createWorld> | null>(null)
  const [ready, setReady] = useState(false)
  const h = p.haven ?? { roof: 0, trees: 0, pet: -1 }
  useEffect(() => {
    let active = true
    const el = canvas.current!
    const lost = (e: Event) => {
      e.preventDefault()
      setReady(false)
    }
    const restore = () => setReady(true)
    el.addEventListener('webglcontextlost', lost)
    el.addEventListener('webglcontextrestored', restore)
    import('./islandWorld')
      .then(({ createWorld }) => {
        if (!active) return
        engine.current = createWorld(canvas.current!, 0, () => {})
        setReady(true)
      })
      .catch(() => setReady(false))
    return () => {
      active = false
      engine.current?.dispose()
      el.removeEventListener('webglcontextlost', lost)
      el.removeEventListener('webglcontextrestored', restore)
    }
  }, [])
  useEffect(() => {
    if (ready) engine.current?.decorate(roofs[h.roof], h.trees, p.wordsRead, p.treasures.length, bookCount, h.pet)
  }, [ready, h.roof, h.trees, h.pet, p.wordsRead, p.treasures.length, bookCount])
  return (
    <Screen className="gap-4 px-4 pb-8">
      <TopBar title={p.childName + '’s island'} onBack={() => nav('/')} />
      <div className="world">
        <div className="seascape">
          <canvas ref={canvas} aria-label="Your island home" />
          {!ready && (
            <div className="island-fallback" style={{ color: roofs[h.roof] }}>
              ⌂{'🌳'.repeat(h.trees)}
              {pets[h.pet]}
            </div>
          )}
          <button className="absolute bottom-[18%] left-[17%] w-[27%]" onClick={() => nav('/wardrobe')} aria-label="Try on costumes">
            <Character size={108} base={p.character} level={levelFor(p.xp)} look={p.look} />
          </button>
        </div>
        <div className="p-3 text-center font-bold">
          🏆 {p.treasures.length} treasures · 📚 {bookCount} books & story sessions
        </div>
      </div>
      <div className="tile flex-col gap-2 p-4">
        Choose a roof
        <div className="flex gap-3">
          {roofs.map((c, i) => (
            <button
              key={c}
              className="h-12 w-12 rounded-full text-white"
              aria-label={['Rose', 'Purple', 'Green', 'Orange'][i]}
              aria-pressed={i === h.roof}
              style={{ background: c }}
              onClick={() => update({ roof: i })}
            >
              {i === h.roof ? '✓' : ''}
            </button>
          ))}
        </div>
      </div>
      <button
        className="btn btn-success"
        disabled={h.trees >= 3}
        onClick={() => {
          update({ trees: h.trees + 1 })
          sfx.pop()
        }}
      >
        🌱 Plant a tree · {h.trees}/3
      </button>
      <p className="text-center font-bold">Your trees grow as you read words!</p>
      <div className="tile flex-col gap-2 p-3">
        Companions
        <div className="flex gap-3">
          {pets.map((pet, i) => {
            const needed = [1, 4, 9][i]
            const locked = p.sessionsCompleted < needed
            return (
              <button
                className="rounded-xl bg-sky-100 p-2 text-3xl"
                disabled={locked}
                key={pet}
                aria-pressed={h.pet === i}
                onClick={() => {
                  update({ pet: i, hatched: [...new Set([...(h.hatched ?? []), i])] })
                  sfx.unlock()
                }}
              >
                {h.hatched?.includes(i) ? pet : '🥚'}
                <span className="block text-xs">
                  {locked ? needed + ' sessions' : h.pet === i ? 'With you' : h.hatched?.includes(i) ? 'Choose' : 'Hatch'}
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <button className="btn btn-secondary" onClick={() => nav('/stickers')}>
        🌈 Play in Buddy World
      </button>
      <button className="btn btn-primary" onClick={() => nav('/wardrobe')}>
        Try on costumes
      </button>
    </Screen>
  )
}
