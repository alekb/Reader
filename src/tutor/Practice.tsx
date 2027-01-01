import { useCallback, useEffect, useRef, useState } from 'react'
import { useProgress } from '../store/progressStore'
import { GPC_BY_ID } from '../content/gpcs'
import { WORD_BY_TEXT } from '../content/words'
import { say, speakSound, speakWord } from '../speech/phonics'
import { enqueue, pause, stopSpeaking } from '../speech/tts'
import { shuffle } from '../engine/lessonBuilder'
import { CHECKS, hintFor, type Check } from './learning'
import { advanced, ears, pictureOf, placement, sitting } from './cards'
import { ENOUGH, nextSound, soundCard, soundsKnown, type Answered } from './soundCheck'
import { firstTime, lessonForSkill } from './lessons'
import { ReadingLesson, SoundText } from './ReadingLesson'
import { tell } from './tell'
import { sfx } from '../speech/sfx'

import { Stage } from '../components/Stage'
import { cue } from '../components/cast'
import { ride } from './train'
import { graphemeLabel } from '../content/graphemes'
export type PracticeMode = 'placement' | 'sounds' | 'advanced'
export function Practice({ mode, leave }: { mode: PracticeMode; leave: () => void }) {
  const p = useProgress((s) => s.progress)!
  const study = useProgress((s) => s.study)
  const update = useProgress((s) => s.tutorUpdate)
  const test = mode === 'placement'
  const [cards] = useState(() => {
    const deck = test ? placement : sitting(p, mode === 'sounds' ? ears : advanced)
    return deck.map((c) => ({ ...c, options: shuffle(c.choices) }))
  })
  const [i, set] = useState(0)
  const [misses, miss] = useState(0)
  const [passed, pass] = useState<string[]>([])
  const [result, show] = useState('')
  const [known, count] = useState(0)
  const [answers, answer] = useState<Check['answers']>([])
  const [selected, pick] = useState('')
  const [help, hint] = useState(0)
  // Spoken answers: the card being read aloud, and the one the child has tapped but not yet given.
  const [aloud, light] = useState('')
  const [held, hold] = useState('')
  const at = useRef(0)
  // The second part of the check, after the cards: one sound after another.
  const [first, begin] = useState<Answered[]>([])
  const [sounds, hear] = useState<Answered[]>([])
  const [extra, next] = useState<(typeof cards)[number] | null>(null)
  const c = extra ?? cards[i]
  const topic = test || !c ? undefined : lessonForSkill(c.skill)
  const [watching, watch] = useState(false)
  const teaching = !!topic && (watching || (!selected && firstTime(p, topic)))
  const ask = useCallback(() => {
    stopSpeaking()
    light('')
    if (!c) return
    if (c.sound) {
      // The same question many times over: the sound is enough.
      if (!sounds.length) void say(c.prompt)
      void speakSound(c.sound)
    } else if (c.skill === 'oral') {
      void say(c.prompt, { pauseAfter: 300 })
      for (const id of WORD_BY_TEXT[c.choices[0]].gpcs) void speakSound(id, { pauseAfter: 300 })
    } else void say(c.prompt)
    if (!c.audio) return
    for (const option of c.options) {
      void pause(350)
      void enqueue(async () => light(option))
      void speakWord(option)
    }
    void enqueue(async () => light(''))
  }, [c, sounds.length])
  useEffect(() => {
    at.current = Date.now()
    if (!result && !teaching) ask()
    return () => stopSpeaking()
  }, [ask, result, teaching])
  if (result)
    return (
      <>
        <h2>{result}</h2>
        <p>{known ? 'You know ' + known + ' sounds! Your lessons start with what comes next.' : 'Only sounds identified independently are queued for review. Your island progress stays intact.'}</p>
        <button className="btn btn-primary" onClick={leave}>
          Continue
        </button>
      </>
    )
  if (!c)
    return (
      <button className="btn btn-success" onClick={leave}>
        Great practice! ✓
      </button>
    )
  const good = c.choices[0]
  const identify = ['letterName', 'word', 'transfer', 'tricky', 'oral', 'Irregular spelling'].includes(c.skill)
  // Words learned by heart are not sounded out.
  const clue = (choice: string) => (c.skill === 'Irregular spelling' || (!identify && !c.sound && !test) ? '' : hintFor(good, choice))
  const item = c.sound ?? (identify ? good : c.prompt)
  function finishCheck(all: Check['answers'], ok: string[], errors: number, now: number, more?: Answered[]) {
    const recommendation = ok.length < 4 ? 'Sound Garden' : ok.length < 8 ? 'Letter Islands' : errors >= 3 ? 'Word Kingdom' : 'Story Forest'
    const found = more && soundsKnown(more)
    update({ placement: recommendation, checks: [...(p.tutor?.checks ?? []), { at: now, start: recommendation, answers: all, ...(found ? { known: found } : {}) }].slice(-CHECKS) }, ok, found)
    count(found?.length ?? 0)
    show('Start with ' + recommendation)
  }
  function askSound(id: string) {
    const card = soundCard(id)
    next({ ...card, options: shuffle(card.choices) })
    hint(0)
  }
  function choose(choice: string, now: number, from: Element) {
    const right = choice === good
    light('')
    hold('')
    if (!selected) study(c.skill, item, right, help, now - at.current, clue(choice))
    if (test) {
      cue('give', from)
      const spelled = (id: string) => GPC_BY_ID[id]?.grapheme ?? id
      const all = [...answers, { ask: c.sound ? 'Sound in ' + GPC_BY_ID[c.sound].keyword : c.prompt, want: spelled(good), gave: spelled(choice), right, again: help }]
      answer(all)
      if (extra) {
        // Hearing the sound again gives nothing away, so it still counts.
        const more = [...sounds, { id: c.sound!, right }]
        hear(more)
        const id = nextSound(p, first, more)
        if (id) askSound(id)
        else finishCheck(all, passed, misses, now, [...first, ...more])
        return
      }
      // A sound that was replayed is asked again in the second part.
      const asked = c.sound && (!right || !help) ? [...first, { id: c.sound, right }] : first
      begin(asked)
      const errors = right ? misses : misses + 1
      const ok = right && !help && c.sound ? [...passed, c.sound] : passed
      pass(ok)
      miss(errors)
      if (errors >= 3 || i === cards.length - 1) {
        const id = ok.length >= ENOUGH ? nextSound(p, asked, []) : null
        if (id) askSound(id)
        else finishCheck(all, ok, errors, now, ok.length >= ENOUGH ? asked : undefined)
      } else {
        set(i + 1)
        hint(0)
      }
      return
    }
    pick(choice)
    cue(right ? 'right' : 'wrong', c.audio ? null : from)
    if (right) sfx.correct()
    else {
      stopSpeaking()
      tell(c.why)
      void say('Let’s try it together. Then try it on your own.')
    }
  }
  return (
    <>
      <Stage
        scene={test ? 'rescue' : mode === 'sounds' ? 'safari' : 'cave'}
        title={test ? 'Island search' : mode === 'sounds' ? 'Sound Garden' : 'Knowledge Galaxy'}
        count={extra ? '🔊 ' + sounds.length : i + ' / ' + cards.length}
        total={cards.length}
        reached={extra ? sounds.length % (cards.length + 1) : selected === good ? i + 1 : i}
        turn={cards.length}
        prop={(_, lit) => (lit ? '🌸' : '🌱')}
        text={teaching ? 'Watch this!' : test ? 'Show me what you know!' : selected === good ? 'You found it!' : selected ? 'Try with me!' : 'Listen with me!'}
        mood={selected === good ? 'happy' : 'idle'}
        compact
      />
      {teaching ? (
        <ReadingLesson key={topic} topic={topic} done={() => watch(false)} />
      ) : (
        <>
      <h2>
        {test ? 'Find your starting island' : mode === 'sounds' ? 'Listen closely' : 'Knowledge Galaxy'} · {extra ? 'Sound ' + (sounds.length + 1) : i + 1 + '/' + cards.length}
      </h2>
      {(c.audio || !identify) && <p className="text-xl">{c.prompt}</p>}
      <div className="flex gap-2">
        <button
          className="tile flex-1"
          onClick={() => {
            hint(help + 1)
            cue('help')
            ask()
          }}
        >
          🔊 Hear again
        </button>
        {topic && selected !== good && (
          <button
            className="tile flex-1"
            onClick={() => {
              hint(help + 1)
              watch(true)
            }}
          >
            ✨ Show me
          </button>
        )}
      </div>
      {c.audio ? (
        <>
          <div className="grid grid-cols-3 gap-3">
            {c.options.map((option, n) => (
              <button
                key={option}
                aria-label={'Word ' + (n + 1)}
                aria-pressed={held === option || selected === option}
                disabled={selected === good}
                className={'tile word-card' + (aloud === option ? ' aloud' : '')}
                onClick={() => {
                  stopSpeaking()
                  light('')
                  hold(option)
                  void speakWord(option)
                }}
              >
                {pictureOf(option)}
              </button>
            ))}
          </div>
          {selected !== good && (
            <button className="btn btn-success" disabled={!held} onClick={(e) => choose(held, Date.now(), e.currentTarget)}>
              ✓ This one!
            </button>
          )}
        </>
      ) : (
        c.options.map((option) => (
          <button className="tile font-letter text-2xl" disabled={selected === good} key={option} onClick={(e) => choose(option, Date.now(), e.currentTarget)}>
            {GPC_BY_ID[option]?.grapheme ?? option}
          </button>
        ))
      )}
      {selected && (
        <p role="status">
          {selected === good && '✓ '}
          <SoundText text={c.why} />
        </p>
      )}
      {selected === good && (
        <button
          className="btn btn-success"
          onClick={() => {
            pick('')
            hint(0)
            set(i + 1)
          }}
        >
          Next
        </button>
      )}
      {test && (
        <button className="tile" onClick={() => (extra ? finishCheck(answers, passed, misses, Date.now(), [...first, ...sounds]) : leave())}>
          {extra ? 'Stop here' : 'Skip assessment'}
        </button>
      )}
        </>
      )}
    </>
  )
}
export function SoundTrain({ leave, daily }: { leave: () => void; daily?: boolean }) {
  const study = useProgress((s) => s.study)
  const [deck] = useState(() => ride(useProgress.getState().progress, daily ? 2 : 10))
  const [i, set] = useState(0)
  const [cars, add] = useState(0)
  const [attempts, tries] = useState(0)
  const [done, finish] = useState(false)
  const [word, sounds] = deck[i]
  const p = useProgress((s) => s.progress)!
  const [watching, watch] = useState(false)
  const teaching = watching || (!attempts && firstTime(p, 'train'))
  useEffect(() => {
    if (!teaching) void speakWord(word)
    return () => stopSpeaking()
  }, [word, teaching])
  return (
    <>
      <Stage
        scene="train"
        title="Sound Train"
        count={i + (done ? 1 : 0) + ' / ' + deck.length}
        total={deck.length}
        reached={i + (done ? 1 : 0)}
        turn={1}
        text={teaching ? 'Watch this!' : done ? 'All aboard!' : attempts ? 'Count each sound with me!' : 'One car for each sound!'}
        mood={done ? 'happy' : 'idle'}
        compact
        ground={
          <div key={i} className={'train' + (done ? ' departing' : '')}>
            <span>🚂</span>
            {Array.from({ length: cars }, (_, n) => (
              <span key={n}>
                🚃{done && <em>{graphemeLabel(sounds[n], GPC_BY_ID[sounds[n]].grapheme)}</em>}
              </span>
            ))}
          </div>
        }
      />
      {teaching ? (
        <ReadingLesson topic="train" done={() => watch(false)} />
      ) : (
        <>
      <p>Add one car for each sound you hear.</p>
      <div className="flex gap-2">
        <button className="tile flex-1" onClick={() => {
          cue('help')
          void speakWord(word)
        }}>
          🔊 Hear the word
        </button>
        {!done && (
          <button className="tile flex-1" onClick={() => watch(true)}>
            ✨ Show me
          </button>
        )}
      </div>
      <p role="status">
        {cars} {cars === 1 ? 'car' : 'cars'}
      </p>
      <div className="flex gap-2">
        {[-1, 1].map((d) => (
          <button key={d} className="tile flex-1" disabled={done || cars + d < 0 || cars + d > 6} onClick={() => {
            add(cars + d)
            sfx.pop()
            cue('give')
          }}>
            {d > 0 ? '+ Add' : '− Remove'}
          </button>
        ))}
      </div>
      {done ? (
        <>
          <p>
            {word} · {sounds.map((id) => graphemeLabel(id, GPC_BY_ID[id].grapheme)).join(' · ')}
          </p>
          <button
            className="btn btn-primary"
            onClick={() => {
              if (i === deck.length - 1) return leave()
              set(i + 1)
              finish(false)
              tries(0)
              add(0)
            }}
          >
            {daily && i === 1 ? 'Start phonics →' : 'Next stop →'}
          </button>
        </>
      ) : (
        <button
          className="btn btn-primary"
          disabled={!cars}
          onClick={() => {
            if (!attempts) study('Segmentation', word, cars === sounds.length)
            tries(attempts + 1)
            if (cars === sounds.length) {
              finish(true)
              cue('right')
              sfx.correct()
            } else {
              add(0)
              cue('wrong')
              void say('One car for each sound. Listen.')
              for (const id of sounds) void speakSound(id, { pauseAfter: 380 })
            }
          }}
        >
          Check
        </button>
      )}
        </>
      )}
    </>
  )
}
