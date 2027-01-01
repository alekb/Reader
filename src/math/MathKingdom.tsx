import { Path } from './Path'
import { gradeOf, grades, READS_ALONE } from './course'
import { useMemo, useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useProgress } from '../store/progressStore'
import { Screen, TopBar } from '../components/ui'
import { Character } from '../components/Character'
import { Stage } from '../components/Stage'
import { cue } from '../components/cast'
import { say } from '../speech/phonics'
import { readable } from '../speech/spoken'
import { deviceVoiceState, stopSpeaking, warmUp } from '../speech/tts'
import { sfx } from '../speech/sfx'
import { asksName, title, world, worlds, generate, type Question } from './curriculum'
import {
  answers,
  begin,
  correction,
  initial,
  next,
  recommend,
  respond,
  status,
  testing,
  tracks,
  type MathData,
  type Mode,
} from './engine'
import { Model } from './Models'
import { Choice, MathText, Picture, Words } from './Prompt'
import { Lab } from './Lab'
import { Learn } from './Learn'
import { totalEarned } from '../engine/coins'
import { firstTime, learn, lessonFor } from './lessons'
import './math.css'

const narrate = (text: string) => {
  stopSpeaking()
  void say(readable(text))
}
type ScreenName = 'course' | 'home' | 'run' | 'summary' | 'world' | 'lab' | 'replace'
type Mission = { mode: Mode; focus: string }
/** The right answer. A named shape is shown with its name, for children who cannot read it. */
function Solved({ q }: { q: Question }) {
  return asksName(q) ? <Choice q={q} value={q.answer} solved /> : <MathText text={q.answer} />
}
export function MathKingdom() {
  const p = useProgress((s) => s.progress)!
  const m = p.math ?? initial
  const update = useProgress((s) => s.updateMath)
  const nav = useNavigate()
  const [params] = useSearchParams()
  const [page, go] = useState<ScreenName>(params.get('view') === 'course' ? 'course' : 'home')
  const [island, set] = useState(worlds[0])
  const [pending, choose] = useState<Mission>()
  const [now] = useState(Date.now)
  const [audio, sound] = useState(true)
  const [strategy, selectStrategy] = useState('')
  const [feedback, show] = useState<{ text: string; right: boolean; q: Question; xp: number; coins: number }>()
  const run = m.run
  const paused = run && !run.closed
  const panel = useRef<HTMLDivElement>(null)
  const target = useMemo(() => recommend(m, now), [m, now])
  const [grade, selectGrade] = useState(() => gradeOf(target))
  const done = answers(m)
  const check = run && testing(run.mode)
  const current = paused ? next(m) : null
  // A new kind of puzzle opens with its short lesson. Checks and challenges never do.
  const [watching, watch] = useState('')
  const lesson = current && run && !testing(run.mode) && (watching === current.key || (run.mode === 'lesson' && firstTime(m, current.id))) ? lessonFor(current.id) : null
  const reads = !!current && gradeOf(current.id) >= READS_ALONE
  const crystals = new Set(m.crystals)
  const earned = done.reduce((n, e) => n + e.xp, 0)
  useEffect(() => {
    panel.current?.scrollIntoView({ block: 'start' })
    window.scrollTo(0, 0)
    return () => stopSpeaking()
  }, [page, current?.key])
  function start(mode: Mode, focus = '', replace = false) {
    if (paused && !replace) {
      choose({ mode, focus })
      go('replace')
      return
    }
    warmUp()
    update((data) => begin(data, mode, focus))
    show(undefined)
    go('run')
  }
  function resume() {
    warmUp()
    show(undefined)
    go('run')
  }
  function back() {
    stopSpeaking()
    if (page === 'home') nav('/')
    else go('home')
  }
  const assessment = (
    <div className="math-card">
      <h2>Discovery adventure</h2>
      <p>Find your starting point. Take a break anytime. Each answer saves your place.</p>
      <button className="tile" onClick={() => start('quick')}>
        🧭 Quick check · 12 questions
      </button>
      <button className="tile" onClick={() => start('full')}>
        💎 All 7 areas · 35 questions
      </button>
      <small>
        Quick checks cover numbers, arithmetic and reasoning. Full checks also cover space, daily life, data and proportions.
      </small>
    </div>
  )
  return (
    <Screen className="pb-12">
      <div className="kingdom" ref={panel}>
        <TopBar
          title="Math Kingdom"
          onBack={back}
          right={
            <button
              className="rounded-full bg-white p-2"
              aria-label="Read questions aloud"
              aria-pressed={audio}
              onClick={() => {
                stopSpeaking()
                sound(!audio)
              }}
            >
              {audio ? '🔊' : '🔇'}
            </button>
          }
        />
        <div className="math-body">
          {page === 'run' && run && (feedback || current) && (
            <Stage
              scene="math"
              title={check ? 'Discovery' : 'Math quest'}
              count={Math.min(done.length, run.limit) + ' / ' + run.limit}
              total={run.limit}
              reached={Math.min(done.length, run.limit)}
              turn={run.limit}
              prop={(_, lit) => (lit ? '💎' : '🪨')}
              text={feedback ? (feedback.right ? 'We did it!' : 'Let’s look together.') : lesson ? 'Watch this!' : check ? 'Show me what you know!' : 'What do you think?'}
              mood={feedback ? (feedback.right ? 'happy' : 'thinking') : 'idle'}
              compact
            />
          )}
          {page === 'home' ? (
            <>
              <div className="math-hero">
                <div>
                  <small>QUEST ACADEMY · {p.childName}</small>
                  <h1>{paused ? 'Welcome back!' : m.assessed ? 'Next mission' : 'Find your path'}</h1>
                  <p>
                    {paused
                      ? done.length + ' of ' + run.limit + ' saved'
                      : m.assessed
                        ? world(target).icon + ' ' + title(target)
                        : 'Discover 20 worlds and earn crystals.'}
                  </p>
                </div>
                <Character base={p.character} look={p.look} size={150} mood="happy" voice />
              </div>
              {paused ? (
                <button className="btn btn-primary" onClick={resume}>
                  Continue {check ? 'discovery' : 'mission'} →
                </button>
              ) : m.assessed ? (
                <button className="btn btn-primary" onClick={() => start('lesson', target)}>
                  Start daily mission · {m.goal} puzzles
                </button>
              ) : (
                assessment
              )}
              {m.assessed > 0 && (
                <button className="tile" onClick={() => go('summary')}>
                  🗺 My learning path
                </button>
              )}
              {m.assessed > 0 && now - m.assessed > 28 * 86400000 && (
                <p className="math-hint">Ready for a fresh discovery? Try another check below.</p>
              )}
              {!m.assessed && (
                <button className="tile" onClick={() => start('lesson', 'small')}>
                  Start with counting
                </button>
              )}
              <button className="tile" onClick={() => go('course')}>
                📚 Reading &amp; math · Browse by grade
              </button>
              <button className="tile" onClick={() => go('lab')}>
                🧰 Math workshop · Free play
              </button>
              <h2>Explore the kingdom</h2>
              <small>💎 {crystals.size}/20 crystals · Solve a challenge puzzle independently to earn one per world.</small>
              <div className="worlds">
                {worlds.map((w) => (
                  <button
                    className="math-world"
                    key={w.id}
                    onClick={() => {
                      set(w)
                      go('world')
                    }}
                  >
                    <span>
                      {w.icon}
                      {crystals.has(w.id) && '💎'}
                    </span>
                    <b>{w.name}</b>
                    <small>
                      {w.skills.filter((id) => status(m, id).proficient).length} / {w.skills.length} proficient
                    </small>
                  </button>
                ))}
              </div>
              {m.assessed > 0 && assessment}
            </>
          ) : page === 'course' ? (
            <Path m={m} grade={grade} select={selectGrade} start={(id) => start('lesson', id)} />
          ) : page === 'replace' && pending ? (
            <div className="math-card">
              <h2>Switch missions?</h2>
              <p>Past answers stay in your history. Starting another mission replaces the paused one.</p>
              <button className="btn btn-primary" onClick={resume}>
                Keep going
              </button>
              <button className="tile" onClick={() => start(pending.mode, pending.focus, true)}>
                Start another mission
              </button>
            </div>
          ) : page === 'lab' ? (
            <Lab />
          ) : page === 'world' ? (
            <>
              <h2>
                {island.icon} {island.name}
              </h2>
              <p>{island.tip}</p>
              {grades.map((level, i) => {
                const group = island.skills.filter((id) => gradeOf(id) === i)
                if (!group.length) return null
                return (
                  <section key={level} className="math-card">
                    <h2>{level}</h2>
                    {group.map((id) => (
                      <button key={id} className="tile" onClick={() => start('lesson', id)}>
                        {title(id)}
                        <small>{status(m, id).label}</small>
                      </button>
                    ))}
                    <button className="btn btn-primary" onClick={() => start('challenge', group[0])}>
                      🏆 Crystal challenge · 4 puzzles
                    </button>
                  </section>
                )
              })}
            </>
          ) : page === 'run' && feedback ? (
            <div className="math-card" role="status">
              <h2>{feedback.right ? 'You got it!' : 'Let’s work it out'}</h2>
              <strong className="text-3xl">
                <Solved q={feedback.q} />
              </strong>
              <p>
                <MathText text={feedback.text} />
              </p>
              {feedback.right && done.length % 3 === 0 && (
                <>
                  <b>How did you solve it?</b>
                  {['I counted', 'I drew a model', 'I broke it apart', 'I knew the answer'].map((v) => (
                    <button className="tile" key={v} aria-pressed={strategy === v} onClick={() => selectStrategy(v)}>
                      {v}
                    </button>
                  ))}
                  {strategy && <small>Can you show another way?</small>}
                </>
              )}
              <button className="tile" onClick={() => narrate(feedback.text)}>
                🔊 Hear how
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  stopSpeaking()
                  show(undefined)
                  if (!paused) {
                    sfx.fanfare()
                    go('summary')
                  }
                }}
              >
                +{feedback.xp} ⭐ {feedback.coins > 0 && `+${feedback.coins} 🪙 `}· {paused ? 'Next puzzle' : 'Finish'}
              </button>
            </div>
          ) : page === 'run' && current && lesson ? (
            <Learn
              key={current.key}
              topic={lesson}
              speak={audio ? narrate : undefined}
              again={!reads || deviceVoiceState() !== 'silent' ? narrate : undefined}
              done={() => {
                update((data) => learn(data, lesson))
                watch('')
              }}
            />
          ) : page === 'run' && current && run ? (
            <Puzzle
              watch={() => watch(current.key)}
              key={current.key}
              m={m}
              audio={audio}
              submit={(value, help, ms, from) => {
                const data = respond(m, current.key, value, help, ms)
                const e = data.events.at(-1)!
                const coins = () => totalEarned(useProgress.getState().progress!)
                const had = coins()
                update((prev) => (prev === m ? data : respond(prev, current.key, value, help, ms)))
                stopSpeaking()
                if (check) {
                  cue('give', from)
                  if (data.run!.closed) {
                    sfx.fanfare()
                    go('summary')
                  }
                  return
                }
                const q = current.question
                selectStrategy('')
                const text =
                  (e.trap && status(data, e.id).trap ? (correction(e.id) ?? '') + ' ' : '') +
                  q.explain.replace(/[^.!?]$/, '$&.') +
                  ' ' +
                  (e.right ? '' : q.text.endsWith('Is Bongo right?') ? 'Bongo is ' + (q.answer === 'Yes' ? 'right.' : 'not right.') : 'The answer is ' + (asksName(q) ? 'the ' : '') + q.answer + '.')
                if (e.right) sfx.correct()
                cue(e.right ? 'right' : 'wrong', from)
                show({ text, right: e.right, q, xp: e.xp, coins: coins() - had })
                if (audio) narrate(text)
              }}
            />
          ) : (
            <>
              <div className="math-hero">
                <div>
                  <h1>{check ? 'Discovery map' : 'My learning path'}</h1>
                  <p>{check ? 'Practice starting points' : earned + ' ⭐ earned · ' + done.length + ' puzzles'}</p>
                </div>
                <Character base={p.character} look={p.look} size={150} mood="happy" voice />
              </div>
              {tracks.map((t) => {
                const r = m.placement[t.name]
                return (
                  <div className="math-card" key={t.name}>
                    <b>{t.name}</b>
                    {r ? (
                      <button className="tile" onClick={() => start('lesson', r.id)}>
                        {world(r.id).icon} {title(r.id)} →
                      </button>
                    ) : (
                      <small>Explore in a full check</small>
                    )}
                  </div>
                )
              })}
              <button className="btn btn-primary" onClick={() => start('lesson', target)}>
                Practice {title(target)}
              </button>
              <button className="tile" onClick={() => nav('/learn')}>
                Continue with reading
              </button>
              <button className="tile" onClick={() => go('home')}>
                Back to Math Kingdom
              </button>
            </>
          )}
        </div>
      </div>
    </Screen>
  )
}

function Puzzle({
  m,
  audio,
  submit,
  watch,
}: {
  watch: () => void
  m: MathData
  audio: boolean
  submit: (value: string, help: boolean, ms: number, from?: Element) => void
}) {
  const run = m.run!
  const { id, index, question: q, diagram, key, seed } = next(m)
  const test = testing(run.mode)
  const update = useProgress((s) => s.updateMath)
  const [hint, help] = useState(run.assisted === key)
  const [example, showExample] = useState(false)
  const sample = generate(id, seed + 4973, true)
  function markHelp() {
    update((current) =>
      current.run && current.run.key === run.key && !current.run.closed
        ? { ...current, run: { ...current.run, assisted: key, updated: Date.now() } }
        : current,
    )
  }
  const [start] = useState(Date.now)
  const [typed, type] = useState('')
  const [choices, reveal] = useState(false)
  const locked = useRef(false)
  const entry = !test && !q.choose && !q.action && !diagram && /^\d+$/.test(q.answer) && !choices
  const text = q.text
  useEffect(() => {
    if (audio) narrate(text)
    return () => stopSpeaking()
  }, [text, audio])
  function send(value: string, from?: Element) {
    if (locked.current) return
    locked.current = true
    submit(value, hint || choices, Date.now() - start, from)
  }
  return (
    <>
      <div className="flex items-center justify-between">
        <strong>{test ? '💎 Discovery' : world(id).icon + ' ' + q.title}</strong>
        <b>
          {index + 1} / {run.limit}
        </b>
      </div>
      <progress aria-label="Mission progress" value={index} max={run.limit} />
      <div className="math-card">
        <Words text={text} />
        <Picture q={q} />
        <div className="flex gap-2">
          {(gradeOf(id) < READS_ALONE || deviceVoiceState() !== 'silent') && (
            <button className="tile flex-1" onClick={() => narrate(text)}>
              🔊 Hear again
            </button>
          )}
          {!test && (
            <button className="tile flex-1" onClick={watch}>
              ✨ Show me
            </button>
          )}
        </div>
        {(diagram || hint) && q.model && <Model q={q} submit={(value) => send(value)} />}
        {hint && <p className="math-hint">{(status(m, id).trap && correction(id)) || q.hint}</p>}
        {hint && !test && (
          <button
            className="tile"
            onClick={() => {
              showExample(!example)
              if (!example) narrate(sample.text + ' ' + sample.explain + ' Answer. ' + sample.answer)
            }}
          >
            {example ? 'Back to my puzzle' : 'Show a worked example'}
          </button>
        )}
        {example && (
          <aside className="math-hint">
            <b>Example</b>
            <Words text={sample.text} />
            <Picture q={sample} example />
            {sample.model && !sample.action && <Model q={sample} />}
            {sample.choose && (
              <div className="flex flex-wrap justify-center gap-4">
                {sample.choices.map((v) => (
                  <Choice key={v} q={sample} value={v} />
                ))}
              </div>
            )}
            <p>
              <MathText text={sample.explain} />
            </p>
            <strong>
              Answer · <Solved q={sample} />
            </strong>
          </aside>
        )}
        {!q.action &&
          (entry ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (typed) send(String(Number(typed)))
              }}
              className="grid gap-3"
            >
              <input
                aria-label="Your answer"
                autoComplete="off"
                inputMode="numeric"
                placeholder="?"
                className="text-center w-full rounded-2xl bg-indigo-50 p-3 text-3xl"
                value={typed}
                onChange={(e) => type(e.target.value.replace(/\D/g, '').slice(0, 12))}
              />
              <button disabled={!typed} className="btn btn-primary">
                Check answer
              </button>
              <button
                className="tile"
                type="button"
                onClick={() => {
                  markHelp()
                  reveal(true)
                }}
              >
                Show choices
              </button>
            </form>
          ) : (
            <div className="grid grid-cols-2 gap-3 min-w-0">
              {q.choices.map((v) => (
                <button className="tile math-answer" key={v} onClick={(e) => send(v, e.currentTarget)}>
                  <Choice q={q} value={v} />
                </button>
              ))}
            </div>
          ))}
      </div>
      <div className="flex gap-2">
        <button
          className="tile flex-1"
          onClick={() => {
            markHelp()
            help(true)
            cue('help')
            narrate(q.hint)
          }}
        >
          💡 Hint
        </button>
        <button className="tile flex-1" onClick={() => send('')}>
          I’m not sure
        </button>
      </div>
      <small>{test ? 'Every puzzle helps us find a good place to start.' : 'Take your time. Hints are always available.'}</small>
    </>
  )
}
