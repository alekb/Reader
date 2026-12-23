import { useEffect, useMemo, useRef, useState } from 'react'
import { GPC_BY_ID, groupOf } from '../../content/gpcs'
import { decodableWords } from '../../content/words'
import { say, speakLetterName, speakSound, speakWord } from '../../speech/phonics'
import { currentGeneration, pause, stopSpeaking } from '../../speech/tts'
import { sfx } from '../../speech/sfx'
import { graphemeLabel } from '../ui'
import { cue } from '../cast'
import { Mascot } from '../Stage'
import { ChoiceQuiz, sample, shuffleArr } from './ChoiceQuiz'
import { pickSoundDistractors, soundsAlike } from './common'
import type { ActivityProps } from './common'
import { LetterTrace } from './LetterTrace'
import { traceTexts } from '../../content/graphemes'
import { useProgress } from '../../store/progressStore'
import { firstTime, lessonForSound } from '../../tutor/lessons'
import { ReadingLesson } from '../../tutor/ReadingLesson'

interface Props extends ActivityProps {
  gpcId: string
  knownGpcIds: string[]
  /** Called when the child has met the sound (so it is marked as introduced). */
  onIntroduced: () => void
  /** Called when the child has written the sound with the stroke guide. */
  onWritten: () => void
}

type Stage = 'intro' | 'trace' | 'find' | 'findInWord'

/** Step 3: introduce a new grapheme-phoneme correspondence (see-hear-say-trace-find). */
export function NewSound({ gpcId, knownGpcIds, onIntroduced, onWritten, onResult, onDone }: Props) {
  const gpc = GPC_BY_ID[gpcId]
  const [stage, setStage] = useState<Stage>('intro')
  const [traceIndex, setTraceIndex] = useState(0)
  const [findRound, setFindRound] = useState(0)
  // A few sounds come with a rule (magic e, -ed): a short lesson first.
  const topic = lessonForSound(gpcId)
  const [teaching, teach] = useState(() => {
    const p = useProgress.getState().progress
    return !!topic && !!p && firstTime(p, topic)
  })
  const met = useRef(false)
  const single = gpc.grapheme.length === 1
  const label = graphemeLabel(gpc.id, gpc.grapheme)
  const texts = traceTexts(gpc)
  const isSplit = gpc.id.endsWith('_e')

  const introduceSpeech = async () => {
    stopSpeaking()
    const steps = [
      ...(single
        ? [() => say('This is the letter', { pauseAfter: 100 }), () => speakLetterName(gpc.grapheme), () => pause(250), () => say('It says', { pauseAfter: 100 })]
        : isSplit
          ? [() => say(`This is ${gpc.id[0]}, with a magic e at the end. Together they say`, { pauseAfter: 100 })]
          : [() => say('These letters together say', { pauseAfter: 100 })]),
      () => speakSound(gpcId, { pauseAfter: 400 }),
      () => speakSound(gpcId, { pauseAfter: 400 }),
      () => say(`like ${gpc.keyword}.`, { pauseAfter: 200 }),
      () => speakWord(gpc.keyword),
    ]
    // Whatever interrupts this also ends it, so the rest is not heard over a lesson or the next step.
    const turn = currentGeneration()
    for (const step of steps) {
      if (turn !== currentGeneration()) return
      await step()
    }
  }

  useEffect(() => {
    if (teaching) return
    if (!met.current) onIntroduced()
    met.current = true
    const t = setTimeout(introduceSpeech, 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gpcId, teaching])

  // ---- find rounds ----
  const findQuestion = useMemo(() => {
    const picks = pickSoundDistractors(gpcId, knownGpcIds, findRound === 0 ? 1 : 2)
    return shuffleArr([gpcId, ...picks]).map((id) => ({ id, label: <span className="font-letter">{graphemeLabel(id, GPC_BY_ID[id].grapheme)}</span> }))
  }, [findRound, gpcId, knownGpcIds])

  // ---- find in word ----
  const wordQuestion = useMemo(() => {
    const words = decodableWords([...knownGpcIds, gpcId], groupOf(gpcId)!.id >= 13)
    const withIt = words.filter((w) => w.gpcs.includes(gpcId))
    const others = words.filter((w) => !w.gpcs.includes(gpcId) && !w.word.includes(gpc.grapheme))
    // The question is heard, so a word with the same sound in another spelling ("cat" for jumped) would be right too.
    const without = others.filter((w) => !w.gpcs.some((g) => soundsAlike(g, gpcId)))
    if (withIt.length < 1 || without.length < 2) return null
    const target = sample(withIt, 1)[0]
    const options = shuffleArr([target, ...sample(without, 2)]).map((w) => ({ id: w.word, label: <span className="font-letter text-4xl">{w.word}</span> }))
    return { target, options }
  }, [gpcId, knownGpcIds, gpc.grapheme])

  const group = groupOf(gpcId)

  if (topic && teaching)
    return (
      <div className="flex flex-1 flex-col gap-3 px-4 pb-6">
        <Mascot text="Watch this!" mood="talking" compact />
        <ReadingLesson topic={topic} done={() => teach(false)} />
      </div>
    )

  if (stage === 'intro') {
    return (
      <div className="flex flex-1 flex-col items-center gap-4 px-4 pb-6">
        <Mascot text={`New sound! Tap the card to hear it.`} mood="talking" />
        <button
          onClick={() => {
            sfx.tap()
            cue('help')
            introduceSpeech()
          }}
          className="tile w-full max-w-xs flex-col gap-1 py-6"
          style={{ background: group?.theme.color ?? '#fff' }}
        >
          <div className="font-letter text-[120px] font-bold leading-none text-ink">{label}</div>
          {single && <div className="font-letter text-4xl font-bold text-ink/60">{gpc.grapheme.toUpperCase()}</div>}
          <div className="mt-2 text-7xl">{gpc.emoji}</div>
          <div className="text-2xl font-extrabold text-ink/80">{gpc.keyword}</div>
        </button>
        <div className="rounded-2xl bg-white/70 px-4 py-2 text-center text-base font-bold text-ink/70">
          {gpc.action}
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => {
              stopSpeaking()
              speakSound(gpcId)
            }}
            className="btn btn-secondary"
          >
            🔊 Sound
          </button>
          {topic && (
            <button onClick={() => teach(true)} className="btn btn-secondary" aria-label="Show me">
              ✨
            </button>
          )}
          <button
            onClick={() => {
              stopSpeaking()
              setStage('trace')
              say('Watch how to write it. Then write it with your finger, and say the sound!')
            }}
            className="btn btn-primary"
          >
            Next ➜
          </button>
        </div>
      </div>
    )
  }

  if (stage === 'trace') {
    const txt = texts[traceIndex]
    return (
      <div className="flex flex-1 flex-col items-center gap-3 px-4 pb-6">
        <Mascot text={traceIndex === 0 ? `Watch, then write it and say "${label}"` : 'Now the capital letter!'} mood="idle" compact />
        <LetterTrace
          key={txt}
          text={txt}
          onDemo={() => speakSound(gpcId)}
          onFirstStroke={() => speakSound(gpcId)}
          onDone={(clean) => {
            onResult({ kind: 'trace', id: gpcId, correct: clean, ms: 0 })
            cue('right')
            speakSound(gpcId)
            if (traceIndex + 1 < texts.length) setTraceIndex(traceIndex + 1)
            else {
              onWritten()
              setStage('find')
              say('Now find it!')
            }
          }}
        />
      </div>
    )
  }

  if (stage === 'find') {
    return (
      <div className="flex flex-1 flex-col gap-3 pb-6">
        <Mascot text="Which one makes this sound?" mood="thinking" />
        <ChoiceQuiz
          questionKey={`find-${findRound}`}
          prompt={() => speakSound(gpcId)}
          options={findQuestion}
          correctId={gpcId}
          correction={async () => {
            await say('This one says')
            await speakSound(gpcId)
            await say('Say it with me.')
            await speakSound(gpcId, { pauseAfter: 400 })
            await say('Your turn!')
          }}
          instruction="Tap the new sound"
          onAnswer={(correct, ms,picked,hints) => onResult({ picked,hints:hints,kind: 'gpc', id: gpcId, correct, ms, scheduled: false })}
          onDone={() => {
            if (findRound === 0) setFindRound(1)
            else if (wordQuestion) {
              setStage('findInWord')
              say('Which word has the new sound?')
            } else onDone()
          }}
        />
      </div>
    )
  }

  if (stage === 'findInWord' && wordQuestion) {
    return (
      <div className="flex flex-1 flex-col gap-3 pb-6">
        <Mascot text={`Which word has "${label}" in it?`} mood="thinking" />
        <ChoiceQuiz
          questionKey="findInWord"
          prompt={async () => {
            await say('Which word has the sound')
            await speakSound(gpcId)
          }}
          options={wordQuestion.options}
          correctId={wordQuestion.target.word}
          columns={1}
          big={false}
          correction={async () => {
            await say(`${wordQuestion.target.word} has`)
            await speakSound(gpcId)
            await say('in it. Your turn!')
          }}
          instruction="Tap the word"
          onAnswer={(correct, ms,picked,hints) => onResult({ picked,hints:hints,kind: 'gpc', id: gpcId, correct, ms, scheduled: false })}
          onDone={onDone}
        />
      </div>
    )
  }

  return null
}
