import { ShortLesson } from '../components/ShortLesson'
import { stopSpeaking } from '../speech/tts'
import { useProgress } from '../store/progressStore'
import { lessons, soundLabel, type ReadingTopic } from './lessons'
import { ReadingArt } from './ReadingArt'
import { tell } from './tell'

/** A line with its pure sounds picked out. */
export function SoundText({ text }: { text: string }) {
  return text.split(/\[(\w+)\]/).map((part, i) =>
    i % 2 ? (
      <b key={i} className="font-letter lesson-sound">
        {soundLabel(part)}
      </b>
    ) : (
      part
    ),
  )
}
/** The short lesson before a new kind of reading question. Remembers that the child has had it. */
export function ReadingLesson({ topic, done }: { topic: ReadingTopic; done: () => void }) {
  const learned = useProgress((s) => s.lessonLearned)
  const speak = (line: string) => {
    stopSpeaking()
    tell(line)
  }
  return (
    <ShortLesson
      {...lessons[topic]}
      art={(scene) => <ReadingArt topic={topic} scene={scene} />}
      show={(line) => <SoundText text={line} />}
      speak={speak}
      again={speak}
      done={() => {
        learned(topic)
        done()
      }}
    />
  )
}
