import { useEffect, useRef, useState, type ReactNode } from 'react'
import { stopSpeaking } from '../speech/tts'
import '../math/math.css'

type Props = {
  title: string
  lines: string[]
  /** The drawing for a scene, and a line as it is shown. */
  art: (scene: number) => ReactNode
  show: (line: string) => ReactNode
  speak?: (line: string) => void
  again?: (line: string) => void
  done: () => void
}

/** A short lesson before something new. The child sets the pace and can leave at any time. */
export function ShortLesson({ title, lines, art, show, speak, again, done }: Props) {
  const [scene, go] = useState(0)
  const last = scene === lines.length - 1
  const text = lines[scene]
  const talk = useRef(speak)
  useEffect(() => {
    talk.current = speak
  })
  const audible = !!speak
  useEffect(() => {
    if (audible) talk.current?.(text)
    return () => stopSpeaking()
  }, [text, audible])
  return (
    <div className="math-card lesson">
      <div className="lesson-top">
        <b>✨ {title}</b>
        <button className="lesson-skip" onClick={done}>
          Skip
        </button>
      </div>
      {art(scene)}
      <p className="lesson-line" aria-live={speak ? undefined : 'polite'}>
        <span>{show(text)}</span>
      </p>
      <div className="lesson-dots" role="img" aria-label={'Step ' + (scene + 1) + ' of ' + lines.length}>
        {lines.map((_, i) => (
          <i key={i} data-on={i <= scene} />
        ))}
      </div>
      <button className="btn btn-primary" onClick={() => (last ? done() : go(scene + 1))}>
        {last ? 'My turn!' : 'Next →'}
      </button>
      <div className="flex gap-2">
        <button className="tile flex-1" disabled={!scene} onClick={() => go(scene - 1)}>
          ← Back
        </button>
        {again && (
          <button className="tile flex-1" onClick={() => again(text)}>
            🔊 Hear again
          </button>
        )}
      </div>
    </div>
  )
}
