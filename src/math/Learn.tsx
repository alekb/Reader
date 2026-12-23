import { useEffect, useRef, useState } from 'react'
import { stopSpeaking } from '../speech/tts'
import { LessonArt } from './LessonArt'
import { lessons, type Topic } from './lessons'
import { MathText } from './Prompt'

/** A short lesson before a new kind of puzzle. The child sets the pace and can leave at any time. */
export function Learn({ topic, speak, again, done }: { topic: Topic; speak?: (text: string) => void; again?: (text: string) => void; done: () => void }) {
  const { title, lines } = lessons[topic]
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
      <LessonArt topic={topic} scene={scene} />
      <p className="lesson-line" aria-live="polite">
        <MathText text={text} />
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
