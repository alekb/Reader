import { useEffect, useRef, useState } from 'react'
import { useProgress } from '../store/progressStore'
import { decodableWords } from '../content/words'
import { usableGpcs } from '../engine/curriculum'
import { say } from '../speech/phonics'
import { stopSpeaking } from '../speech/tts'
import { LetterTrace } from '../components/activities/LetterTrace'
import { hintFor, priority } from './learning'
import { shuffle } from '../engine/lessonBuilder'
import { littleBooks, support } from './books'

function Pad({ model }: { model: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  return (
    <>
      <div className="relative w-full overflow-hidden rounded-2xl bg-white">
        <div className="absolute inset-0 flex items-center justify-center text-5xl text-ink/20 font-letter">{model}</div>
        <canvas
          className="relative w-full"
          style={{ touchAction: 'none', background: 'repeating-linear-gradient(transparent 0 47px,#8277cb66 47px 49px)' }}
          ref={ref}
          width={960}
          height={480}
          onPointerDown={(e) => {
            const el = e.currentTarget,
              c = el.getContext('2d')!
            el.setPointerCapture(e.pointerId)
            c.beginPath()
            c.moveTo((e.nativeEvent.offsetX * 960) / el.clientWidth, (e.nativeEvent.offsetY * 480) / el.clientHeight)
          }}
          onPointerMove={(e) => {
            const el = e.currentTarget
            if (!el.hasPointerCapture(e.pointerId)) return
            const c = el.getContext('2d')!
            c.lineWidth = 8
            c.lineCap = 'round'
            c.strokeStyle = '#472595'
            c.lineTo((e.nativeEvent.offsetX * 960) / el.clientWidth, (e.nativeEvent.offsetY * 480) / el.clientHeight)
            c.stroke()
          }}
        />
      </div>
      <button className="tile" onClick={() => ref.current?.getContext('2d')?.clearRect(0, 0, 960, 480)}>
        Clear pad
      </button>
    </>
  )
}

export function Writing() {
  const p = useProgress((s) => s.progress)!
  const study = useProgress((s) => s.study)
  const [mode, set] = useState('Spell')
  const [i, next] = useState(0)
  const [pool] = useState(() => {
    const words = shuffle(decodableWords(usableGpcs(p), p.currentGroup >= 13).map((w) => w.word)).filter((w) => w.length <= 7)
    return words.sort((a, b) => priority(p, 'spelling', b) - priority(p, 'spelling', a))
  })
  const [lines] = useState(() =>
    littleBooks
      .filter((b) => !support(b, p).length)
      .flatMap((b) => b.pages)
      .filter((l) => l.length <= 32),
  )
  const [typed, type] = useState('')
  const [message, show] = useState('')
  const [review, check] = useState(false)
  const [hint, help] = useState(false)
  const letters = 'bdpqmnuwasctefghijklorvxyz'
  const letter = letters[Math.floor(i / 2) % letters.length]
  const target =
    mode === 'Letters' ? (i % 2 ? letter.toUpperCase() : letter) : mode === 'Sentence' ? lines[i % lines.length] : pool[i % pool.length]
  function reset() {
    type('')
    show('')
    check(false)
    help(false)
  }
  function advance() {
    reset()
    next(i + 1)
  }
  useEffect(() => {
    if (target && mode !== 'Letters') void say(target)
    return () => stopSpeaking()
  }, [target, mode, i])
  return (
    <>
      <h2>Writing studio</h2>
      <div className="grid grid-cols-2 gap-2">
        {['Spell', 'Letters', 'Word', 'Sentence'].map((m) => (
          <button
            key={m}
            aria-pressed={mode === m}
            className="tile"
            onClick={() => {
              set(m)
              next(0)
              reset()
            }}
          >
            {m}
          </button>
        ))}
      </div>
      {!target ? (
        <p>Learn more sounds to unlock this activity. Try Letters in the meantime.</p>
      ) : mode === 'Spell' ? (
        <>
          <button className="tile" onClick={() => say(target)}>
            🔊 Hear the word
          </button>
          <input
            value={typed}
            className="rounded-xl bg-white p-4 text-3xl font-letter"
            aria-label="Your spelling"
            placeholder="Type what you hear"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            maxLength={18}
            disabled={message.startsWith('✓')}
            onChange={(e) => {
              if (message) show('Try from memory.')
              type(e.target.value)
            }}
          />
          <p role="status">{message}</p>
          <button
            className="btn btn-primary"
            disabled={!typed.trim() || message.startsWith('✓')}
            onClick={() => {
              const answer = typed.trim().toLowerCase(),
                right = answer === target
              const clue = hintFor(target, answer)
              if (!message) study('spelling', target, right, 0, 0, clue)
              if (right) {
                show('✓ ' + target)
                return
              }
              show(clue + ' Look at ' + target + '. Say it, cover it, then write it again.')
              type('')
            }}
          >
            Check spelling
          </button>
          {message.startsWith('✓') && (
            <button className="tile" onClick={advance}>
              Next word
            </button>
          )}
          <button className="tile" onClick={advance}>
            Skip
          </button>
        </>
      ) : (
        <>
          {mode === 'Letters' ? (
            <label>
              <input type="checkbox" checked={hint} onChange={(e) => help(e.target.checked)} /> Show a faded guide
            </label>
          ) : (
            <button className="tile" onClick={() => say(target)}>
              🔊 Hear the {mode.toLowerCase()}
            </button>
          )}
          {mode === 'Letters' && (
            <>
              <p>Watch and trace {target}. Then write it below without the guide.</p>
              <LetterTrace key={i} text={target} onDone={() => show('Now try on your own.')} />
            </>
          )}
          <p>{message || 'Use the lines. Leave a finger space between words.'}</p>
          <Pad key={mode + i} model={hint ? target : ''} />
          {!review ? (
            <button className="btn btn-primary" onClick={() => check(true)}>
              Compare my writing
            </button>
          ) : (
            <>
              <div className="text-3xl font-letter">{target}</div>
              <p>Grown-up check · Compare direction, spacing and shape. For b, start with the tall line. For d, start with the curve.</p>
              {['Looks good', 'Practice again'].map((l, j) => (
                <button
                  className="tile"
                  key={l}
                  onClick={() => {
                    study('writing', target, !j, hint ? 1 : 0)
                    advance()
                  }}
                >
                  {l}
                </button>
              ))}
            </>
          )}
          <button className="tile" onClick={advance}>
            Skip
          </button>
        </>
      )}
    </>
  )
}
