import { ShortLesson } from '../components/ShortLesson'
import { LessonArt } from './LessonArt'
import { lessons, type Topic } from './lessons'
import { MathText } from './Prompt'

type Props = { topic: Topic; speak?: (text: string) => void; again?: (text: string) => void; done: () => void }

/** The short lesson before a new kind of puzzle. */
export function Learn({ topic, ...rest }: Props) {
  return <ShortLesson {...lessons[topic]} art={(scene) => <LessonArt topic={topic} scene={scene} />} show={(line) => <MathText text={line} />} {...rest} />
}
