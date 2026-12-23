import { profileKey } from './speech'
import { useEffect, useState } from 'react'
import { useProgress } from '../store/progressStore'
import { say, speakSound, speakWord } from '../speech/phonics'
import { stopSpeaking } from '../speech/tts'

import { books, littleBooks, soundsFor, support, type Book } from './books'
import { Voice } from './Voice'
import { empty } from './learning'
import { sfx } from '../speech/sfx'
import { Stage } from '../components/Stage'
import { cue } from '../components/cast'
import { shuffle } from '../engine/lessonBuilder'

export function Library({ leave }: { leave: () => void }) {
  const p = useProgress((s) => s.progress)!
  const [book, select] = useState<Book>()
  const [short, toggle] = useState(false)
  const [filter, set] = useState('All')
  const t = p.tutor ?? empty
  const list = (short ? littleBooks : books)
    .map((b) => ({ b, help: support(b, p).length }))
    .filter(({ b, help }) => filter === 'All' || (filter === 'Independent' ? help === 0 : t.books.includes(b.id)))
  const recommendation = [...list].sort((a, b) => Number(t.books.includes(a.b.id)) - Number(t.books.includes(b.b.id)) || a.help - b.help)[0]
  const previous = [...t.events].reverse().find((e) => e.skill === 'fluency')
  const repeat = list.find(({ b }) => previous?.item === b.title + (short ? ' · phonics' : ''))
  if (book) return <Reader book={book} back={() => select(undefined)} />
  return (
    <>
      <h2>
        My bookshelf · {t.books.length}/{books.length}
      </h2>
      <div className="flex gap-2">
        <button className="tile flex-1" aria-pressed={short} onClick={() => toggle(true)}>
          Phonics edition
        </button>
        <button className="tile flex-1" aria-pressed={!short} onClick={() => toggle(false)}>
          Full stories
        </button>
      </div>
      <p>Independent books use sounds you’ve practiced successfully. Read the others together. Purple words have extra support.</p>
      <div className="flex gap-2">
        {['All', 'Independent', 'Finished'].map((f) => (
          <button className="tile flex-1" aria-pressed={filter === f} key={f} onClick={() => set(f)}>
            {f}
          </button>
        ))}
      </div>
      {repeat && previous && (!previous.correct || previous.hints > 0) && (
        <button className="tile" onClick={() => select(repeat.b)}>
          Read again together · {repeat.b.title}
        </button>
      )}
      {recommendation && (
        <button className="btn btn-primary" onClick={() => select(recommendation.b)}>
          Try {recommendation.b.title}
        </button>
      )}
      {!list.length && <p>Read together first or practice a few more sounds.</p>}
      <div className="grid grid-cols-2 gap-3">
        {list.map(({ b, help }) => (
          <button key={b.id} onClick={() => select(b)} className="tile flex-col">
            <span className="text-5xl">{b.icon}</span>
            {t.books.includes(b.id) && '✓ '}
            {b.title}
            <small>{help ? help + ' supported words' : 'Independent'}</small>
          </button>
        ))}
      </div>
      <button className="tile" onClick={leave}>
        Back to learning
      </button>
    </>
  )
}

function Reader({ book: b, back }: { book: Book; back: () => void }) {
  const p = useProgress((s) => s.progress)!
  const t = p.tutor ?? empty
  const study = useProgress((s) => s.study)
  const update = useProgress((s) => s.tutorUpdate)
  const [page, turn] = useState(0)
  const [mode, setMode] = useState('Together')
  const [shared, share] = useState(false)
  const [questionHelp, assist] = useState(0)
  const [help, setHelp] = useState(0)
  const [done, setDone] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [check, setCheck] = useState(0)
  const [listened, listen] = useState(false)
  const [rated, rate] = useState(false)
  const title = b.title + (littleBooks.includes(b) ? ' · phonics' : '')
  const [supportedReading, markSupported] = useState(false)
  const [elapsed, time] = useState(0)
  const [started] = useState(Date.now)
  const [orders] = useState(() => [shuffle([b.answer, b.other]), shuffle([b.pages[0], b.pages.at(-1)!])])
  const line = b.pages[page]
  const assisted = shared || mode !== 'Independent' || !!help || listened
  const needs = support(b, p)
  const history = t.events.filter((e) => e.skill === 'fluency' && e.item === title)
  useEffect(() => {
    stopSpeaking()
    if (line && mode === 'Echo') void say(line)
    return () => stopSpeaking()
  }, [line, mode])
  function hear(text: string) {
    listen(true)
    cue('help')
    stopSpeaking()
    void say(text)
  }
  function answer(choice: string, from: Element) {
    const right = check ? b.pages[0] : b.answer
    if (!feedback)
      study(check ? 'Sequencing' : listened ? 'listening' : 'Comprehension', title, choice === right, questionHelp + help + (shared ? 1 : 0))
    if (choice !== right) {
      cue('wrong')
      setFeedback('Look back at the story. Try again.')
      return
    }
    cue('right', from)
    assist(0)
    setFeedback('')
    if (!check) {
      setCheck(1)
      return
    }
    const latest = useProgress.getState().progress!.tutor ?? empty
    update({ books: [...new Set([...latest.books, b.id])] })
    sfx.fanfare()
    setDone(true)
  }
  const prompt = check ? 'Which happened first?' : b.question
  return (
    <>
      <button className="tile" onClick={back}>
        ← Bookshelf
      </button>
      <h2>
        {b.icon} {b.title}
      </h2>
      <Stage
        scene="story"
        title={done ? 'The end' : line ? 'Story time' : 'Story quiz'}
        count={line && !done ? page + 1 + ' / ' + b.pages.length : ''}
        // Every page is a step, then the two questions.
        total={b.pages.length + 2}
        reached={done ? b.pages.length + 2 : line ? page : b.pages.length + check}
        turn={b.title.length}
        guest={b.icon}
        prop={(_, lit) => (lit ? '📖' : '📄')}
        text={
          done
            ? 'What a story!'
            : !line
              ? feedback
                ? 'Let’s look back together.'
                : 'What do you remember?'
              : mode === 'Echo'
                ? 'Listen, then say it with me!'
                : mode === 'Independent'
                  ? 'Read it to me!'
                  : 'Let’s read together!'
        }
        mood={done ? 'happy' : 'idle'}
        compact
      />
      {done ? (
        <>
          <h2>📚 On your shelf!</h2>
          <p>Retell the beginning, middle and end. Why did things happen? What could happen next?</p>
          <p>Grown-up check · Listen for accurate words, natural pauses and expression. Reread on another day for practice.</p>
          {!rated &&
            ['Read smoothly', 'Practice together'].map((label, i) => (
              <button
                className="tile"
                key={label}
                onClick={() => {
                  study('fluency', title, !i, supportedReading ? 1 : 0, elapsed)
                  rate(true)
                }}
              >
                {label}
              </button>
            ))}
          <p>
            {history.length} adult checks · {history.filter((e) => e.correct && !e.hints).length} smooth independent readings
          </p>
          {history.slice(-3).map((e) => (
            <small key={e.key}>
              {new Date(e.at).toLocaleDateString()} · {e.correct ? 'Smooth' : 'Keep practicing'} · {e.hints ? 'Supported' : 'Independent'} ·{' '}
              {Math.round(e.ms / 1000)}s on pages
            </small>
          ))}
          <button className="btn btn-primary" onClick={back}>
            Choose another book
          </button>
        </>
      ) : line ? (
        <>
          <div className="flex gap-1">
            {['Echo', 'Together', 'Independent'].map((m) => (
              <button
                key={m}
                className="tile flex-1"
                disabled={m === 'Independent' && needs.length > 0}
                aria-pressed={mode === m}
                onClick={() => {
                  if (m === 'Echo') listen(true)
                  setMode(m)
                }}
              >
                {m}
              </button>
            ))}
          </div>
          <small>
            {mode === 'Echo'
              ? 'Listen, then repeat.'
              : mode === 'Independent'
                ? 'Read by yourself.'
                : 'Tap a word for help. Read with a grown-up.'}
          </small>
          <div key={page} className="book-page">
            {line.split(' ').map((word, i) => {
              const w = word.toLowerCase().replace(/[^a-z]/g, '')
              return (
                <button
                  className={'font-letter ' + (needs.includes(w) ? 'text-grape underline' : '')}
                  key={i}
                  onClick={() => {
                    stopSpeaking()
                    cue('help')
                    setHelp((h) => h + 1)
                    const entry = soundsFor(w)
                    if (entry) for (const id of entry) void speakSound(id)
                    void speakWord(w)
                  }}
                >
                  {word}
                </button>
              )
            })}
          </div>
          <button className="tile" onClick={() => hear(line)}>
            🔊 Read to me
          </button>
          <Voice key={'voice-' + page} child={profileKey(p)} line={line} />
          <div className="flex items-center justify-between">
            <button disabled={!page} className="tile" onClick={() => turn(page - 1)}>
              ←
            </button>
            {page + 1} / {b.pages.length}
            <button
              className="btn btn-primary"
              onClick={() => {
                if (mode === 'Together' && !listened) share(true)
                if (page + 1 === b.pages.length && !elapsed) {
                  time(Date.now() - started)
                  markSupported(assisted)
                }
                turn(page + 1)
              }}
            >
              Next →
            </button>
          </div>
        </>
      ) : (
        <>
          <h2>{prompt}</h2>
          <button
            className="tile"
            onClick={() => {
              assist((n) => n + 1)
              void say(prompt)
            }}
          >
            🔊 Hear question
          </button>
          {orders[check].map((c) => (
            <div className="flex gap-2" key={c}>
              <button className="tile flex-1 text-xl" onClick={(e) => answer(c, e.currentTarget)}>
                {c}
              </button>
              <button
                className="tile"
                aria-label={'Hear ' + c}
                onClick={() => {
                  assist((h) => h + 1)
                  void say(c)
                }}
              >
                🔊
              </button>
            </div>
          ))}
          <p role="status">{feedback}</p>
          <button
            className="tile"
            onClick={() => {
              turn(0)
              assist((h) => h + 1)
            }}
          >
            Look back
          </button>
        </>
      )}
    </>
  )
}
