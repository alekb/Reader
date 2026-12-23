import {useContext} from 'react'
import {AdvanceQuest} from '../advanceQuest'
import { useEffect, useRef, useState } from 'react'
import { GPC_BY_ID } from '../../content/gpcs'
import { graphemeLabel, traceTexts } from '../../content/graphemes'
import { say, speakSound } from '../../speech/phonics'
import { stopSpeaking } from '../../speech/tts'
import { cue } from '../cast'
import { Mascot } from '../Stage'
import type { ActivityProps } from './common'
import { LetterTrace } from './LetterTrace'

interface Props extends ActivityProps {
  gpcId: string
  /** Called when the child has written the sound with the stroke guide. */
  onWritten: () => void
}

/** Write a sound the child already knows with the stroke guide (sounds met before the guide existed). */
export function WriteAgain({ gpcId, onWritten, onResult, onDone }: Props) {
  const advanceQuest=useContext(AdvanceQuest)
  const gpc = GPC_BY_ID[gpcId]
  const texts = traceTexts(gpc)
  const label = graphemeLabel(gpc.id, gpc.grapheme)
  const [index, setIndex] = useState(0)

  const finish = useRef(0)
  useEffect(() => {
    stopSpeaking()
    say("Let's write it again. Watch first!")
    return () => clearTimeout(finish.current)
  }, [gpcId])

  const txt = texts[index]
  return (
    <div className="flex flex-1 flex-col items-center gap-3 px-4 pb-6">
      <Mascot text={index === 0 ? `Let's write "${label}" again. Watch first!` : 'Now the capital letter!'} mood="idle" compact />
      <LetterTrace
        key={txt}
        text={txt}
        onDemo={() => speakSound(gpcId)}
        onDone={(clean) => {
          onResult({ kind: 'trace', id: gpcId, correct: clean, ms: 0 })
          cue('right')
          speakSound(gpcId)
          if (index + 1 < texts.length) setIndex(index + 1)
          else {
            advanceQuest()
            onWritten()
            finish.current = window.setTimeout(onDone, 700)
          }
        }}
      />
    </div>
  )
}
