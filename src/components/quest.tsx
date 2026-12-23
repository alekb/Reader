import { GPC_BY_ID } from '../content/gpcs'
import type { Step } from '../engine/lessonBuilder'
import type { Scene } from './Stage'

const SAFARI = ['🐇', '🦊', '🦉', '🐝', '🦋', '🐢']

/** The quest a lesson step is dressed up as. */
export function questFor(step: Step, wins: number, last: string) {
  const [title, scene]: [string, Scene] =
    step.kind === 'blend'
      ? ['Word Bridge', 'bridge']
      : step.kind === 'sentences'
        ? ['Story Rescue', 'rescue']
        : step.kind === 'build'
          ? ['Castle Challenge', 'castle']
          : step.kind === 'oralBlend' || step.kind === 'writeAgain'
            ? ['Crystal Cave', 'cave']
            : ['Sound Safari', 'safari']
  const size =
    step.kind === 'newSound' ? 2 : 'words' in step ? step.words.length : 'items' in step ? step.items.length : 'sentences' in step ? step.sentences.length : 1
  const total = Math.max(1, size)
  const reached = Math.min(wins, total)
  const found = GPC_BY_ID[step.kind === 'newSound' ? step.gpcId : last]?.emoji
  const prop = (i: number, lit: boolean) => {
    if (scene === 'bridge') return <span className={lit ? 'bridge-built' : 'bridge-gap'} />
    if (scene === 'rescue') return lit ? '🛟' : '🐥'
    if (scene === 'castle') return lit ? '🏰' : '🔐'
    if (scene === 'cave') return '💎'
    return lit ? (i === reached - 1 && found) || SAFARI[i % SAFARI.length] : '🌿'
  }
  const count = step.kind === 'newSound' ? wins + ' finds' : reached === total ? '✓' : reached + ' / ' + total
  return { title, scene, total, reached, prop, count, focus: step.kind === 'newSound' }
}
